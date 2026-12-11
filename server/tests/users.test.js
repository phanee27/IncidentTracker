const request = require('supertest');
const { app, loginAs } = require('./helpers');
const Incident = require('../models/Incident');

describe('User management API', () => {
  let admin, agent, reporter;

  beforeEach(async () => {
    admin = await loginAs('admin');
    agent = await loginAs('agent');
    reporter = await loginAs('reporter');
  });

  it('lets an admin list users without password hashes', async () => {
    const res = await admin.agent.get('/api/users').expect(200);
    expect(res.body.users).toHaveLength(3);
    res.body.users.forEach((user) => expect(user.password).toBeUndefined());

    const agents = await admin.agent.get('/api/users?role=agent').expect(200);
    expect(agents.body.users).toHaveLength(1);
  });

  it('blocks non-admins and anonymous users', async () => {
    await request(app).get('/api/users').expect(401);
    await agent.agent.get('/api/users').expect(403);
    await reporter.agent.get('/api/users').expect(403);
    await reporter.agent
      .put(`/api/users/${reporter.user._id}/role`)
      .send({ role: 'agent' })
      .expect(403);
  });

  it('lets an admin promote a reporter to agent', async () => {
    const res = await admin.agent
      .put(`/api/users/${reporter.user._id}/role`)
      .send({ role: 'agent' })
      .expect(200);
    expect(res.body.user.role).toBe('agent');
  });

  it('never allows granting the admin role', async () => {
    await admin.agent
      .put(`/api/users/${reporter.user._id}/role`)
      .send({ role: 'admin' })
      .expect(400);
  });

  it("does not allow changing the admin's own role or another admin's role", async () => {
    await admin.agent.put(`/api/users/${admin.user._id}/role`).send({ role: 'reporter' }).expect(400);

    const secondAdmin = await loginAs('admin', 'admin2@test.com');
    await admin.agent
      .put(`/api/users/${secondAdmin.user._id}/role`)
      .send({ role: 'reporter' })
      .expect(403);
  });

  it('unassigns open incidents when an agent is demoted to reporter', async () => {
    const incident = await Incident.create({
      title: 'Test',
      description: 'Test',
      createdBy: reporter.user._id,
      assignedTo: agent.user._id,
    });

    await admin.agent.put(`/api/users/${agent.user._id}/role`).send({ role: 'reporter' }).expect(200);

    const updated = await Incident.findById(incident._id);
    expect(updated.assignedTo).toBeNull();
  });
});
