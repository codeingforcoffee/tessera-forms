import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantContextService } from '../context/tenant-context.service';
import { ROLES_KEY } from './roles.decorator';

/**
 * RBAC 在 BFF 的落点：角色来自验签后的 JWT claims（绝不信请求体/头里的角色声明）。
 *
 * 注册顺序即执行顺序：本 guard 在 AuthModule 里注册在 JwtAuthGuard 之后，
 * 运行时 principal 一定已写入 CLS。403 与 401 语义不同——
 * 401 是"你是谁我不知道"，403 是"我知道你是谁，但你不能做这件事"。
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tenantContext: TenantContextService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) {
      return true; // 没标 @Roles 的路由不受影响（@Public 路由天然没有角色元数据）
    }
    const principal = this.tenantContext.principal;
    if (!principal) {
      throw new UnauthorizedException('No principal for role check');
    }
    if (required.some((role) => principal.roles.includes(role))) {
      return true;
    }
    // GlobalExceptionFilter 会把 403 映射为统一错误格式 TESSERA_FORBIDDEN
    throw new ForbiddenException(`需要角色：${required.join('/')}`);
  }
}
