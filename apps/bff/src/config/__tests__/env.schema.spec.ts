import { validateEnv } from '../env.schema';

const MINIMAL_ENV = {
  FORM_SVC_URL: 'http://localhost:3001',
  USER_SVC_URL: 'http://localhost:3002',
  JWT_SECRET: 'a-secret-of-sufficient-length',
};

describe('validateEnv (bff)', () => {
  it('accepts a minimal config and fills defaults', () => {
    const env = validateEnv({ ...MINIMAL_ENV });
    expect(env.PORT).toBe(3000);
    expect(env.UPSTREAM_TIMEOUT_MS).toBe(3000);
  });

  it('rejects a missing FORM_SVC_URL', () => {
    const { FORM_SVC_URL: _omitted, ...rest } = MINIMAL_ENV;
    expect(() => validateEnv(rest)).toThrow(/FORM_SVC_URL/);
  });

  it('rejects a missing USER_SVC_URL', () => {
    const { USER_SVC_URL: _omitted, ...rest } = MINIMAL_ENV;
    expect(() => validateEnv(rest)).toThrow(/USER_SVC_URL/);
  });

  it('rejects a non-URL FORM_SVC_URL', () => {
    expect(() => validateEnv({ ...MINIMAL_ENV, FORM_SVC_URL: 'not-a-url' })).toThrow(
      /FORM_SVC_URL/,
    );
  });

  it('rejects a short JWT_SECRET', () => {
    expect(() => validateEnv({ ...MINIMAL_ENV, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });
});
