import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'tessera.roles';

/**
 * 声明式 RBAC：@Roles('finance') 标在 controller 或 handler 上，
 * 由全局 RolesGuard 统一执行。声明与执行分离——业务代码里不出现 if 角色判断。
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
