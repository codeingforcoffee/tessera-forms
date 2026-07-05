import { IsObject } from 'class-validator';

/** calculate 与 submit 共用：只约束"是个对象"，字段级校验由模板驱动 */
export class FormDataDto {
  @IsObject()
  formData: Record<string, unknown>;
}
