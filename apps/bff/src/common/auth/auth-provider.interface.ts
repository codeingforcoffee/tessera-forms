import { RequestPrincipal } from '../context/request-principal';

export const AUTH_PROVIDER = Symbol('AUTH_PROVIDER');

/**
 * BFF 侧的认证边界：只校验 token、解析身份，绝不签发。
 * 签发是身份 owner（forms-service / 企业 IdP）的职责。
 */
export interface AuthProvider {
  validate(token: string): Promise<RequestPrincipal>;
}
