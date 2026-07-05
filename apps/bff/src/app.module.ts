import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { AuthModule } from './common/auth/auth.module';
import { ContextModule } from './common/context/context.module';
import { GlobalExceptionFilter } from './common/http/global-exception.filter';
import { LoggingInterceptor } from './common/http/logging.interceptor';
import { AppConfigModule } from './config/app-config.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { AuthGatewayModule } from './modules/auth-gateway/auth-gateway.module';
import { FormsModule } from './modules/forms/forms.module';
import { HealthModule } from './modules/health/health.module';
import { MyModule } from './modules/my/my.module';
import { UpstreamModule } from './upstream/upstream.module';

@Module({
  imports: [
    AppConfigModule,
    ContextModule,
    AuthModule,
    UpstreamModule,
    AuthGatewayModule,
    FormsModule,
    ApprovalsModule,
    MyModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
  ],
})
export class AppModule {}
