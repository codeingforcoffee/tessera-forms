import type {
  ApprovalsResponse,
  CatalogResponse,
  LinkagePatch,
  LoginResult,
  SubmissionsResponse,
  TrimmedSchema,
} from '../types/schema';
import { apiFetch } from './http';

/**
 * 类型化 API 层：薄薄一层，但页面代码从此有完整类型提示。
 * 注意路径全是相对的 /api/...——本地由 Vite proxy 转给 BFF，
 * 生产由网关路由，前端代码不感知环境。
 */

export function login(tenantSlug: string, email: string, password: string): Promise<LoginResult> {
  return apiFetch<LoginResult>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ tenantSlug, email, password }),
  });
}

export function getSchema(key: string): Promise<TrimmedSchema> {
  return apiFetch<TrimmedSchema>(`/api/forms/${encodeURIComponent(key)}/schema`);
}

export function calculate(
  key: string,
  formData: Record<string, unknown>,
): Promise<{ patches: LinkagePatch[] }> {
  return apiFetch(`/api/forms/${encodeURIComponent(key)}/calculate`, {
    method: 'POST',
    body: JSON.stringify({ formData }),
  });
}

export function submit(key: string, formData: Record<string, unknown>): Promise<unknown> {
  return apiFetch(`/api/forms/${encodeURIComponent(key)}/submit`, {
    method: 'POST',
    body: JSON.stringify({ formData }),
  });
}

export function mySubmissions(): Promise<SubmissionsResponse> {
  return apiFetch<SubmissionsResponse>('/api/my/submissions');
}

export function getCatalog(): Promise<CatalogResponse> {
  return apiFetch<CatalogResponse>('/api/forms');
}

export function myApprovals(): Promise<ApprovalsResponse> {
  return apiFetch<ApprovalsResponse>('/api/approvals');
}

export function decideApproval(
  id: string,
  action: 'approve' | 'reject',
  comment?: string,
): Promise<unknown> {
  return apiFetch(`/api/approvals/${encodeURIComponent(id)}/decision`, {
    method: 'POST',
    body: JSON.stringify({ action, comment: comment || undefined }),
  });
}
