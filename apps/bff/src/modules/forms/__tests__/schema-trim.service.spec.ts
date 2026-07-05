import { SchemaTrimService } from '../schema-trim.service';
import { FormTemplate } from '../template.types';

function makeTemplate(overrides: Partial<FormTemplate>): FormTemplate {
  return {
    key: 'demo',
    title: '演示表单',
    version: '1.0',
    category: '演示',
    description: '测试用',
    fields: [],
    rules: [],
    ...overrides,
  };
}

describe('SchemaTrimService catalog trimming', () => {
  const service = new SchemaTrimService();

  const openTemplate = makeTemplate({ key: 'open-form' });
  const financeTemplate = makeTemplate({ key: 'finance-form', roles: ['finance'] });

  it('canAccess: 无模板级 roles 全员可见，有 roles 只对命中角色开放', () => {
    expect(service.canAccess(openTemplate, ['employee'])).toBe(true);
    expect(service.canAccess(financeTemplate, ['employee'])).toBe(false);
    expect(service.canAccess(financeTemplate, ['finance'])).toBe(true);
  });

  it('toCatalog: 员工看不到 finance 模板，财务能看到', () => {
    const templates = [openTemplate, financeTemplate];
    expect(service.toCatalog(templates, ['employee']).map((item) => item.key)).toEqual([
      'open-form',
    ]);
    expect(service.toCatalog(templates, ['finance']).map((item) => item.key)).toEqual([
      'open-form',
      'finance-form',
    ]);
  });

  it('toCatalog: fieldCount 是字段裁剪后的数量——目录本身也是 per-frontend 的', () => {
    const template = makeTemplate({
      fields: [
        { id: 'a', type: 'input', label: '全员字段' },
        { id: 'b', type: 'textarea', label: '财务字段', roles: ['finance'] },
      ],
    });
    expect(service.toCatalog([template], ['employee'])[0].fieldCount).toBe(1);
    expect(service.toCatalog([template], ['finance'])[0].fieldCount).toBe(2);
  });
});
