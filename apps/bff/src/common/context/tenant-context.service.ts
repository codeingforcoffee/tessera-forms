import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { CLS_ACCESS_TOKEN, CLS_PRINCIPAL, RequestPrincipal } from './request-principal';

/**
 * Request-scoped context backed by AsyncLocalStorage.
 *
 * BFF 版本比领域服务多存一样东西：原始 access token。
 * BFF 自己验签用于路由决策，但调用上游时把原始 token 原样转发——
 * 让领域服务独立完成自己的认证，BFF 不背书、不代签（零信任内网的基本姿势）。
 */
@Injectable()
export class TenantContextService {
  constructor(private readonly cls: ClsService) {}

  setPrincipal(principal: RequestPrincipal): void {
    this.cls.set(CLS_PRINCIPAL, principal);
  }

  get principal(): RequestPrincipal | undefined {
    return this.cls.get(CLS_PRINCIPAL);
  }

  get requiredPrincipal(): RequestPrincipal {
    const principal = this.principal;
    if (!principal) {
      throw new UnauthorizedException('No principal in request context');
    }
    return principal;
  }

  setAccessToken(token: string): void {
    this.cls.set(CLS_ACCESS_TOKEN, token);
  }

  get accessToken(): string | undefined {
    return this.cls.get(CLS_ACCESS_TOKEN);
  }

  get requestId(): string | undefined {
    return this.cls.getId();
  }
}
