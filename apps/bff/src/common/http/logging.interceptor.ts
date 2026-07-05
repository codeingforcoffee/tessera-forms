import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { TenantContextService } from '../context/tenant-context.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly tenantContext: TenantContextService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startedAt = Date.now();
    const request = context.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      tap({
        next: () => this.log(context, request, startedAt),
        error: () => this.log(context, request, startedAt),
      }),
    );
  }

  private log(context: ExecutionContext, request: Request, startedAt: number): void {
    const response = context.switchToHttp().getResponse<Response>();
    const requestId = this.tenantContext.requestId ?? '-';
    const tenantId = this.tenantContext.principal?.tenantId ?? '-';
    this.logger.log(
      `${request.method} ${request.originalUrl} ${response.statusCode} ${Date.now() - startedAt}ms rid=${requestId} tid=${tenantId}`,
    );
  }
}
