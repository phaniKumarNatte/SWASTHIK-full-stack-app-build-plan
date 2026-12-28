import request from 'supertest';
import { API, createHarness, grant, type Harness, PASSWORD } from './harness';

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());

const login = (identifier: string, password = PASSWORD) =>
  h.as().post('/auth/login').send({ identifier, password });

describe('sign-up and login', () => {
  it('registers with a mobile number and accepts it in any common format', async () => {
    const phone = h.newPhone();
    await h
      .as()
      .post('/auth/register')
      .send({ fullName: 'Phone User', identifier: phone, password: PASSWORD })
      .expect(201);
    await login(`+91 ${phone.slice(0, 5)} ${phone.slice(5)}`).expect(200);
    await h
      .as()
      .post('/auth/register')
      .send({ fullName: 'Again', identifier: `0${phone}`, password: PASSWORD })
      .expect(409);
  });

  it('stores only an Argon2id hash and gives the same answer for unknown users', async () => {
    const { email } = await h.register();
    const [rows] = await h.sequelize.query('SELECT password_hash FROM users WHERE email = ?', {
      replacements: [email],
    });
    expect((rows as { password_hash: string }[])[0]?.password_hash).toMatch(/^\$argon2id\$/);
    const wrong = await login(email, 'wrong password').expect(401);
    const unknown = await login(h.newEmail()).expect(401);
    const code = (res: request.Response) => (res.body as { error: { code: string } }).error.code;
    expect(code(wrong)).toBe(code(unknown));
  });

  it('sends every verification link when many people sign up at once', async () => {
    const people = await Promise.all(
      Array.from({ length: 12 }, () => h.register({ verified: false })),
    );
    await h.runJobs();
    for (const { email } of people) {
      expect(h.messages.filter((message) => message.to === email)).toHaveLength(1);
    }
  });

  it('reports each invalid field', async () => {
    const res = await h
      .as()
      .post('/auth/register')
      .send({ fullName: '', identifier: '12345', password: 'short' })
      .expect(400);
    const { details } = (res.body as { error: { details: { path: string }[] } }).error;
    expect(details.map((d) => d.path).sort()).toEqual(['fullName', 'identifier', 'password']);
  });

  it('blocks repeated guesses against one account', async () => {
    const { email } = await h.register();
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) statuses.push((await login(email, 'nope')).status);
    expect(statuses.slice(0, 10)).toEqual(Array(10).fill(401));
    expect(statuses[10]).toBe(429);
  });
});

describe('sessions', () => {
  const refresh = (refreshToken: string) => h.as().post('/auth/refresh').send({ refreshToken });

  it('rotates refresh tokens and revokes the session when an old one is reused', async () => {
    const user = await h.register();
    const first = await refresh(user.refreshToken).expect(200);
    const next = (first.body as { tokens: { accessToken: string; refreshToken: string } }).tokens;
    expect(next.refreshToken).not.toBe(user.refreshToken);
    await refresh(user.refreshToken).expect(401);
    await refresh(next.refreshToken).expect(401);
    await h.as(next.accessToken).get('/me').expect(401);
  });

  it('logout ends the session immediately, including its access token', async () => {
    const user = await h.register();
    await user.api.get('/me').expect(200);
    await user.api.post('/auth/logout').expect(204);
    await user.api.get('/me').expect(401);
    await refresh(user.refreshToken).expect(401);
  });

  it('gives browsers HttpOnly cookies and blocks forged cross-site writes', async () => {
    const { email } = await h.register();
    const agent = request.agent(h.app);
    const res = await agent
      .post(`${API}/auth/login`)
      .set('X-Client', 'web')
      .send({ identifier: email, password: PASSWORD })
      .expect(200);
    expect(res.body).toEqual({ tokens: null });
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) expect(cookie).toMatch(/HttpOnly.*SameSite=Strict/);

    await agent.get(`${API}/me`).expect(200);
    await agent.patch(`${API}/me`).send({ fullName: 'Forged' }).expect(403);
    await agent
      .patch(`${API}/me`)
      .set('X-Client', 'web')
      .send({ fullName: 'Real Name' })
      .expect(200);
    await agent.post(`${API}/auth/refresh`).set('X-Client', 'web').expect(200);
    await agent.post(`${API}/auth/logout`).set('X-Client', 'web').expect(204);
    await agent.get(`${API}/me`).expect(401);
  });
});

