import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/auth/roles.decorator';
import { TenantContextService } from '../../common/context/tenant-context.service';
import { FormSvcClient } from '../../upstream/form-svc.client';
import { UserSvcClient } from '../../upstream/user-svc.client';
import { DecisionDto } from './dto/decision.dto';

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

/**
 * 课程五：RBAC 在 BFF——@Roles 声明、RolesGuard 执行、403 统一格式。
 * 类级标注：本控制器所有路由都是 finance 专属，员工访问一律 403。
 */
@ApiTags('approvals')
@ApiBearerAuth()
@Controller('approvals')
@Roles('finance')
export class ApprovalsController {
  constructor(
    private readonly formSvc: FormSvcClient,
    private readonly userSvc: UserSvcClient,
    private readonly tenantContext: TenantContextService,
  ) {}

  /**
   * 待我审批：主资源（待审列表）+ 两条装饰性资源（提交人姓名、模板标题）。
   * 与 /my/submissions 同一套纪律，装饰腿各自降级、互不拖累。
   */
  @Get()
  @ApiOperation({ summary: 'Pending approvals assigned to me (partial degradation)' })
  async pending() {
    const principal = this.tenantContext.requiredPrincipal;

    const instances = await this.formSvc.request<FormInstance[]>(
      `/instances?approverId=${encodeURIComponent(principal.userId)}&status=pending_approval`,
    );

    let nameById = new Map<string, string>();
    let titleByKey = new Map<string, string>();
    const degraded: string[] = [];
    if (instances.length > 0) {
      const userIds = [...new Set(instances.map((instance) => instance.submitterId))];
      const [usersResult, templatesResult] = await Promise.allSettled([
        this.userSvc.request<PublicUser[]>(`/users?ids=${userIds.join(',')}`, { timeoutMs: 800 }),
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
        submitterName: nameById.get(instance.submitterId) ?? null,
        // demo 级：各模板的"钱数"字段不同，挑一个当列表摘要
        amount:
          (instance.formData?.amount ??
            instance.formData?.estimatedCost ??
            instance.formData?.adjustAmount ??
            null) as number | null,
        submittedAt: instance.submittedAt,
        status: instance.status,
      })),
      degraded,
    };
  }

  /**
   * 课程六：动作转发——BFF 只做形状校验（DTO）与鉴权，
   * 状态迁移的 owner 是领域服务；它的 403/409 原样透传，BFF 不重演业务判断。
   */
  @Post(':id/decision')
  @ApiOperation({ summary: 'Approve or reject a pending instance (forwarded to form-svc)' })
  decide(@Param('id') id: string, @Body() dto: DecisionDto) {
    return this.formSvc.request(`/instances/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      body: { action: dto.action, comment: dto.comment },
    });
  }
}
