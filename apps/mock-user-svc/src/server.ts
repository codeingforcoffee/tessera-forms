import express, { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { chaosMiddleware } from './chaos';
import { DEMO_USERS, toPublicUser } from './users.data';

const PORT = Number(process.env.PORT ?? 3002);
// demo 用对称密钥，必须与 BFF 一致；生产应换 RS256——身份服务持私钥，BFF 只拿公钥验签
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-me-in-production';

const app = express();
app.use(express.json());
app.use(chaosMiddleware);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'mock-user-svc' });
});

/**
 * 身份 owner 的核心职责：校验凭据 + 签发 JWT。
 * claims 形状 { sub, tid, roles, email, name } 是与 BFF 验签层的契约
 * （见 apps/bff/src/common/auth/jwt-verify.provider.ts），不能随意更改。
 */
app.post('/login', (req, res) => {
  const { tenantSlug, email, password } = (req.body ?? {}) as Record<string, string>;
  const user = DEMO_USERS.find((u) => u.tenantSlug === tenantSlug && u.email === email);
  if (!user || user.password !== password) {
    res
      .status(401)
      .json({ statusCode: 401, code: 'TESSERA_UNAUTHORIZED', message: 'Invalid credentials' });
    return;
  }
  const accessToken = jwt.sign(
    { sub: user.id, tid: user.tenantId, roles: user.roles, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '8h' },
  );
  res.json({
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      tenantId: user.tenantId,
      tenantSlug: user.tenantSlug,
      roles: user.roles,
    },
  });
});

/**
 * 上游独立验证请求方的 token——BFF 转发原始 token 而非代签，
 * 每个服务自己决定信不信（零信任内网的基本姿势）。
 */
function requireJwt(req: Request, res: Response, next: NextFunction): void {
  const [type, token] = (req.headers.authorization ?? '').split(' ');
  if (type !== 'Bearer' || !token) {
    res
      .status(401)
      .json({ statusCode: 401, code: 'TESSERA_UNAUTHORIZED', message: 'Missing bearer token' });
    return;
  }
  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res
      .status(401)
      .json({ statusCode: 401, code: 'TESSERA_UNAUTHORIZED', message: 'Invalid token' });
  }
}

/** 批量查询（?ids=u1,u2）——BFF 聚合页用它消 N+1 */
app.get('/users', requireJwt, (req, res) => {
  const ids = String(req.query.ids ?? '')
    .split(',')
    .filter(Boolean);
  res.json(DEMO_USERS.filter((u) => ids.includes(u.id)).map(toPublicUser));
});

app.get('/users/:id', requireJwt, (req, res) => {
  const user = DEMO_USERS.find((u) => u.id === req.params.id);
  if (!user) {
    res.status(404).json({ statusCode: 404, code: 'TESSERA_NOT_FOUND', message: 'User not found' });
    return;
  }
  res.json(toPublicUser(user));
});

app.listen(PORT, () => {
  console.log(`[mock-user-svc] listening on http://localhost:${PORT}`);
});
