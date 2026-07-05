/**
 * 前端视角的类型 —— 描述的是"BFF 裁剪后"的响应形状。
 * 有意不与 BFF 内部类型共享：per-frontend 契约本来就该独立演化，
 * 前端只需要认识自己实际收到的数据。
 */

export type FieldType = 'input' | 'number' | 'select' | 'checkbox' | 'textarea';

export interface SchemaField {
  id: string;
  type: FieldType;
  label: string;
  required?: boolean;
  hidden?: boolean;
  readonly?: boolean;
  placeholder?: string;
  options?: { label: string; value: string }[];
}

export interface TrimmedSchema {
  key: string;
  title: string;
  version: string;
  fields: SchemaField[];
  /** 这些字段变更时应调 POST /api/forms/:key/calculate */
  triggerFields: string[];
}

export interface LinkagePatch {
  field: string;
  action: 'show' | 'hide' | 'setRequired' | 'setValue';
  required?: boolean;
  value?: unknown;
}

/** 目录卡片（GET /api/forms）——BFF 已按角色裁剪过 */
export interface CatalogItem {
  key: string;
  title: string;
  category: string;
  description: string;
  version: string;
  fieldCount: number;
}

export interface CatalogResponse {
  items: CatalogItem[];
}

/** 待我审批列表项（GET /api/approvals，仅 finance 角色可访问） */
export interface ApprovalItem {
  id: string;
  templateKey: string;
  templateTitle: string | null;
  submitterName: string | null;
  amount: number | null;
  submittedAt: string;
  status: string;
}

export interface ApprovalsResponse {
  items: ApprovalItem[];
  degraded: string[];
}

export interface SubmissionItem {
  id: string;
  templateKey: string;
  templateTitle: string | null;
  status: string;
  submittedAt: string;
  amount: number | null;
  companyName: string | null;
  submitterName: string | null;
  approverName: string | null;
}

export interface SubmissionsResponse {
  items: SubmissionItem[];
  /** 非空表示部分数据降级（如 user-svc 超时导致姓名缺失） */
  degraded: string[];
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  tenantId: string;
  tenantSlug: string;
  roles: string[];
}

export interface LoginResult {
  accessToken: string;
  user: AuthUser;
}

/** 422 时 BFF details 里的逐字段错误 */
export interface FieldError {
  fieldId: string;
  message: string;
}
