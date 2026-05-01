import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  createVeyonClient,
  FeatureUid,
  VeyonApiError,
  VeyonErrorCode,
} from '../index.js';

const API_BASE = 'http://127.0.0.1:7734/api/v1';

const server = setupServer(
  http.get(`${API_BASE}/authentication/:host`, ({ params }) => {
    const host = params.host as string;
    return HttpResponse.json({
      methods: [
        '0c69b301-81b4-42d6-8fae-128cdd113314',
        { uid: '63611f7c-b457-42c7-832e-67d0f9281085', name: 'AuthLogon' },
      ],
      hostEcho: host,
    });
  }),
  http.post(`${API_BASE}/authentication/:host`, async () => {
    return HttpResponse.json({
      'connection-uid': '11111111-1111-1111-1111-111111111111',
      validUntil: 1_700_000_000_000,
    });
  }),
  http.delete(`${API_BASE}/authentication`, ({ request }) => {
    expect(request.headers.get('Connection-Uid')).toBeTruthy();
    return HttpResponse.json({});
  }),
  http.get(`${API_BASE}/feature`, ({ request }) => {
    expect(request.headers.get('Connection-Uid')).toBe('11111111-1111-1111-1111-111111111111');
    return HttpResponse.json([
      { uuid: FeatureUid.ScreenLock, name: 'ScreenLock' },
      { uid: FeatureUid.TextMessage },
    ]);
  }),
  http.put(`${API_BASE}/feature/:featureUid`, async ({ request, params }) => {
    expect(request.headers.get('Connection-Uid')).toBeTruthy();
    const body = (await request.json()) as { active?: boolean };
    expect(typeof body.active).toBe('boolean');
    expect(params.featureUid).toBe(FeatureUid.ScreenLock);
    return HttpResponse.json({});
  }),
  http.get(`${API_BASE}/feature/:featureUid`, ({ request, params }) => {
    expect(request.headers.get('Connection-Uid')).toBeTruthy();
    if (params.featureUid === FeatureUid.ScreenLock) {
      return HttpResponse.json({ active: true });
    }
    return HttpResponse.json({ active: false });
  }),
  http.get(`${API_BASE}/framebuffer`, ({ request }) => {
    expect(request.headers.get('Connection-Uid')).toBeTruthy();
    const buf = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).buffer;
    return HttpResponse.arrayBuffer(buf, { headers: { 'Content-Type': 'image/png' } });
  }),
  http.get(`${API_BASE}/user`, ({ request }) => {
    expect(request.headers.get('Connection-Uid')).toBeTruthy();
    return HttpResponse.json({ login: 'teacher', fullName: 'Teacher User' });
  }),
  http.get(`${API_BASE}/session`, ({ request }) => {
    expect(request.headers.get('Connection-Uid')).toBeTruthy();
    return HttpResponse.json({
      sessionId: 1,
      sessionUptime: 120,
      sessionClientAddress: '10.0.0.1',
      sessionClientName: 'client-1',
      sessionHostName: 'lab-pc',
    });
  }),
);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function makeClient() {
  return createVeyonClient({ baseURL: API_BASE });
}

