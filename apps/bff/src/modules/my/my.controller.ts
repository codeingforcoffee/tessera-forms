import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TenantContextService } from '../../common/context/tenant-context.service';
import { FormSvcClient } from '../../upstream/form-svc.client';
import { UserSvcClient } from '../../upstream/user-svc.client';

interface FormInstance {
  id: string;
  templateKey: string;
  submitterId: string;
  approverId: string | null;
  status: string;
  formData: Record<string, unknown>;
  submittedAt: string;
}

interface PublicUser {
  id: string;
  name: string;
}

@ApiTags('my')
@ApiBearerAuth()
@Controller('my')
export class MyController {
  constructor(
    private readonly formSvc: FormSvcClient,
    private readonly userSvc: UserSvcClient,
    private readonly tenantContext: TenantContextService,
  ) {}

  /**
   * 课程四：聚合端点——一次调用替前端做 fan-out + join。
   *
   * 三条纪律：
   * 1. 消 N+1：20 条申请不是调 20 次 /users/:id，而是收集去重后
   *    1 次批量 /users?ids=；
   * 2. 分级降级：主资源（申请列表）失败 → 整体报错；装饰性资源失败 →
   *    对应字段置 null 并在 degraded 里声明，页面主体照常渲染。
   *    给装饰性资源更短的超时预算（800ms）；
   * 3. 装饰性资源可以有多条腿（姓名、模板标题），放同一个 allSettled
   *    并行 fan-out，各自降级、互不拖累。
   */
  @Get('submissions')
  @ApiOperation({ summary: 'My submissions, aggregated with names and titles (partial degradation)' })
  async submissions() {
    const principal = this.tenantContext.requiredPrincipal;

    const instances = await this.formSvc.request<FormInstance[]>(
      `/instances?submitterId=${encodeURIComponent(principal.userId)}`,
    );

    const userIds = [
      ...new Set(
        instances
          .flatMap((instance) => [instance.submitterId, instance.approverId])
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    let nameById = new Map<string, string>();
    let titleByKey = new Map<string, string>();
    const degraded: string[] = [];
    if (instances.length > 0) {
      const [usersResult, templatesResult] = await Promise.allSettled([
        userIds.length > 0
          ? this.userSvc.request<PublicUser[]>(`/users?ids=${userIds.join(',')}`, {
              timeoutMs: 800,
            })
          : Promise.resolve([] as PublicUser[]),
        this.formSvc.request<{ key: string; title: string }[]>('/templates', { timeoutMs: 800 }),
      ]);
      if (usersResult.status === 'fulfilled') {
        nameById = new Map(usersResult.value.map((user) => [user.id, user.name]));
      } else {
        degraded.push('user-svc');
      }
      if (templatesResult.status === 'fulfilled') {
        titleByKey = new Map(templatesResult.value.map((t) => [t.key, t.title]));
      } else {
        degraded.push('templates');
      }
    }

    return {
      items: instances.map((instance) => ({
        id: instance.id,
        templateKey: instance.templateKey,
        templateTitle: titleByKey.get(instance.templateKey) ?? null,
        status: instance.status,
        submittedAt: instance.submittedAt,
        // 列表页只需要摘要，不把整个 formData 甩给前端——这也是裁剪。
        // 各模板的"钱数"字段不同，demo 级地挑一个
        amount: (instance.formData?.amount ??
          instance.formData?.estimatedCost ??
          instance.formData?.adjustAmount ??
          null) as number | null,
        companyName: instance.formData?.companyName ?? null,
        submitterName: nameById.get(instance.submitterId) ?? null,
        approverName: instance.approverId ? (nameById.get(instance.approverId) ?? null) : null,
      })),
      degraded,
    };
  }
}
