import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { FormSvcClient } from '../../upstream/form-svc.client';
import { UserSvcClient } from '../../upstream/user-svc.client';

interface UpstreamHealth {
  status: string;
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly formSvc: FormSvcClient,
    private readonly userSvc: UserSvcClient,
  ) {}

  /**
   * 聚合健康检查 —— BFF 最小的 fan-out 聚合示例。
   *
   * Promise.allSettled 是聚合端点的标准姿势：任何一个上游挂了都不能
   * 让整个响应失败，而是降级为部分结果。
   */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Aggregated health: BFF + upstream services' })
  async health() {
    const startedAt = Date.now();

    const [formSvcResult, userSvcResult] = await Promise.allSettled([
      this.formSvc.request<UpstreamHealth>('/health', { timeoutMs: 1500, forwardAuth: false }),
      this.userSvc.request<UpstreamHealth>('/health', { timeoutMs: 1500, forwardAuth: false }),
    ]);

    const formSvc =
      formSvcResult.status === 'fulfilled' ? formSvcResult.value : { status: 'unreachable' };
    const userSvc =
      userSvcResult.status === 'fulfilled' ? userSvcResult.value : { status: 'unreachable' };

    return {
      status: formSvc.status === 'ok' && userSvc.status === 'ok' ? 'ok' : 'degraded',
      bff: 'ok',
      upstreams: { formSvc, userSvc },
      latencyMs: Date.now() - startedAt,
    };
  }
}
