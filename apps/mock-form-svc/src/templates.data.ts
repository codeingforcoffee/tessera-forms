/**
 * 模板注册表：4 个业务模板，模拟"表单模板服务"的数据面。
 *
 * mock 的自觉：这里只负责原样吐数据——
 * - 模板级 roles（谁能在目录里看到/发起）和字段级 roles（谁能看到某字段）
 *   都只是数据，按角色裁剪是 BFF 的事；
 * - category/description 是目录卡片的素材，也原样下发，由 BFF 决定给前端什么形状。
 */

interface MockTemplate {
  key: string;
  title: string;
  version: string;
  category: string;
  description: string;
  /** 模板级可见角色；缺省全员可见 */
  roles?: string[];
  fields: unknown[];
  rules: unknown[];
}

const LOAN_TEMPLATE: MockTemplate = {
  key: 'loan-application',
  title: '企业贷款申请',
  version: '1.0',
  category: '信贷',
  description: '企业经营性贷款申请：月供试算、担保人联动，超 500 万元转财务审批。',
  fields: [
    {
      id: 'companyName',
      type: 'input',
      label: '企业名称',
      required: true,
      placeholder: '营业执照全称',
    },
    {
      id: 'companyType',
      type: 'select',
      label: '企业类型',
      required: true,
      options: [
        { label: '国有企业', value: 'state' },
        { label: '民营企业', value: 'private' },
        { label: '外资企业', value: 'foreign' },
      ],
    },
    { id: 'foreignCountry', type: 'input', label: '外资来源国', hidden: true },
    {
      id: 'industry',
      type: 'select',
      label: '所属行业',
      required: true,
      options: [
        { label: '制造业', value: 'manufacturing' },
        { label: '信息技术', value: 'it' },
        { label: '批发零售', value: 'retail' },
      ],
    },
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
    {
      id: 'termMonths',
      type: 'number',
      label: '贷款期限（月）',
      required: true,
      validations: [
        { type: 'min', value: 6, message: '期限最短 6 个月' },
        { type: 'max', value: 60, message: '期限最长 60 个月' },
      ],
    },
    {
      id: 'repayMethod',
      type: 'select',
      label: '还款方式',
      required: true,
      options: [
        { label: '等额本息', value: 'annuity' },
        { label: '先息后本', value: 'interest_first' },
      ],
    },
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
    { id: 'purpose', type: 'textarea', label: '贷款用途说明', required: true },
    {
      id: 'financeOpinion',
      type: 'textarea',
      label: '财务审批意见',
      roles: ['finance'],
      placeholder: '仅财务角色可见（BFF 裁剪课的道具）',
    },
    { id: 'attachmentNote', type: 'input', label: '附件说明' },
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

const EXPENSE_TEMPLATE: MockTemplate = {
  key: 'expense-reimbursement',
  title: '费用报销',
  version: '1.0',
  category: '财务',
  description: '日常费用报销：差旅、办公、业务招待，超 5000 元需说明并转财务审批。',
  fields: [
    {
      id: 'expenseType',
      type: 'select',
      label: '报销类型',
      required: true,
      options: [
        { label: '差旅费', value: 'travel' },
        { label: '办公用品', value: 'office' },
        { label: '业务招待', value: 'entertainment' },
      ],
    },
    {
      id: 'amount',
      type: 'number',
      label: '报销金额（元）',
      required: true,
      validations: [
        { type: 'min', value: 1, message: '报销金额必须大于 0' },
        { type: 'max', value: 200000, message: '单笔报销不能超过 20 万元' },
      ],
    },
    {
      id: 'expenseDate',
      type: 'input',
      label: '费用发生日期',
      required: true,
      placeholder: 'YYYY-MM-DD',
      validations: [
        { type: 'pattern', value: '^\\d{4}-\\d{2}-\\d{2}$', message: '日期格式应为 YYYY-MM-DD' },
      ],
    },
    {
      id: 'invoiceCount',
      type: 'number',
      label: '发票张数',
      required: true,
      validations: [
        { type: 'min', value: 1, message: '至少 1 张发票' },
        { type: 'max', value: 100, message: '发票张数过多，请分单提交' },
      ],
    },
    { id: 'entertainGuests', type: 'input', label: '招待对象及人数', hidden: true },
    {
      id: 'largeAmountReason',
      type: 'textarea',
      label: '大额报销说明',
      hidden: true,
      placeholder: '超过 5000 元需说明用途（此单将转财务审批）',
    },
    {
      id: 'hasInvoice',
      type: 'checkbox',
      label: '已取得合规发票',
      validations: [{ type: 'mustBeTrue', message: '必须取得合规发票才能提交' }],
    },
    { id: 'remark', type: 'textarea', label: '报销说明' },
  ],
  rules: [
    {
      id: 'rule-entertain',
      when: { field: 'expenseType', op: 'eq', value: 'entertainment' },
      then: [
        { type: 'show', target: 'entertainGuests' },
        { type: 'setRequired', target: 'entertainGuests', required: true },
      ],
      otherwise: [
        { type: 'hide', target: 'entertainGuests' },
        { type: 'setRequired', target: 'entertainGuests', required: false },
      ],
    },
    {
      // 阈值与 APPROVAL_ROUTES 里的 5000 刻意一致：联动提示与审批路由讲同一件事
      id: 'rule-large-amount',
      when: { field: 'amount', op: 'gt', value: 5000 },
      then: [
        { type: 'show', target: 'largeAmountReason' },
        { type: 'setRequired', target: 'largeAmountReason', required: true },
      ],
      otherwise: [
        { type: 'hide', target: 'largeAmountReason' },
        { type: 'setRequired', target: 'largeAmountReason', required: false },
      ],
    },
  ],
};

const TRIP_TEMPLATE: MockTemplate = {
  key: 'business-trip',
  title: '差旅申请',
  version: '1.0',
  category: '行政',
  description: '出差行前申请：总费用试算、差旅费预支，预计超 2 万元转财务审批。',
  fields: [
    { id: 'destination', type: 'input', label: '目的地', required: true },
    { id: 'reason', type: 'textarea', label: '出差事由', required: true },
    {
      id: 'startDate',
      type: 'input',
      label: '出发日期',
      required: true,
      placeholder: 'YYYY-MM-DD',
      validations: [
        { type: 'pattern', value: '^\\d{4}-\\d{2}-\\d{2}$', message: '日期格式应为 YYYY-MM-DD' },
      ],
    },
    {
      id: 'days',
      type: 'number',
      label: '出差天数',
      required: true,
      validations: [
        { type: 'min', value: 1, message: '至少 1 天' },
        { type: 'max', value: 30, message: '超过 30 天请拆分申请' },
      ],
    },
    {
      id: 'dailyBudget',
      type: 'number',
      label: '日均预算（元/天，整数）',
      required: true,
      validations: [
        { type: 'min', value: 100, message: '日均预算不低于 100 元' },
        { type: 'max', value: 5000, message: '日均预算不超过 5000 元' },
      ],
    },
    { id: 'estimatedCost', type: 'number', label: '预计总费用（试算）', readonly: true },
    { id: 'needAdvance', type: 'checkbox', label: '需要预支差旅费' },
    {
      id: 'advanceAmount',
      type: 'number',
      label: '预支金额（元）',
      hidden: true,
      validations: [
        { type: 'min', value: 1, message: '预支金额必须大于 0' },
        { type: 'max', value: 50000, message: '预支金额不超过 5 万元' },
      ],
    },
  ],
  rules: [
    // 试算规则要写"孪生双份"：BFF 只从 when.field 提取 triggerFields，
    // 只写 days 一条的话，单改 dailyBudget 不会触发前端重算——这是 triggerFields 机制的教具。
    {
      id: 'rule-cost-by-days',
      when: { field: 'days', op: 'gt', value: 0 },
      then: [
        {
          type: 'compute',
          target: 'estimatedCost',
          expr: { op: 'mul', left: 'days', right: 'dailyBudget' },
        },
      ],
    },
    {
      id: 'rule-cost-by-budget',
      when: { field: 'dailyBudget', op: 'gt', value: 0 },
      then: [
        {
          type: 'compute',
          target: 'estimatedCost',
          expr: { op: 'mul', left: 'days', right: 'dailyBudget' },
        },
      ],
    },
    {
      id: 'rule-advance',
      when: { field: 'needAdvance', op: 'eq', value: true },
      then: [
        { type: 'show', target: 'advanceAmount' },
        { type: 'setRequired', target: 'advanceAmount', required: true },
      ],
      otherwise: [
        { type: 'hide', target: 'advanceAmount' },
        { type: 'setRequired', target: 'advanceAmount', required: false },
      ],
    },
  ],
};

const BUDGET_TEMPLATE: MockTemplate = {
  key: 'budget-adjustment',
  title: '预算调整',
  version: '1.0',
  category: '财务',
  description: '部门年度预算调整：增减额试算，全部转财务审批（仅财务角色可发起）。',
  // 模板级角色门槛：员工在目录里根本看不到这张表——目录裁剪课的道具
  roles: ['finance'],
  fields: [
    {
      id: 'department',
      type: 'select',
      label: '调整部门',
      required: true,
      options: [
        { label: '销售部', value: 'sales' },
        { label: '研发部', value: 'rnd' },
        { label: '财务部', value: 'finance' },
      ],
    },
    {
      id: 'budgetYear',
      type: 'select',
      label: '预算年度',
      required: true,
      options: [
        { label: '2026', value: '2026' },
        { label: '2027', value: '2027' },
      ],
    },
    {
      id: 'originalBudget',
      type: 'number',
      label: '原预算额（元）',
      required: true,
      validations: [{ type: 'min', value: 0, message: '原预算不能为负' }],
    },
    {
      id: 'adjustAmount',
      type: 'number',
      label: '调整金额（元，可为负）',
      required: true,
      validations: [
        { type: 'min', value: -10000000, message: '单次调减不超过 1000 万元' },
        { type: 'max', value: 10000000, message: '单次调增不超过 1000 万元' },
      ],
    },
    { id: 'adjustedBudget', type: 'number', label: '调整后预算（试算）', readonly: true },
    { id: 'reason', type: 'textarea', label: '调整原因', required: true },
    { id: 'urgent', type: 'checkbox', label: '是否加急' },
    { id: 'urgentReason', type: 'input', label: '加急原因', hidden: true },
  ],
  rules: [
    // 同样的孪生试算：originalBudget / adjustAmount 任一变更都要重算
    {
      id: 'rule-total-by-orig',
      when: { field: 'originalBudget', op: 'gte', value: 0 },
      then: [
        {
          type: 'compute',
          target: 'adjustedBudget',
          expr: { op: 'add', left: 'originalBudget', right: 'adjustAmount' },
        },
      ],
    },
    {
      id: 'rule-total-by-adjust',
      when: { field: 'adjustAmount', op: 'neq', value: null },
      then: [
        {
          type: 'compute',
          target: 'adjustedBudget',
          expr: { op: 'add', left: 'originalBudget', right: 'adjustAmount' },
        },
      ],
    },
    {
      id: 'rule-urgent',
      when: { field: 'urgent', op: 'eq', value: true },
      then: [
        { type: 'show', target: 'urgentReason' },
        { type: 'setRequired', target: 'urgentReason', required: true },
      ],
      otherwise: [
        { type: 'hide', target: 'urgentReason' },
        { type: 'setRequired', target: 'urgentReason', required: false },
      ],
    },
  ],
};

export const TEMPLATES: Record<string, MockTemplate> = {
  [LOAN_TEMPLATE.key]: LOAN_TEMPLATE,
  [EXPENSE_TEMPLATE.key]: EXPENSE_TEMPLATE,
  [TRIP_TEMPLATE.key]: TRIP_TEMPLATE,
  [BUDGET_TEMPLATE.key]: BUDGET_TEMPLATE,
};

/**
 * 每个模板的审批路由（demo 级）：命中即派给财务李四待审，否则自动通过。
 * 真实系统里这是审批流引擎的事；mock 用一张表示意"领域服务自己决定状态"。
 */
export const APPROVAL_ROUTES: Record<string, { field: string; gt: number } | { always: true }> = {
  'loan-application': { field: 'amount', gt: 5_000_000 },
  'expense-reimbursement': { field: 'amount', gt: 5_000 },
  'business-trip': { field: 'estimatedCost', gt: 20_000 },
  'budget-adjustment': { always: true },
};
