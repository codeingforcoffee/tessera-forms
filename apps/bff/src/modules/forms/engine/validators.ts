import { FormTemplate } from '../template.types';
import { runLinkageRules } from './linkage-engine';

export interface FieldError {
  fieldId: string;
  message: string;
}

/**
 * 提交前的服务端校验编排：
 * 先跑一遍联动，得到每个字段"最终"的可见性和必填状态（含动态必填，
 * 如金额>500万后担保人变必填），再对最终可见的字段逐条校验。
 *
 * 定位：BFF 拦第一道（即时反馈 + 挡明显脏数据）；
 * 数据正确性的最终 owner 永远是领域服务——它不能假设调用方都经过了 BFF。
 */
export function validateSubmission(
  template: FormTemplate,
  formData: Record<string, unknown>,
): FieldError[] {
  const patches = runLinkageRules(template, formData);

  const hiddenById = new Map(template.fields.map((f) => [f.id, f.hidden ?? false]));
  const requiredById = new Map(template.fields.map((f) => [f.id, f.required ?? false]));
  for (const patch of patches) {
    if (patch.action === 'show') hiddenById.set(patch.field, false);
    if (patch.action === 'hide') hiddenById.set(patch.field, true);
    if (patch.action === 'setRequired') requiredById.set(patch.field, patch.required ?? true);
  }

  const errors: FieldError[] = [];
  for (const field of template.fields) {
    if (hiddenById.get(field.id)) {
      continue; // 隐藏字段不参与校验（其值也不应被信任）
    }
    const value = formData[field.id];
    const isEmpty = value === undefined || value === null || value === '';

    if (requiredById.get(field.id) && isEmpty) {
      errors.push({ fieldId: field.id, message: `${field.label}为必填项` });
      continue;
    }
    if (isEmpty) {
      continue;
    }

    for (const validation of field.validations ?? []) {
      switch (validation.type) {
        case 'min':
          if (Number(value) < Number(validation.value)) {
            errors.push({ fieldId: field.id, message: validation.message });
          }
          break;
        case 'max':
          if (Number(value) > Number(validation.value)) {
            errors.push({ fieldId: field.id, message: validation.message });
          }
          break;
        case 'pattern':
          if (!new RegExp(String(validation.value)).test(String(value))) {
            errors.push({ fieldId: field.id, message: validation.message });
          }
          break;
        case 'mustBeTrue':
          if (value !== true) {
            errors.push({ fieldId: field.id, message: validation.message });
          }
          break;
      }
    }
  }
  return errors;
}
