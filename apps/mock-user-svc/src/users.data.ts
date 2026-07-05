/**
 * 演示账号（内存数据）。密码明文比对——这是 mock 的自觉：
 * 它存在的意义是让 BFF 有个上游可调，不是示范怎么做认证。
 */
export interface DemoUser {
  id: string;
  tenantId: string;
  tenantSlug: string;
  email: string;
  password: string;
  name: string;
  dept: string;
  roles: string[];
}

export const DEMO_USERS: DemoUser[] = [
  {
    id: 'u-zhangsan',
    tenantId: 't-acme',
    tenantSlug: 'acme',
    email: 'zhangsan@acme.test',
    password: 'Tessera#Demo1',
    name: '张三',
    dept: '销售部',
    roles: ['employee'],
  },
  {
    id: 'u-lisi',
    tenantId: 't-acme',
    tenantSlug: 'acme',
    email: 'lisi@acme.test',
    password: 'Tessera#Demo1',
    name: '李四',
    dept: '财务部',
    roles: ['finance'],
  },
];

/** 对外可见的用户形状（不含密码） */
export function toPublicUser(user: DemoUser) {
  return { id: user.id, name: user.name, email: user.email, dept: user.dept, roles: user.roles };
}
