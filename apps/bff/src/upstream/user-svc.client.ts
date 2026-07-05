import { Injectable } from '@nestjs/common';
import { TenantContextService } from '../common/context/tenant-context.service';
import { AppConfigService } from '../config/app-config.service';
import { UpstreamHttpClient } from './upstream-http.client';

/** 身份上游：登录/JWT 签发/用户查询的 owner */
@Injectable()
export class UserSvcClient extends UpstreamHttpClient {
  constructor(config: AppConfigService, tenantContext: TenantContextService) {
    super(
      {
        serviceName: 'user-svc',
        baseUrl: config.userSvcUrl,
        defaultTimeoutMs: config.upstreamTimeoutMs,
      },
      tenantContext,
    );
  }
}
