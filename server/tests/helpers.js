const request = require('supertest');
const app = require('../server');
const User = require('../models/User');

const PASSWORD = 'password123';

// Creates a user directly in the database with the given role and
// returns a supertest agent that is already logged in (cookie stored).
const loginAs = async (role, email = `${role}@test.com`) => {
  const user = await User.create({ name: `${role} user`, email, password: PASSWORD, role });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { agent, user };
};

module.exports = { app, loginAs, PASSWORD };
