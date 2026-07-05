import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  Post,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TenantContextService } from '../../common/context/tenant-context.service';
import { FormSvcClient } from '../../upstream/form-svc.client';
import { FormDataDto } from './dto/form-data.dto';
import { runLinkageRules } from './engine/linkage-engine';
import { validateSubmission } from './engine/validators';
import { SchemaTrimService } from './schema-trim.service';
import { FormCatalogItem, FormTemplate, TrimmedSchema } from './template.types';

@ApiTags('forms')
@ApiBearerAuth()
@Controller('forms')
export class FormsController {
  constructor(
    private readonly formSvc: FormSvcClient,
    private readonly schemaTrim: SchemaTrimService,
    private readonly tenantContext: TenantContextService,
  ) {}

  /** 课程零：目录级裁剪——员工和财务拿到的不只是不同的表单形状，连"有哪些表"都不同 */
  @Get()
  @ApiOperation({ summary: 'Role-trimmed form catalog (card summaries only)' })
  async catalog(): Promise<{ items: FormCatalogItem[] }> {
    const templates = await this.formSvc.request<FormTemplate[]>('/templates');
    return {
      items: this.schemaTrim.toCatalog(templates, this.tenantContext.requiredPrincipal.roles),
    };
  }

  /** 课程一：per-frontend 裁剪——同一份模板，不同角色拿到不同形状 */
  @Get(':key/schema')
  @ApiOperation({ summary: 'Role-trimmed form schema (fields + triggerFields only)' })
  async schema(@Param('key') key: string): Promise<TrimmedSchema> {
    const template = await this.fetchTemplate(key);
    return this.schemaTrim.trim(template, this.tenantContext.requiredPrincipal.roles);
  }

  /** 课程二：无状态计算放 BFF——联动规则在服务端执行，前端只应用 patch */
  @Post(':key/calculate')
  @ApiOperation({ summary: 'Run linkage rules, return field patches' })
  async calculate(@Param('key') key: string, @Body() dto: FormDataDto) {
    const template = await this.fetchTemplate(key);
    return { patches: runLinkageRules(template, dto.formData) };
  }

  /** 课程三：校验编排——BFF 拦第一道，通过才转发给领域服务 */
  @Post(':key/submit')
  @ApiOperation({ summary: 'Validate then forward submission to form-svc' })
  async submit(@Param('key') key: string, @Body() dto: FormDataDto) {
    const template = await this.fetchTemplate(key);
    const errors = validateSubmission(template, dto.formData);
    if (errors.length > 0) {
      throw new UnprocessableEntityException({
        code: 'TESSERA_UNPROCESSABLE',
        message: 'Form validation failed',
        details: errors,
      });
    }
    return this.formSvc.request('/instances', {
      method: 'POST',
      body: {
        templateKey: key,
        // submitterId 来自验签后的上下文，绝不信任请求体里的身份声明
        submitterId: this.tenantContext.requiredPrincipal.userId,
        formData: dto.formData,
      },
    });
  }

  private async fetchTemplate(key: string): Promise<FormTemplate> {
    // 每次实时取模板（demo 级）。生产版在这里加 cache-aside：
    // 内存/Redis 按 key+version 缓存，模板发布时失效。
    const template = await this.formSvc.request<FormTemplate>(
      `/templates/${encodeURIComponent(key)}`,
    );
    // 模板级角色在每个入口都要重查：目录里"看不到"拦不住 URL 直接猜 key
    if (!this.schemaTrim.canAccess(template, this.tenantContext.requiredPrincipal.roles)) {
      throw new ForbiddenException('无权访问该表单');
    }
    return template;
  }
}
