/** 实例状态 → 中文标签（我的申请 / 待我审批共用） */
export const STATUS_LABELS: Record<string, string> = {
  pending_approval: '待审批',
  auto_approved: '自动通过',
  approved: '已通过',
  rejected: '已驳回',
};

/** 状态 → 章戳配色（见 base.css 的 .stamp-*） */
export const STATUS_STAMP: Record<string, string> = {
  pending_approval: 'stamp-amber',
  auto_approved: 'stamp-green',
  approved: 'stamp-green',
  rejected: 'stamp-red',
};
