import { validateSubmission } from '../validators';
import { TEST_TEMPLATE, VALID_FORM_DATA } from './test-template.fixture';

function errorsFor(overrides: Record<string, unknown>) {
  return validateSubmission(TEST_TEMPLATE, { ...VALID_FORM_DATA, ...overrides });
}

describe('validateSubmission', () => {
  it('passes a fully valid submission', () => {
    expect(validateSubmission(TEST_TEMPLATE, VALID_FORM_DATA)).toEqual([]);
  });

  it('reports missing required fields', () => {
    const errors = errorsFor({ companyName: '' });
    expect(errors).toContainEqual({ fieldId: 'companyName', message: '企业名称为必填项' });
  });

  it('enforces min/max on amount', () => {
    expect(errorsFor({ amount: 50000 })).toContainEqual({
      fieldId: 'amount',
      message: '申请金额不能低于 10 万元',
    });
    expect(errorsFor({ amount: 200000000 })).toContainEqual({
      fieldId: 'amount',
      message: '申请金额不能超过 1 亿元',
    });
  });

  it('rejects submission without credit authorization', () => {
    const errors = errorsFor({ creditAuth: false });
    expect(errors).toContainEqual({
      fieldId: 'creditAuth',
      message: '必须授权查询征信才能提交',
    });
  });

  it('requires guarantor fields only when the linkage makes them required', () => {
    // 600 万触发动态必填：担保人缺失 → 报错
    const overThreshold = errorsFor({ amount: 6000000 });
    expect(overThreshold).toContainEqual({
      fieldId: 'guarantorName',
      message: '担保人姓名为必填项',
    });

    // 200 万不触发：同样没填担保人，但不报错
    const underThreshold = errorsFor({ amount: 2000000 });
    expect(underThreshold.filter((e) => e.fieldId.startsWith('guarantor'))).toHaveLength(0);
  });

  it('validates guarantor phone pattern once visible', () => {
    const errors = errorsFor({
      amount: 6000000,
      guarantorName: '王担保',
      guarantorPhone: '12345',
    });
    expect(errors).toContainEqual({ fieldId: 'guarantorPhone', message: '手机号格式不正确' });
  });

  it('skips validation for hidden fields (foreignCountry when not foreign)', () => {
    const errors = errorsFor({ companyType: 'private', foreignCountry: '' });
    expect(errors.filter((e) => e.fieldId === 'foreignCountry')).toHaveLength(0);
  });
});
