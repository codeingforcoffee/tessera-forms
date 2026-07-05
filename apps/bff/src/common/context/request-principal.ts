export interface RequestPrincipal {
  userId: string;
  tenantId: string;
  roles: string[];
  email: string;
  name: string;
}

export const CLS_PRINCIPAL = 'tessera.principal';
export const CLS_ACCESS_TOKEN = 'tessera.accessToken';
