/**
 * 上游模板的 BFF 视角类型。
 * 有意不做跨包共享：mock 只是端 JSON 不需要类型；前端按"裁剪后"的响应
 * 自定义视图类型——per-frontend 契约本来就该独立演化。
 */

export type FieldType = 'input' | 'number' | 'select' | 'checkbox' | 'textarea';

export interface FieldValidation {
  type: 'min' | 'max' | 'pattern' | 'mustBeTrue';
  value?: number | string;
  message: string;
}

export interface TemplateField {
  id: string;
  type: FieldType;
  label: string;
  required?: boolean;
  hidden?: boolean;
  readonly?: boolean;
  placeholder?: string;
  options?: { label: string; value: string }[];
  /** 字段级可见角色；缺省对所有角色可见。裁剪发生在 BFF，不下发给前端 */
  roles?: string[];
  validations?: FieldValidation[];
}

export type ConditionOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte';

export interface RuleCondition {
  field: string;
  op: ConditionOp;
  value: unknown;
}

export interface ComputeExpr {
  op: 'div' | 'mul' | 'add' | 'sub';
  left: string;
  right: string;
}

export interface LinkageAction {
  type: 'show' | 'hide' | 'setRequired' | 'compute';
  target: string;
  required?: boolean;
  expr?: ComputeExpr;
}

export interface LinkageRule {
  id: string;
  when: RuleCondition;
  then: LinkageAction[];
  otherwise?: LinkageAction[];
}

export interface FormTemplate {
  key: string;
  title: string;
  version: string;
  category: string;
  description: string;
  /** 模板级可见角色；缺省全员可见。与字段级 roles 是两把不同的刀：
   *  模板级决定"这张表存不存在"，字段级决定"这张表长什么样" */
  roles?: string[];
  fields: TemplateField[];
  rules: LinkageRule[];
}

/** 目录卡片：per-frontend 的最小形状，绝不把整个模板甩给前端 */
export interface FormCatalogItem {
  key: string;
  title: string;
  category: string;
  description: string;
  version: string;
  fieldCount: number;
}

/** 裁剪后下发给前端的形状：无 roles 元数据、无规则体 */
export interface TrimmedSchema {
  key: string;
  title: string;
  version: string;
  fields: Omit<TemplateField, 'roles'>[];
  /** 这些字段变更时前端应调 POST /calculate */
  triggerFields: string[];
}
