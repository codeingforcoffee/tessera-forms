import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { HttpException } from '@nestjs/common';
import { TenantContextService } from '../../common/context/tenant-context.service';
import { AppConfigService } from '../../config/app-config.service';
import { FormSvcClient } from '../form-svc.client';

function makeClient(baseUrl: string, timeoutMs = 1000): FormSvcClient {
  const config = { formSvcUrl: baseUrl, upstreamTimeoutMs: timeoutMs } as AppConfigService;
  const tenantContext = {
    requestId: 'rid-test',
    accessToken: 'token-test',
  } as TenantContextService;
  return new FormSvcClient(config, tenantContext);
}

async function catchHttpException(promise: Promise<unknown>): Promise<HttpException> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(HttpException);
    return error as HttpException;
  }
  throw new Error('expected the promise to reject');
}

describe('UpstreamHttpClient (via FormSvcClient)', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    server = createServer((req, res) => {
      if (req.url === '/echo') {
        res.setHeader('content-type', 'application/json');
        res.end(
          JSON.stringify({
            authorization: req.headers.authorization ?? null,
            requestId: req.headers['x-request-id'] ?? null,
          }),
        );
      } else if (req.url === '/error') {
        res.statusCode = 404;
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify({ statusCode: 404, code: 'TESSERA_NOT_FOUND', message: 'nope' }));
      } else if (req.url === '/slow') {
        setTimeout(() => res.end('{}'), 400);
      } else {
        res.end('{}');
      }
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('forwards the access token and request id to the upstream', async () => {
    const client = makeClient(baseUrl);
    const result = await client.request<{ authorization: string; requestId: string }>('/echo');
    expect(result.authorization).toBe('Bearer token-test');
    expect(result.requestId).toBe('rid-test');
  });

  it('does not forward auth when forwardAuth is false', async () => {
    const client = makeClient(baseUrl);
    const result = await client.request<{ authorization: string | null }>('/echo', {
      forwardAuth: false,
    });
    expect(result.authorization).toBeNull();
  });

  it('propagates upstream errors with status and body intact', async () => {
    const client = makeClient(baseUrl);
    const exception = await catchHttpException(client.request('/error'));
    expect(exception.getStatus()).toBe(404);
    expect((exception.getResponse() as Record<string, unknown>).code).toBe('TESSERA_NOT_FOUND');
  });

  it('maps a slow upstream to 504 with the service name in the message', async () => {
    const client = makeClient(baseUrl);
    const exception = await catchHttpException(client.request('/slow', { timeoutMs: 100 }));
    expect(exception.getStatus()).toBe(504);
    const body = exception.getResponse() as Record<string, unknown>;
    expect(body.code).toBe('TESSERA_UPSTREAM_TIMEOUT');
    expect(body.message).toContain('form-svc');
  });

  it('maps an unreachable upstream to 502 bad gateway', async () => {
    const client = makeClient('http://127.0.0.1:1');
    const exception = await catchHttpException(client.request('/echo'));
    expect(exception.getStatus()).toBe(502);
    expect((exception.getResponse() as Record<string, unknown>).code).toBe(
      'TESSERA_UPSTREAM_UNAVAILABLE',
    );
  });
});
