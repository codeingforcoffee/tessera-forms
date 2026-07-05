import { Injectable } from '@nestjs/common';
import { TenantContextService } from '../common/context/tenant-context.service';
import { AppConfigService } from '../config/app-config.service';
import { UpstreamHttpClient } from './upstream-http.client';

/** 表单领域上游：模板与实例的 owner */
@Injectable()
export class FormSvcClient extends UpstreamHttpClient {
  constructor(config: AppConfigService, tenantContext: TenantContextService) {
    super(
      {
        serviceName: 'form-svc',
        baseUrl: config.formSvcUrl,
        defaultTimeoutMs: config.upstreamTimeoutMs,
      },
      tenantContext,
    );
  }
}
