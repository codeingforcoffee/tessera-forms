import { HttpException, HttpStatus, Logger } from '@nestjs/common';
import { TenantContextService } from '../common/context/tenant-context.service';

export interface UpstreamClientOptions {
  /** 出现在日志与错误信息里的服务名，如 form-svc */
  serviceName: string;
  baseUrl: string;
  defaultTimeoutMs: number;
}

export interface UpstreamRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** 每次调用可覆盖默认超时；聚合场景通常给更短的预算 */
  timeoutMs?: number;
  /** 是否把当前请求的 access token 原样转发给上游（默认转发） */
  forwardAuth?: boolean;
}

/**
 * 上游 HTTP client 基类 —— BFF 与所有上游之间的唯一通道。
 * 每个上游一个薄子类（form-svc.client.ts / user-svc.client.ts），
 * 这是 BFF 的标准编队：类型化、可注入、可单独 mock。
 *
 * 这个文件浓缩了 BFF 调上游的三条纪律：
 * 1. 永远带超时（AbortSignal.timeout），慢上游不能拖死 BFF 的事件循环和连接池；
 * 2. 错误分层映射：网络不可达 → 502，超时 → 504，上游业务错误(4xx/5xx) → 原样透传
 *    （上游已经是统一错误格式，BFF 不重新包装、不吞信息）；
 * 3. 链路贯通：转发 x-request-id 和 Authorization，让一次前端请求
 *    在所有服务的日志里能用同一个 requestId 串起来。
 */
export abstract class UpstreamHttpClient {
  private readonly logger: Logger;

  protected constructor(
    private readonly options: UpstreamClientOptions,
    private readonly tenantContext: TenantContextService,
  ) {
    this.logger = new Logger(`Upstream:${options.serviceName}`);
  }

  async request<T>(path: string, requestOptions: UpstreamRequestOptions = {}): Promise<T> {
    const {
      method = 'GET',
      body,
      timeoutMs = this.options.defaultTimeoutMs,
      forwardAuth = true,
    } = requestOptions;
    const { serviceName } = this.options;
    const url = new URL(path, this.options.baseUrl);

    const headers: Record<string, string> = { accept: 'application/json' };
    if (body !== undefined) {
      headers['content-type'] = 'application/json';
    }
    const requestId = this.tenantContext.requestId;
    if (requestId) {
      headers['x-request-id'] = requestId;
    }
    const token = forwardAuth ? this.tenantContext.accessToken : undefined;
    if (token) {
      headers.authorization = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      // AbortSignal.timeout 抛的是 DOMException（不是 Error 的子类），只能按 name 判断
      const errorName = (error as { name?: string } | null)?.name;
      if (errorName === 'TimeoutError' || errorName === 'AbortError') {
        this.logger.warn(`upstream timeout after ${timeoutMs}ms: ${method} ${url.pathname}`);
        throw new HttpException(
          {
            code: 'TESSERA_UPSTREAM_TIMEOUT',
            message: `${serviceName} timed out after ${timeoutMs}ms`,
          },
          HttpStatus.GATEWAY_TIMEOUT,
        );
      }
      this.logger.error(`upstream unreachable: ${method} ${url.pathname} — ${String(error)}`);
      throw new HttpException(
        { code: 'TESSERA_UPSTREAM_UNAVAILABLE', message: `${serviceName} is unreachable` },
        HttpStatus.BAD_GATEWAY,
      );
    }

    const payload =
      response.status === HttpStatus.NO_CONTENT
        ? undefined
        : await response.json().catch(() => undefined);

    if (!response.ok) {
      throw new HttpException(
        (payload as object | undefined) ?? { message: 'Upstream error' },
        response.status,
      );
    }
    return payload as T;
  }
}
