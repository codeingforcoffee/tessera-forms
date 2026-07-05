import { NextFunction, Request, Response } from 'express';

/**
 * 故障注入：给 BFF 的降级演示当道具。
 *
 * 运行时开关（无需重启）：
 *   curl -X POST localhost:PORT/__chaos -H 'content-type: application/json' -d '{"delayMs":5000,"failRate":0}'
 *   curl localhost:PORT/__chaos            # 查看当前状态
 * 环境变量兜底：MOCK_DELAY_MS / MOCK_FAIL_RATE
 */
const state = {
  delayMs: Number(process.env.MOCK_DELAY_MS ?? 0),
  failRate: Number(process.env.MOCK_FAIL_RATE ?? 0),
};

export function chaosMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.path === '/__chaos') {
    if (req.method === 'POST') {
      state.delayMs = Math.max(0, Number(req.body?.delayMs ?? 0));
      state.failRate = Math.min(1, Math.max(0, Number(req.body?.failRate ?? 0)));
    }
    res.json(state);
    return;
  }

  const proceed = () => {
    if (state.failRate > 0 && Math.random() < state.failRate) {
      res
        .status(500)
        .json({ statusCode: 500, code: 'MOCK_CHAOS_FAILURE', message: 'chaos-injected failure' });
      return;
    }
    next();
  };

  if (state.delayMs > 0) {
    setTimeout(proceed, state.delayMs);
  } else {
    proceed();
  }
}
