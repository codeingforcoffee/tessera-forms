# Tessera Forms — 前端 + BFF 学习项目

亲手学习 **BFF（Backend for Frontend）模式**：前端和 BFF 是主角，身后的领域服务用内存 mock 代替。业务载体是企业表单填报台——表单中心选业务、动态表单联动填报、财务审批工作台（PRD 见 [docs/MVP_PRD.md](docs/MVP_PRD.md) 的简化版）。

```
┌──────────────────────┐
│  apps/web :5173      │  Vue3 + Vite（/api 代理到 BFF）
└──────────┬───────────┘
           │ 只打这一个入口
┌──────────▼───────────┐
│  apps/bff :3000      │  NestJS 纯 BFF：无数据库、验签不签发
│                      │  裁剪 / 聚合 / 校验编排 / RBAC / 超时降级
└─────┬──────────┬─────┘
      │          │
┌─────▼─────┐ ┌──▼──────────┐
│ mock-form │ │ mock-user   │   极简 express 内存 mock
│ svc :3001 │ │ svc :3002   │   （支持 /__chaos 故障注入）
└───────────┘ └─────────────┘
```

## 快速开始

```bash
pnpm install
pnpm dev        # turbo 并行起 4 个进程：web + bff + 双 mock
```

- 前端：http://localhost:5173
- BFF Swagger：http://localhost:3000/api/docs
- 演示账号（租户 `acme`，密码都是 `Tessera#Demo1`）：
  - `zhangsan@acme.test` — employee：目录 3 个业务、贷款表 13 个字段
  - `lisi@acme.test` — finance：目录 4 个业务（多出「预算调整」）、贷款表 14 个字段（多出「财务审批意见」）、导航多出「待我审批」——同一个系统，两种形状，全部由 BFF 裁剪

## 演示剧本（5 分钟走完所有课）

1. 张三登录 → 表单中心只有 3 块嵌片 → 打开「差旅申请」
2. 填出差天数 10、日均预算 3000 → 预计总费用自动试算 30000（联动规则在 BFF 跑）
3. 勾选「需要预支差旅费」→ 预支金额出现且变必填 → 提交（超 2 万 → 转财务审批）
4. 「我的申请」里看到 <kbd>待审批</kbd> 章戳，审批人已派给李四
5. 换李四登录 → 目录变 4 块 → 「待我审批」里通过/驳回（可填意见）
6. 换回张三 → 状态章戳变为 <kbd>已通过</kbd> / <kbd>已驳回</kbd>

## 学习地图：BFF 的每条职责 → 对应文件