describe('password reset', () => {
  it('works once, ends every session and never reveals whether an account exists', async () => {
    const user = await h.register();
    await h.as().post('/auth/forgot-password').send({ identifier: h.newEmail() }).expect(204);
    await h.as().post('/auth/forgot-password').send({ identifier: user.email }).expect(204);
    const token = await h.linkToken(user.email);
    const reset = () =>
      h.as().post('/auth/reset-password').send({ token, password: 'a brand new one' });
    await reset().expect(204);
    await reset().expect(400);
    await user.api.get('/me').expect(401);
    await login(user.email).expect(401);
    await login(user.email, 'a brand new one').expect(200);
  });
});

describe('Google sign-in', () => {
  const google = (subject: string, email: string) =>
    h
      .as()
      .post('/auth/google')
      .send({ idToken: `google:${subject}:${email}`.padEnd(24, 'x') });

  it('locks out someone who registered the address without owning it', async () => {
    const attacker = await h.register({ verified: false });
    const owner = await google(`s-${attacker.email}`, attacker.email).expect(200);
    await attacker.api.get('/me').expect(401);
    await login(attacker.email).expect(401);
    const token = (owner.body as { tokens: { accessToken: string } }).tokens.accessToken;
    const me = await h.as(token).get('/me').expect(200);
    expect(me.body).toMatchObject({ emailVerified: true, hasPassword: false });
  });

  it('keeps the password of an account that had verified its address', async () => {
    const user = await h.register();
    await google(`s-${user.email}`, user.email).expect(200);
    await login(user.email).expect(200);
  });
});

describe('account deletion', () => {
  it('requires the password and then removes the person entirely', async () => {
    const user = await h.register();
    await user.api.post('/me/delete').send({ password: 'wrong' }).expect(403);
    await user.api.post('/me/delete').send({ password: PASSWORD }).expect(204);
    await login(user.email).expect(401);
    const [rows] = await h.sequelize.query('SELECT id FROM users WHERE email = ?', {
      replacements: [user.email],
    });
    expect(rows).toHaveLength(0);
  });

  it('asks Google-only users to sign in with the same Google account', async () => {
    const email = h.newEmail();
    const idToken = `google:del-${email}:${email}`;
    const res = await h.as().post('/auth/google').send({ idToken }).expect(200);
    const api = h.as((res.body as { tokens: { accessToken: string } }).tokens.accessToken);
    await api.post('/me/delete').send({}).expect(403);
    await api
      .post('/me/delete')
      .send({ googleIdToken: `google:other:${email}` })
      .expect(403);
    await api.post('/me/delete').send({ googleIdToken: idToken }).expect(204);
  });
});

describe('roles', () => {
  it('denies guests with 401 and customers with 403 on every protected route', async () => {
    const customer = await h.register();
    for (const path of [
      '/admin/stats',
      '/admin/users',
      '/admin/businesses',
      '/admin/offers',
      '/admin/categories',
      '/admin/banners',
      '/admin/healthcare-events',
      '/admin/redemptions',
      '/admin/audit-logs',
    ]) {
      await h.as().get(path).expect(401);
      await customer.api.get(path).expect(403);
    }
  });

  it('lets only a super admin manage administrators', async () => {
    const [admin, boss, target] = [await h.register(), await h.register(), await h.register()];
    await grant(h, admin.email, 'admin');
    await grant(h, boss.email, 'super_admin');
    const me = await target.api.get('/me');
    const path = `/admin/users/${(me.body as { id: string }).id}/admin-role`;
    await admin.api.put(path).send({ role: 'admin' }).expect(403);
    await boss.api.put(path).send({ role: 'admin' }).expect(200);
    await target.api.get('/admin/stats').expect(200);
  });

  it('suspending a user signs them out at once', async () => {
    const [admin, user] = [await h.register(), await h.register()];
    await grant(h, admin.email, 'admin');
    const { id } = (await user.api.get('/me')).body as { id: string };
    await admin.api.post(`/admin/users/${id}/status`).send({ status: 'suspended' }).expect(200);
    await user.api.get('/me').expect(401);
    await login(user.email).expect(403);
  });
});
