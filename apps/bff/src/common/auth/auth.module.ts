import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AppConfigModule } from '../../config/app-config.module';
import { AppConfigService } from '../../config/app-config.service';
import { AUTH_PROVIDER } from './auth-provider.interface';
import { JwtVerifyProvider } from './jwt-verify.provider';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        secret: config.jwtSecret,
      }),
    }),
  ],
  providers: [
    JwtVerifyProvider,
    { provide: AUTH_PROVIDER, useExisting: JwtVerifyProvider },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // 顺序即语义：全局 guard 按注册顺序执行，RolesGuard 依赖 JwtAuthGuard 已写入 CLS 的 principal
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AUTH_PROVIDER],
})
export class AuthModule {}
