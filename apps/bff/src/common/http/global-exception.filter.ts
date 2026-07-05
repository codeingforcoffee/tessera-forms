import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { TenantContextService } from '../context/tenant-context.service';

interface ErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

const CODE_BY_STATUS: Record<number, string> = {
  400: 'TESSERA_BAD_REQUEST',
  401: 'TESSERA_UNAUTHORIZED',
  403: 'TESSERA_FORBIDDEN',
  404: 'TESSERA_NOT_FOUND',
  409: 'TESSERA_CONFLICT',
  422: 'TESSERA_UNPROCESSABLE',
  429: 'TESSERA_TOO_MANY_REQUESTS',
  502: 'TESSERA_UPSTREAM_UNAVAILABLE',
  504: 'TESSERA_UPSTREAM_TIMEOUT',
};

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly tenantContext: TenantContextService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code: string | undefined;
    let details: unknown;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const record = body as Record<string, unknown>;
        if (Array.isArray(record.message)) {
          message = 'Request validation failed';
          details = record.message;
        } else if (typeof record.message === 'string') {
          message = record.message;
        } else {
          message = exception.message;
        }
        if (typeof record.code === 'string') {
          code = record.code;
        }
        if (record.details !== undefined) {
          details = record.details;
        }
      }
    } else {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
      );
    }

    const requestId = this.tenantContext.requestId;
    const errorBody: ErrorBody = {
      statusCode: status,
      code: code ?? CODE_BY_STATUS[status] ?? 'TESSERA_INTERNAL',
      message,
      ...(details !== undefined ? { details } : {}),
      ...(requestId ? { requestId } : {}),
    };
    response.status(status).json(errorBody);
  }
}