| 职责 | 文件 | 一句话 |
|---|---|---|
| 调上游三条纪律（超时/错误映射/链路贯通） | `apps/bff/src/upstream/upstream-http.client.ts` | 全仓库最值得精读 |
| 每上游一个类型化 client | `apps/bff/src/upstream/form-svc.client.ts` + `user-svc.client.ts` | 10 行薄子类 |
| 验签不签发 | `apps/bff/src/common/auth/jwt-verify.provider.ts` | 签发在 mock-user-svc |
| 上下文注入（AsyncLocalStorage） | `apps/bff/src/common/context/tenant-context.service.ts` | 身份不用层层传参 |
| **RBAC：声明式角色守卫（403）** | `apps/bff/src/common/auth/roles.guard.ts` + `roles.decorator.ts` | 401 是"不知道你是谁"，403 是"知道但不许" |
| per-frontend 裁剪（字段/规则/**目录**三刀） | `apps/bff/src/modules/forms/schema-trim.service.ts` | 目录里"看不到"≠权限，每个端点独立重查 |
| 无状态计算放 BFF | `apps/bff/src/modules/forms/engine/linkage-engine.ts` | 纯函数联动引擎 |
| 校验编排 | `apps/bff/src/modules/forms/engine/validators.ts` + forms.controller 的 submit | BFF 拦第一道，领域服务是最终 owner |
| 聚合消 N+1 + 多腿装饰性降级 | `apps/bff/src/modules/my/my.controller.ts` | 姓名、模板标题两条腿各自降级 |
| **审批聚合 + 动作转发** | `apps/bff/src/modules/approvals/approvals.controller.ts` | 状态迁移的 owner 是领域服务，403/409 原样透传 |
| fan-out 聚合 | `apps/bff/src/modules/health/health.controller.ts` | Promise.allSettled |
| 统一错误格式 | `apps/bff/src/common/http/global-exception.filter.ts` | TESSERA_xxx + requestId |
| 零信任内网（上游独立验证） | `apps/mock-form-svc/src/server.ts` 的 decision 端点 | 领域服务不假设调用方走过 BFF |
| 前端侧：token 注入 / 401 与 403 分流 | `apps/web/src/api/http.ts` | 401 踢登录页，403 留在页面 |
| 前端侧：schema 驱动渲染 + triggerFields 联动 | `apps/web/src/components/form/DynamicForm.vue` | 只盯 BFF 声明过的字段 |

## 降级演示 runbook（BFF 的核心价值）

```bash
# 1. 正常状态：我的申请列表带提交人/审批人姓名
curl -s localhost:3000/api/my/submissions -H "Authorization: Bearer $TOKEN"

# 2. 给 user-svc 注入 5 秒延迟（运行时生效，无需重启）
curl -X POST localhost:3002/__chaos -H 'content-type: application/json' -d '{"delayMs":5000}'

# 3. 再查：~800ms 返回（不是 5s！），姓名列为 null，degraded:["user-svc"]
#    —— 主资源照常、装饰性资源降级、短超时预算保护整体延迟

# 4. 恢复
curl -X POST localhost:3002/__chaos -H 'content-type: application/json' -d '{"delayMs":0}'
```

其他可玩：`{"failRate":0.5}` 注入 50% 随机失败；把 mock-form-svc 整个杀掉再访问表单页，看 502 `TESSERA_UPSTREAM_UNAVAILABLE` 如何一路透传到前端。

## 权限演示 runbook（裁剪 ≠ 权限，403/409 语义）

```bash
# 先拿两个人的 token
TZ=$(curl -s localhost:3000/api/auth/login -H 'content-type: application/json' \
  -d '{"tenantSlug":"acme","email":"zhangsan@acme.test","password":"Tessera#Demo1"}' | jq -r .accessToken)
TL=$(curl -s localhost:3000/api/auth/login -H 'content-type: application/json' \
  -d '{"tenantSlug":"acme","email":"lisi@acme.test","password":"Tessera#Demo1"}' | jq -r .accessToken)

# 目录按角色裁剪：张三 3 个、李四 4 个
curl -s localhost:3000/api/forms -H "Authorization: Bearer $TZ" | jq '.items | length'
curl -s localhost:3000/api/forms -H "Authorization: Bearer $TL" | jq '.items | length'

# 张三 URL 直接猜 key → 403（目录裁剪只是 UX，每个端点独立重查权限）
curl -s localhost:3000/api/forms/budget-adjustment/schema -H "Authorization: Bearer $TZ" | jq .code

# 张三访问审批台 → 403（RolesGuard：@Roles('finance')）
curl -s localhost:3000/api/approvals -H "Authorization: Bearer $TZ" | jq .code

# 对同一申请决策两次 → 第二次 409 TESSERA_CONFLICT（领域服务裁决，BFF 原样透传）
curl -s -X POST localhost:3000/api/approvals/<id>/decision -H "Authorization: Bearer $TL" \
  -H 'content-type: application/json' -d '{"action":"approve"}'
```

## 常用命令

```bash
pnpm dev          # 起全部 4 个进程
pnpm build        # turbo 全仓构建
pnpm test         # bff 单测（33 个：上游 client / 联动引擎 / 校验器 / 裁剪 / RolesGuard / 审批聚合 / env）
pnpm lint
```

## 仓库结构

```
apps/
  web/              # Vue3 前端：表单中心 / 动态填报 / 我的申请 / 审批工作台
  bff/              # NestJS 纯 BFF（学习主角，测试在各目录 __tests__/ 下）
  mock-form-svc/    # 内存 mock：模板注册表 / 实例 / 审批决策（一眼看出不是重点）
  mock-user-svc/    # 内存 mock：登录签 JWT / 用户查询
```
