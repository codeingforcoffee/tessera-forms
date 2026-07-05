import { Injectable } from '@nestjs/common';
import { FormCatalogItem, FormTemplate, TrimmedSchema } from './template.types';

@Injectable()
export class SchemaTrimService {
  /**
   * 模板级可见性判定（裁剪的第三刀）。
   * 注意：目录里"看不到"只是 UX——schema/calculate/submit 每个端点
   * 都要独立执行同一判定，否则目录裁剪只是装饰（URL 猜个 key 就绕过了）。
   */
  canAccess(template: FormTemplate, roles: string[]): boolean {
    return !template.roles || template.roles.some((role) => roles.includes(role));
  }

  /**
   * 目录级 per-frontend 裁剪：先按模板级 roles 过滤"有哪些表"，
   * 再映射成卡片最小形状。fieldCount 用字段裁剪后的数量——
   * 同一份目录，不同角色连字段数都不同，目录本身也是 per-frontend 的。
   */
  toCatalog(templates: FormTemplate[], roles: string[]): FormCatalogItem[] {
    return templates
      .filter((template) => this.canAccess(template, roles))
      .map((template) => ({
        key: template.key,
        title: template.title,
        category: template.category,
        description: template.description,
        version: template.version,
        fieldCount: template.fields.filter(
          (field) => !field.roles || field.roles.some((role) => roles.includes(role)),
        ).length,
      }));
  }

  /**
   * per-frontend 裁剪的两刀（BFF 的招牌动作）：
   *
   * 1. 角色裁剪：roles 不匹配的字段直接不下发。前端"看不到"不是 v-if 藏起来，
   *    而是数据里根本没有——权限裁剪必须发生在服务端才有意义。
   * 2. 规则剥离：联动规则体留在服务端，只下发 triggerFields 告诉前端
   *    "哪些字段变更需要调 POST /calculate"。前端拿到的是渲染所需的最小形状，
   *    规则变更不需要发前端版本。
   */
  trim(template: FormTemplate, roles: string[]): TrimmedSchema {
    const fields = template.fields
      .filter((field) => !field.roles || field.roles.some((role) => roles.includes(role)))
      .map(({ roles: _roles, ...rest }) => rest);

    const triggerFields = [...new Set(template.rules.map((rule) => rule.when.field))];

    return {
      key: template.key,
      title: template.title,
      version: template.version,
      fields,
      triggerFields,
    };
  }
}
