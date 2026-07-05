import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from './env.schema';

@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get nodeEnv(): Env['NODE_ENV'] {
    return this.config.get('NODE_ENV', { infer: true });
  }

  get port(): number {
    return this.config.get('PORT', { infer: true });
  }

  get formSvcUrl(): string {
    return this.config.get('FORM_SVC_URL', { infer: true });
  }

  get userSvcUrl(): string {
    return this.config.get('USER_SVC_URL', { infer: true });
  }

  get upstreamTimeoutMs(): number {
    return this.config.get('UPSTREAM_TIMEOUT_MS', { infer: true });
  }

  get jwtSecret(): string {
    return this.config.get('JWT_SECRET', { infer: true });
  }
}
