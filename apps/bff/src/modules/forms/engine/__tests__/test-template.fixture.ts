import { FormTemplate } from '../../template.types';

/** 与 mock-form-svc 的贷款模板同构的测试夹具（关键字段与规则） */
export const TEST_TEMPLATE: FormTemplate = {
  key: 'loan-application',
  title: '企业贷款申请（测试）',
  version: '1.0',
  category: '信贷',
  description: '测试夹具',
  fields: [
    { id: 'companyName', type: 'input', label: '企业名称', required: true },
    {
      id: 'companyType',
      type: 'select',
      label: '企业类型',
      required: true,
      options: [
        { label: '民营企业', value: 'private' },
        { label: '外资企业', value: 'foreign' },
      ],
    },
    { id: 'foreignCountry', type: 'input', label: '外资来源国', hidden: true },
    {
      id: 'amount',
      type: 'number',
      label: '申请金额（元）',
      required: true,
      validations: [
        { type: 'min', value: 100000, message: '申请金额不能低于 10 万元' },
        { type: 'max', value: 100000000, message: '申请金额不能超过 1 亿元' },
      ],
    },
    { id: 'termMonths', type: 'number', label: '贷款期限（月）', required: true },
    { id: 'monthlyPayment', type: 'number', label: '月均还款（试算）', readonly: true },
    { id: 'guarantorName', type: 'input', label: '担保人姓名', hidden: true },
    {
      id: 'guarantorPhone',
      type: 'input',
      label: '担保人手机号',
      hidden: true,
      validations: [{ type: 'pattern', value: '^1[3-9]\\d{9}$', message: '手机号格式不正确' }],
    },
    {
      id: 'creditAuth',
      type: 'checkbox',
      label: '授权查询企业征信',
      validations: [{ type: 'mustBeTrue', message: '必须授权查询征信才能提交' }],
    },
    {
      id: 'financeOpinion',
      type: 'textarea',
      label: '财务审批意见',
      roles: ['finance'],
    },
  ],
  rules: [
    {
      id: 'rule-foreign-country',
      when: { field: 'companyType', op: 'eq', value: 'foreign' },
      then: [{ type: 'show', target: 'foreignCountry' }],
      otherwise: [{ type: 'hide', target: 'foreignCountry' }],
    },
    {
      id: 'rule-guarantor-over-5m',
      when: { field: 'amount', op: 'gt', value: 5000000 },
      then: [
        { type: 'show', target: 'guarantorName' },
        { type: 'show', target: 'guarantorPhone' },
        { type: 'setRequired', target: 'guarantorName', required: true },
        { type: 'setRequired', target: 'guarantorPhone', required: true },
      ],
      otherwise: [
        { type: 'hide', target: 'guarantorName' },
        { type: 'hide', target: 'guarantorPhone' },
        { type: 'setRequired', target: 'guarantorName', required: false },
        { type: 'setRequired', target: 'guarantorPhone', required: false },
      ],
    },
    {
      id: 'rule-monthly-payment',
      when: { field: 'termMonths', op: 'gt', value: 0 },
      then: [
        {
          type: 'compute',
          target: 'monthlyPayment',
          expr: { op: 'div', left: 'amount', right: 'termMonths' },
        },
      ],
    },
  ],
};

/** 一份能通过全部校验的基准数据 */
export const VALID_FORM_DATA: Record<string, unknown> = {
  companyName: '某某科技有限公司',
  companyType: 'private',
  amount: 2000000,
  termMonths: 24,
  creditAuth: true,
};
