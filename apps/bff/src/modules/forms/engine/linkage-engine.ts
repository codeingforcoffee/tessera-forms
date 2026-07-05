import {
  ComputeExpr,
  FormTemplate,
  LinkageAction,
  RuleCondition,
} from '../template.types';

export interface LinkagePatch {
  field: string;
  action: 'show' | 'hide' | 'setRequired' | 'setValue';
  required?: boolean;
  value?: unknown;
}

/**
 * demo 级联动引擎：纯函数，按声明顺序单遍执行所有规则。
 *
 * 这正是"无状态计算放 BFF"的示范——不碰存储、不产生副作用，
 * 输入 (模板, 表单数据)，输出 patch 列表，天然可单测、可水平扩展。
 *
 * 生产版的差距（见 PRD FR-02）：规则多了以后要编译成依赖图（DAG），
 * 做环检测、拓扑排序、增量计算（从变更字段出发只算受影响子图）。
 * demo 规模（几条规则）单遍全量即可。
 */
export function runLinkageRules(
  template: FormTemplate,
  formData: Record<string, unknown>,
): LinkagePatch[] {
  const patches: LinkagePatch[] = [];
  for (const rule of template.rules) {
    const actions = evalCondition(rule.when, formData) ? rule.then : (rule.otherwise ?? []);
    for (const action of actions) {
      patches.push(toPatch(action, formData));
    }
  }
  return patches;
}

function evalCondition(condition: RuleCondition, formData: Record<string, unknown>): boolean {
  const actual = formData[condition.field];
  switch (condition.op) {
    case 'eq':
      return actual === condition.value;
    case 'neq':
      return actual !== condition.value;
    case 'gt':
      return toNumber(actual) > toNumber(condition.value);
    case 'gte':
      return toNumber(actual) >= toNumber(condition.value);
    case 'lt':
      return toNumber(actual) < toNumber(condition.value);
    case 'lte':
      return toNumber(actual) <= toNumber(condition.value);
  }
}

function toPatch(action: LinkageAction, formData: Record<string, unknown>): LinkagePatch {
  switch (action.type) {
    case 'show':
      return { field: action.target, action: 'show' };
    case 'hide':
      return { field: action.target, action: 'hide' };
    case 'setRequired':
      return { field: action.target, action: 'setRequired', required: action.required ?? true };
    case 'compute':
      return {
        field: action.target,
        action: 'setValue',
        value: action.expr ? evalExpr(action.expr, formData) : null,
      };
  }
}

function evalExpr(expr: ComputeExpr, formData: Record<string, unknown>): number | null {
  const left = toNumber(formData[expr.left]);
  const right = toNumber(formData[expr.right]);
  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return null;
  }
  switch (expr.op) {
    case 'div':
      return right === 0 ? null : Math.round((left / right) * 100) / 100;
    case 'mul':
      return left * right;
    case 'add':
      return left + right;
    case 'sub':
      return left - right;
  }
}

function toNumber(value: unknown): number {
  if (value === null || value === undefined || value === '') {
    return NaN;
  }
  return Number(value);
}
