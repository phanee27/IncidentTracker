const request = require('supertest');
const { app, PASSWORD } = require('./helpers');
const User = require('../models/User');

const validUser = {
  name: 'Jane Doe',
  email: 'jane@example.com',
  password: PASSWORD,
  confirmPassword: PASSWORD,
};

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('registers a reporter, hashes the password and sets an HttpOnly cookie', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser).expect(201);

      expect(res.body.user.email).toBe('jane@example.com');
      expect(res.body.user.role).toBe('reporter');
      expect(res.body.user.password).toBeUndefined();
      expect(res.headers['set-cookie'][0]).toMatch(/token=.+HttpOnly/);

      const saved = await User.findOne({ email: 'jane@example.com' }).select('+password');
      expect(saved.password).not.toBe(PASSWORD);
      expect(saved.password).toMatch(/^\$2[aby]\$/); // bcrypt hash
    });

    it('ignores a role sent in the body (no public admin registration)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, role: 'admin' })
        .expect(201);
      expect(res.body.user.role).toBe('reporter');
    });

    it('rejects a duplicate email', async () => {
      await request(app).post('/api/auth/register').send(validUser).expect(201);
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'JANE@example.com' })
        .expect(409);
      expect(res.body.message).toMatch(/already exists/);
    });

    it('validates email, password length and confirmation', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'not-an-email' })
        .expect(400);
      await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, password: 'short', confirmPassword: 'short' })
        .expect(400);
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, confirmPassword: 'different123' })
        .expect(400);
      expect(res.body.message).toBe('Passwords do not match');

      // bcrypt ignores everything after 72 bytes, so longer passwords are rejected
      const long = 'a'.repeat(73);
      await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, password: long, confirmPassword: long })
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(validUser);
    });

    it('logs in with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: PASSWORD })
        .expect(200);
      expect(res.body.user.email).toBe(validUser.email);
      expect(res.headers['set-cookie'][0]).toMatch(/token=/);
    });

    it('rejects a wrong password and an unknown email with the same message', async () => {
      const wrongPassword = await request(app)
        .post('/api/auth/login')
        .send({ email: validUser.email, password: 'wrongpassword' })
        .expect(401);
      const unknownEmail = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: PASSWORD })
        .expect(401);
      expect(wrongPassword.body.message).toBe('Invalid email or password');
      expect(unknownEmail.body.message).toBe('Invalid email or password');
    });

    it('rejects a NoSQL-injection style payload', async () => {
      await request(app)
        .post('/api/auth/login')
        .send({ email: { $gt: '' }, password: PASSWORD })
        .expect(400);
    });
  });

  describe('JWT, /me and logout', () => {
    it('returns the current user with a valid cookie, then logs out', async () => {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send(validUser).expect(201);

      const me = await agent.get('/api/auth/me').expect(200);
      expect(me.body.user.email).toBe(validUser.email);

      const logout = await agent.post('/api/auth/logout').expect(200);
      expect(logout.headers['set-cookie'][0]).toMatch(/token=;/);

      await agent.get('/api/auth/me').expect(401);
    });

    it('rejects requests without a token or with an invalid token', async () => {
      await request(app).get('/api/auth/me').expect(401);
      await request(app).get('/api/auth/me').set('Cookie', 'token=not-a-real-jwt').expect(401);
    });
  });
});