describe('VeyonClient + MSW', () => {
  it('GET /authentication/:host returns normalized auth methods', async () => {
    const client = makeClient();
    const res = await client.authentication.getAuthMethods('lab-host');
    expect(res.methods).toHaveLength(2);
    expect(res.methods[0]?.uid).toBe('0c69b301-81b4-42d6-8fae-128cdd113314');
    expect(res.methods[1]?.uid).toBe('63611f7c-b457-42c7-832e-67d0f9281085');
    expect(res.methods[1]?.name).toBe('AuthLogon');
  });

  it('POST /authentication/:host normalizes connection-uid', async () => {
    const client = makeClient();
    const res = await client.authentication.authenticate('localhost', {
      method: '63611f7c-b457-42c7-832e-67d0f9281085',
      credentials: { username: 'u', password: 'p' },
    });
    expect(res.connectionUid).toBe('11111111-1111-1111-1111-111111111111');
    expect(res.validUntil).toBe(1_700_000_000_000);
  });

  it('POST /authentication/:host accepts camelCase connectionUid in JSON', async () => {
    server.use(
      http.post(`${API_BASE}/authentication/:host`, () =>
        HttpResponse.json({
          connectionUid: '22222222-2222-2222-2222-222222222222',
          validUntil: 1_800_000_000_000,
        }),
      ),
    );
    const client = makeClient();
    const res = await client.authentication.authenticate('localhost', {
      method: '63611f7c-b457-42c7-832e-67d0f9281085',
      credentials: { username: 'u', password: 'p' },
    });
    expect(res.connectionUid).toBe('22222222-2222-2222-2222-222222222222');
    expect(res.validUntil).toBe(1_800_000_000_000);
  });

  it('GET /authentication/:host encodes host in the path', async () => {
    server.use(
      http.get(`${API_BASE}/authentication/:host`, ({ request }) => {
        const pathname = new URL(request.url).pathname;
        expect(pathname).toBe('/api/v1/authentication/host%20with%20spaces');
        return HttpResponse.json({ methods: [] });
      }),
    );
    const client = makeClient();
    const res = await client.authentication.getAuthMethods('host with spaces');
    expect(res.methods).toHaveLength(0);
  });

  it('GET /authentication/:host maps uuid to uid on method objects', async () => {
    server.use(
      http.get(`${API_BASE}/authentication/:host`, () =>
        HttpResponse.json({
          methods: [{ uuid: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', name: 'ViaUuid' }],
        }),
      ),
    );
    const client = makeClient();
    const res = await client.authentication.getAuthMethods('any');
    expect(res.methods).toHaveLength(1);
    expect(res.methods[0]?.uid).toBe('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee');
    expect(res.methods[0]?.name).toBe('ViaUuid');
  });

  it('DELETE /authentication sends Connection-Uid', async () => {
    const client = makeClient();
    await client.authentication.closeConnection('11111111-1111-1111-1111-111111111111');
  });

  it('runs connection-scoped endpoints with Connection-Uid', async () => {
    const client = makeClient();
    const conn = client.withConnection('11111111-1111-1111-1111-111111111111');

    const features = await conn.listFeatures();
    expect(features.some((f) => f.uuid === FeatureUid.ScreenLock)).toBe(true);
    expect(features.find((f) => f.uuid === FeatureUid.TextMessage)?.name).toBeUndefined();

    await conn.setFeatureState(FeatureUid.ScreenLock, { active: true });
    const state = await conn.getFeatureState(FeatureUid.ScreenLock);
    expect(state.active).toBe(true);

    const fb = await conn.getFramebuffer({ format: 'png', compression: 5 });
    expect(fb.byteLength).toBeGreaterThan(0);

    const u = await conn.getUser();
    expect(u.login).toBe('teacher');

    const s = await conn.getSession();
    expect(s.sessionHostName).toBe('lab-pc');
  });

  it('GET /feature returns an empty list when server sends []', async () => {
    server.use(
      http.get(`${API_BASE}/feature`, ({ request }) => {
        expect(request.headers.get('Connection-Uid')).toBe('11111111-1111-1111-1111-111111111111');
        return HttpResponse.json([]);
      }),
    );
    const client = makeClient();
    const conn = client.withConnection('11111111-1111-1111-1111-111111111111');
    await expect(conn.listFeatures()).resolves.toEqual([]);
  });

  it('GET /framebuffer sends query params for format, size, compression, quality', async () => {
    server.use(
      http.get(`${API_BASE}/framebuffer`, ({ request }) => {
        expect(request.headers.get('Connection-Uid')).toBeTruthy();
        const url = new URL(request.url);
        expect(url.searchParams.get('format')).toBe('jpeg');
        expect(url.searchParams.get('compression')).toBe('3');
        expect(url.searchParams.get('quality')).toBe('72');
        expect(url.searchParams.get('width')).toBe('640');
        expect(url.searchParams.get('height')).toBe('480');
        const buf = new Uint8Array([0xff, 0xd8, 0xff]).buffer;
        return HttpResponse.arrayBuffer(buf, { headers: { 'Content-Type': 'image/jpeg' } });
      }),
    );
    const client = makeClient();
    const conn = client.withConnection('11111111-1111-1111-1111-111111111111');
    const fb = await conn.getFramebuffer({
      format: 'jpeg',
      compression: 3,
      quality: 72,
      width: 640,
      height: 480,
    });
    expect(fb.byteLength).toBe(3);
  });

  it('throws VeyonApiError for JSON error envelope (code 6)', async () => {
    server.use(
      http.post(`${API_BASE}/authentication/:host`, () =>
        HttpResponse.json(
          { error: { code: VeyonErrorCode.AuthenticationFailed, message: 'Authentication failed' } },
          { status: 401 },
        ),
      ),
    );
    const client = makeClient();
    try {
      await client.authentication.authenticate('localhost', {
        method: '63611f7c-b457-42c7-832e-67d0f9281085',
        credentials: { username: 'x', password: 'y' },
      });
      expect.fail('expected rejection');
    } catch (e) {
      expect(e).toBeInstanceOf(VeyonApiError);
      const err = e as VeyonApiError;
      expect(err.code).toBe(6);
      expect(err.httpStatus).toBe(401);
      expect(err.veyonErrorCode).toBe(VeyonErrorCode.AuthenticationFailed);
    }
  });

  it('throws VeyonApiError for framebuffer JSON error with arraybuffer responseType', async () => {
    server.use(
      http.get(`${API_BASE}/framebuffer`, () =>
        HttpResponse.json(
          { error: { code: VeyonErrorCode.FramebufferNotAvailable, message: 'no fb' } },
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    const client = makeClient();
    const conn = client.withConnection('11111111-1111-1111-1111-111111111111');
    await expect(conn.getFramebuffer()).rejects.toMatchObject({
      code: VeyonErrorCode.FramebufferNotAvailable,
      httpStatus: 503,
    });
  });

  it('maps Veyon error codes 7 and 8 from JSON envelope', async () => {
    server.use(
      http.get(`${API_BASE}/user`, () =>
        HttpResponse.json(
          { error: { code: VeyonErrorCode.ConnectionLimitReached, message: 'limit' } },
          { status: 429 },
        ),
      ),
    );
    const client = makeClient();
    const conn = client.withConnection('11111111-1111-1111-1111-111111111111');
    await expect(conn.getUser()).rejects.toMatchObject({
      code: VeyonErrorCode.ConnectionLimitReached,
      httpStatus: 429,
    });

    server.use(
      http.get(`${API_BASE}/session`, () =>
        HttpResponse.json(
          { error: { code: VeyonErrorCode.ConnectionTimedOut, message: 'timeout' } },
          { status: 408 },
        ),
      ),
    );
    await expect(conn.getSession()).rejects.toMatchObject({
      code: VeyonErrorCode.ConnectionTimedOut,
      httpStatus: 408,
    });
  });
});
