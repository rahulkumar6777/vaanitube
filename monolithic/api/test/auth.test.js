import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { validationResult } from 'express-validator';
import { loginValidator } from '../src/modules/identity/validators/login.validator.js';
import { verifyRegisterViewerValidator } from '../src/modules/identity/validators/register.validator.js';

for (const key of [
    'PORT', 'MONGODB_URI', 'REDIS_URL', 'MINIO_ENDPOINT', 'MINIO_ACCESS_KEY',
    'MINIO_SECRET_KEY', 'MINIO_BUCKET_NAME', 'DEVLOAD_API_KEY', 'DEVLOAD_PROJECT_ID',
    'DEVLOAD_API_URL', 'DEVLOAD_2_API_KEY', 'EMAIL_HOST', 'EMAIL_PORT', 'EMAIL_USER',
    'EMAIL_PASS', 'IPINFO_TOKEN', 'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'
]) {
    process.env[key] = 'test';
}

Object.assign(process.env, {
    NODE_ENV: 'test',
    ACCESS_TOKEN_SECRET: randomBytes(32).toString('hex'),
    REFRESH_TOKEN_SECRET: randomBytes(32).toString('hex'),
    ACCESS_TOKEN_EXPIRY: '2h',
    REFRESH_TOKEN_EXPIRY: '7d',
    FRONTEND_URI: 'http://localhost:5173',
    REDIS_HOST: '127.0.0.1',
    REDIS_PORT: process.env.TEST_REDIS_PORT || '6379'
});

const { issueTokens, verifyToken } = await import('../src/utils/security/generateToken.js');

test('access and refresh tokens have separate purposes and bounded lifetimes', () => {
    const exp = Math.floor(Date.now() / 1000) + 86400;
    const tokens = issueTokens(new mongoose.Types.ObjectId(), 'viewer', 'session', exp);
    const access = verifyToken(tokens.AccessToken, 'access');
    assert.equal(access.exp - access.iat, 900);
    assert.equal(verifyToken(tokens.RefreshToken, 'refresh').exp, exp);
    assert.throws(() => verifyToken(tokens.RefreshToken, 'access'), { status: 401 });
    assert.throws(() => verifyToken(tokens.AccessToken, 'refresh'), { status: 401 });
});

test('validators enforce scalar input and six digit verification codes', async () => {
    for (const [rules, body, valid] of [
        [loginValidator, { email: ['test@example.com'], password: 'sample' }, false],
        [loginValidator, { email: 'test@example.com', password: 'sample' }, true],
        [verifyRegisterViewerValidator, { email: 'test@example.com', otp: 'abcdef' }, false],
        [verifyRegisterViewerValidator, { email: 'test@example.com', otp: 123456 }, true]
    ]) {
        const req = { body };
        for (const rule of rules) await rule.run(req);
        assert.equal(validationResult(req).isEmpty(), valid);
    }
});

// Supply dedicated loopback MongoDB and Redis test ports to run the HTTP suite.
test('registration, session rotation, revocation and account status', {
    skip: !process.env.TEST_MONGO_PORT || !process.env.TEST_REDIS_PORT
}, async (t) => {
    const port = Number(process.env.TEST_MONGO_PORT);
    assert.ok(Number.isInteger(port) && port > 0);
    await mongoose.connect(`mongodb://127.0.0.1:${port}/auth_test_${randomBytes(8).toString('hex')}`);
    t.after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });

    const { connectRedis } = await import('../src/config/redis/redis.js');
    const redis = await connectRedis();
    t.after(() => redis.disconnect());
    const { creatorVerificationQueue } = await import('../src/utils/queues/queues.js');
    t.after(() => creatorVerificationQueue.close());
    const { transporter } = await import('../src/utils/mail/transporter.js');
    let otp;
    t.mock.method(transporter, 'sendMail', async ({ text }) => {
        otp = text.match(/\d{6}/)[0];
    });

    const { User } = await import('../src/modules/identity/models/user.model.js');
    await User.init();
    const { default: app } = await import('../src/index.js');
    const { default: router } = await import('../src/modules/identity/routes/v1/identity.routes.js');
    const { verifyJwt } = await import('../src/middleware/verifyJwt.middleware.js');
    app.use('/auth', router);
    app.get('/protected', verifyJwt, (req, res) => res.json(req.user.role));
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => server.close());

    const base = `http://127.0.0.1:${server.address().port}`;
    const post = (path, body, headers = {}) => fetch(base + '/auth/' + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body)
    });
    const cookie = response => response.headers.get('set-cookie').split(';')[0];
    const protectedRoute = authorization => fetch(base + '/protected', { headers: { authorization } });
    const email = randomBytes(8).toString('hex') + '@example.com';
    const credentials = { email, password: 'TestPassword!42' };
    const signup = { ...credentials, fullName: 'Test Viewer', age: 23, phoneno: '+919876543210' };
    const login = () => post('login', credentials);
    const refresh = value => post('refresh/token', {}, { cookie: value });

    assert.equal((await post('login', credentials, { origin: 'https://invalid.example' })).status, 403);
    assert.equal((await post('register/viewer-init', signup)).status, 200);
    assert.match(otp, /^\d{6}$/);
    assert.equal((await login()).status, 401);
    assert.equal((await post('register/verify', { email, otp })).status, 200);
    assert.equal((await post('register/verify', { email, otp })).status, 400);
    const first = await login();
    assert.equal(first.status, 200);
    assert.match(first.headers.get('set-cookie'), /HttpOnly/);
    assert.equal(first.headers.get('cache-control'), 'no-store');
    const bearer = 'Bearer ' + (await first.json()).AccessToken;
    assert.equal((await protectedRoute(bearer)).status, 200);
    const responses = await Promise.all([refresh(cookie(first)), refresh(cookie(first))]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
    const rotated = cookie(responses.find(r => r.ok));
    assert.equal((await post('logout', {}, { cookie: rotated })).status, 204);
    assert.equal((await protectedRoute(bearer)).status, 401);
    assert.equal((await refresh(rotated)).status, 401);

    const second = await login();
    const third = await login();
    const fourth = await login();
    assert.equal((await refresh(cookie(second))).status, 401);
    const authorization = 'Bearer ' + (await fourth.json()).AccessToken;
    assert.equal((await post('logout-all', {}, { authorization })).status, 204);
    assert.equal((await refresh(cookie(third))).status, 401);
    assert.equal((await protectedRoute(authorization)).status, 401);

    const device = await login();
    const next = await fetch(base + '/auth/refresh/token', { headers: { cookie: cookie(device) } });
    assert.equal(next.status, 200);
    const latest = await refresh(cookie(next));
    assert.equal(latest.status, 200);
    assert.equal((await refresh(cookie(device))).status, 401);
    assert.equal((await refresh(cookie(latest))).status, 401);

    const last = await login();
    await User.updateOne({ email }, { status: 'blocked' });
    assert.equal((await protectedRoute('Bearer ' + (await last.json()).AccessToken)).status, 401);
    assert.equal((await refresh(cookie(last))).status, 401);

    const otherEmail = 'second' + email;
    await post('register/viewer-init', { ...signup, email: otherEmail });
    for (let i = 0; i < 5; i++) {
        assert.equal((await post('register/verify', { email: otherEmail, otp: '000000' })).status, 400);
    }
    assert.equal((await post('register/verify', { email: otherEmail, otp })).status, 400);
    for (let i = 0; i < 3; i++) await login();
    assert.equal((await login()).status, 429);
});
