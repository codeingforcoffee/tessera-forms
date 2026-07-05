import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantContextService } from '../../context/tenant-context.service';
import { RolesGuard } from '../roles.guard';

function makeGuard(requiredRoles: string[] | undefined, principalRoles: string[] | undefined) {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(requiredRoles),
  } as unknown as Reflector;
  const tenantContext = {
    principal:
      principalRoles === undefined
        ? undefined
        : { userId: 'u-1', tenantId: 't-1', roles: principalRoles, email: '', name: '' },
  } as unknown as TenantContextService;
  return new RolesGuard(reflector, tenantContext);
}

const fakeContext = {
  getHandler: () => ({}),
  getClass: () => ({}),
} as unknown as ExecutionContext;

describe('RolesGuard', () => {
  it('没有 @Roles 元数据的路由直接放行', () => {
    expect(makeGuard(undefined, undefined).canActivate(fakeContext)).toBe(true);
  });

  it('角色命中放行', () => {
    expect(makeGuard(['finance'], ['finance', 'employee']).canActivate(fakeContext)).toBe(true);
  });

  it('角色不命中抛 403 ForbiddenException（401 是"不知道你是谁"，403 是"知道但不许"）', () => {
    const guard = makeGuard(['finance'], ['employee']);
    expect(() => guard.canActivate(fakeContext)).toThrow(ForbiddenException);
    try {
      guard.canActivate(fakeContext);
    } catch (error) {
      expect((error as ForbiddenException).getStatus()).toBe(403);
    }
  });
});
