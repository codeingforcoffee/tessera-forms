import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { RequestPrincipal } from '../context/request-principal';
import { AuthProvider } from './auth-provider.interface';

interface JwtClaims {
  sub: string;
  tid: string;
  roles: string[];
  email: string;
  name: string;
}

/**
 * 验签专用 provider：与签发方（forms-service）共享 HS256 密钥。
 * 注意这里没有 sign 方法——BFF 无权铸造身份。
 */
@Injectable()
export class JwtVerifyProvider implements AuthProvider {
  constructor(private readonly jwt: JwtService) {}

  async validate(token: string): Promise<RequestPrincipal> {
    let claims: JwtClaims;
    try {
      claims = await this.jwt.verifyAsync<JwtClaims>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (!claims.sub || !claims.tid) {
      throw new UnauthorizedException('Token is missing required claims');
    }
    return {
      userId: claims.sub,
      tenantId: claims.tid,
      roles: claims.roles ?? [],
      email: claims.email,
      name: claims.name,
    };
  }
}
