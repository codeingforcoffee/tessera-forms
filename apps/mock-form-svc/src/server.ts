import { randomUUID } from 'node:crypto';
import express, { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { chaosMiddleware } from './chaos';
import { APPROVAL_ROUTES, TEMPLATES } from './templates.data';

const PORT = Number(process.env.PORT ?? 3001);
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-me-in-production';

interface FormInstance {
  id: string;
  templateKey: string;
  submitterId: string;
  approverId: string | null;
  status: string;
  formData: Record<string, unknown>;
  submittedAt: string;
  decidedAt: string | null;
  decisionComment: string | null;
}

/** 内存"数据库"：重启即清空，这是 mock 的自觉 */
const instances = new Map<string, FormInstance>();

const app = express();
app.use(express.json());
app.use(chaosMiddleware);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'mock-form-svc', instanceCount: instances.size });
});

function requireJwt(req: Request, res: Response, next: NextFunction): void {
  const [type, token] = (req.headers.authorization ?? '').split(' ');
  if (type !== 'Bearer' || !token) {
    res
      .status(401)
      .json({ statusCode: 401, code: 'TESSERA_UNAUTHORIZED', message: 'Missing bearer token' });
    return;
  }
  try {
    // 留住验签后的 sub：决策端点要用它做"是不是被指派的审批人"判定
    const payload = jwt.verify(token, JWT_SECRET) as { sub?: string };
    res.locals.sub = payload.sub;
    next();
  } catch {
    res
      .status(401)
      .json({ statusCode: 401, code: 'TESSERA_UNAUTHORIZED', message: 'Invalid token' });
  }
}

// 全量模板列表（不裁剪）：按角色过滤目录是 BFF 的事，领域服务只管吐数据
app.get('/templates', requireJwt, (_req, res) => {
  res.json(Object.values(TEMPLATES));
});

app.get('/templates/:key', requireJwt, (req, res) => {
  const template = TEMPLATES[String(req.params.key)];
  if (!template) {
    res
      .status(404)
      .json({ statusCode: 404, code: 'TESSERA_NOT_FOUND', message: 'Template not found' });
    return;
  }
  res.json(template);
});

app.post('/instances', requireJwt, (req, res) => {
  const { templateKey, submitterId, formData } = (req.body ?? {}) as {
    templateKey?: string;
    submitterId?: string;
    formData?: Record<string, unknown>;
  };
  if (!templateKey || !submitterId || !formData) {
    res.status(400).json({
      statusCode: 400,
      code: 'TESSERA_BAD_REQUEST',
      message: 'templateKey, submitterId and formData are required',
    });
    return;
  }
  // 按模板查审批路由：命中阈值（或 always）派给财务李四，否则自动通过
  const route = APPROVAL_ROUTES[templateKey];
  const needsApproval =
    !!route && ('always' in route ? true : Number(formData[route.field] ?? 0) > route.gt);
  const instance: FormInstance = {
    id: `inst-${randomUUID().slice(0, 8)}`,
    templateKey,
    submitterId,
    approverId: needsApproval ? 'u-lisi' : null,
    status: needsApproval ? 'pending_approval' : 'auto_approved',
    formData,
    submittedAt: new Date().toISOString(),
    decidedAt: null,
    decisionComment: null,
  };
  instances.set(instance.id, instance);
  res.status(201).json(instance);
});

app.get('/instances', requireJwt, (req, res) => {
  const submitterId = String(req.query.submitterId ?? '');
  const approverId = String(req.query.approverId ?? '');
  const status = String(req.query.status ?? '');
  const list = [...instances.values()]
    .filter((instance) => !submitterId || instance.submitterId === submitterId)
    .filter((instance) => !approverId || instance.approverId === approverId)
    .filter((instance) => !status || instance.status === status)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  res.json(list);
});

app.get('/instances/:id', requireJwt, (req, res) => {
  const instance = instances.get(String(req.params.id));
  if (!instance) {
    res
      .status(404)
      .json({ statusCode: 404, code: 'TESSERA_NOT_FOUND', message: 'Instance not found' });
    return;
  }
  res.json(instance);
});

app.post('/instances/:id/decision', requireJwt, (req, res) => {
  const instance = instances.get(String(req.params.id));
  if (!instance) {
    res
      .status(404)
      .json({ statusCode: 404, code: 'TESSERA_NOT_FOUND', message: 'Instance not found' });
    return;
  }
  const { action, comment } = (req.body ?? {}) as { action?: string; comment?: string };
  if (action !== 'approve' && action !== 'reject') {
    res.status(400).json({
      statusCode: 400,
      code: 'TESSERA_BAD_REQUEST',
      message: 'action must be approve or reject',
    });
    return;
  }
  // 零信任：BFF 的 RolesGuard 是第一道墙，但领域服务不假设调用方都走过它——
  // 用自己验签出的 sub 判"是不是被指派的审批人"
  if (instance.approverId !== res.locals.sub) {
    res
      .status(403)
      .json({ statusCode: 403, code: 'TESSERA_FORBIDDEN', message: 'Not the assigned approver' });
    return;
  }
  // 状态迁移的守卫即"重复决策"的裁决：mock 单线程，这里就是竞态的最终裁判
  if (instance.status !== 'pending_approval') {
    res
      .status(409)
      .json({ statusCode: 409, code: 'TESSERA_CONFLICT', message: 'Instance already decided' });
    return;
  }
  instance.status = action === 'approve' ? 'approved' : 'rejected';
  instance.decidedAt = new Date().toISOString();
  instance.decisionComment = comment ?? null;
  res.json(instance);
});

app.listen(PORT, () => {
  console.log(`[mock-form-svc] listening on http://localhost:${PORT}`);
});
