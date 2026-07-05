import { TenantContextService } from '../../../common/context/tenant-context.service';
import { FormSvcClient } from '../../../upstream/form-svc.client';
import { UserSvcClient } from '../../../upstream/user-svc.client';
import { ApprovalsController } from '../approvals.controller';

const PENDING_INSTANCE = {
  id: 'inst-1',
  templateKey: 'expense-reimbursement',
  submitterId: 'u-zhangsan',
  approverId: 'u-lisi',
  status: 'pending_approval',
  formData: { amount: 8000 },
  submittedAt: '2026-07-05T00:00:00.000Z',
};

function makeController(options: { userSvcFails?: boolean } = {}) {
  const formSvcRequest = jest.fn((path: string) => {
    if (path.startsWith('/instances?')) return Promise.resolve([PENDING_INSTANCE]);
    if (path === '/templates') {
      return Promise.resolve([{ key: 'expense-reimbursement', title: '费用报销' }]);
    }
    return Promise.resolve({ ...PENDING_INSTANCE, status: 'approved' });
  });
  const userSvcRequest = jest.fn(() =>
    options.userSvcFails
      ? Promise.reject(new Error('user-svc down'))
      : Promise.resolve([{ id: 'u-zhangsan', name: '张三' }]),
  );
  const tenantContext = {
    requiredPrincipal: { userId: 'u-lisi', tenantId: 't-acme', roles: ['finance'] },
  } as unknown as TenantContextService;

  const controller = new ApprovalsController(
    { request: formSvcRequest } as unknown as FormSvcClient,
    { request: userSvcRequest } as unknown as UserSvcClient,
    tenantContext,
  );
  return { controller, formSvcRequest, userSvcRequest };
}

describe('ApprovalsController', () => {
  it('聚合出 submitterName 与 templateTitle，degraded 为空', async () => {
    const { controller } = makeController();
    const result = await controller.pending();
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({
      submitterName: '张三',
      templateTitle: '费用报销',
      amount: 8000,
    });
    expect(result.degraded).toEqual([]);
  });

  it('user-svc 挂掉：姓名降级为 null、degraded 声明、列表主体不受影响', async () => {
    const { controller } = makeController({ userSvcFails: true });
    const result = await controller.pending();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].submitterName).toBeNull();
    expect(result.items[0].templateTitle).toBe('费用报销');
    expect(result.degraded).toEqual(['user-svc']);
  });

  it('decision 原样转发 action 与 comment 给领域服务', async () => {
    const { controller, formSvcRequest } = makeController();
    await controller.decide('inst-1', { action: 'approve', comment: 'OK' });
    expect(formSvcRequest).toHaveBeenCalledWith('/instances/inst-1/decision', {
      method: 'POST',
      body: { action: 'approve', comment: 'OK' },
    });
  });
});
