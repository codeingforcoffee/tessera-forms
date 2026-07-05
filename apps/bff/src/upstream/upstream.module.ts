import { Global, Module } from '@nestjs/common';
import { FormSvcClient } from './form-svc.client';
import { UserSvcClient } from './user-svc.client';

@Global()
@Module({
  providers: [FormSvcClient, UserSvcClient],
  exports: [FormSvcClient, UserSvcClient],
})
export class UpstreamModule {}
