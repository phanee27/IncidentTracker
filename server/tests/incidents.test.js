const request = require('supertest');
const { app, loginAs } = require('./helpers');
const Incident = require('../models/Incident');

const sample = {
  title: 'Laptop will not boot',
  description: 'Black screen after the latest update',
  category: 'Hardware',
  priority: 'High',
};

describe('Incident API', () => {
  let admin, agent, reporter, otherReporter;

  beforeEach(async () => {
    admin = await loginAs('admin');
    agent = await loginAs('agent');
    reporter = await loginAs('reporter');
    otherReporter = await loginAs('reporter', 'other@test.com');
  });

  const createAs = async (who, data = sample) => {
    const res = await who.agent.post('/api/incidents').send(data).expect(201);
    return res.body.incident;
  };

  it('rejects unauthenticated access', async () => {
    await request(app).get('/api/incidents').expect(401);
    await request(app).post('/api/incidents').send(sample).expect(401);
    await request(app).get('/api/incidents/stats').expect(401);
  });

  describe('create', () => {
    it('sets the creator and status Open, ignoring a status in the body', async () => {
      const incident = await createAs(reporter, { ...sample, status: 'Closed' });
      expect(incident.status).toBe('Open');
      expect(incident.createdBy.email).toBe('reporter@test.com');
      expect(incident.assignedTo).toBeNull();
    });

    it('validates required fields and enums', async () => {
      await reporter.agent.post('/api/incidents').send({ title: '' }).expect(400);
      await reporter.agent
        .post('/api/incidents')
        .send({ ...sample, priority: 'Urgent' })
        .expect(400);
    });
  });

  describe('view', () => {
    it('reporters only see their own incidents', async () => {
      await createAs(reporter);
      const others = await createAs(otherReporter);

      const list = await reporter.agent.get('/api/incidents').expect(200);
      expect(list.body.incidents).toHaveLength(1);
      expect(list.body.pagination.total).toBe(1);

      await reporter.agent.get(`/api/incidents/${others._id}`).expect(403);
    });

    it('admins and agents see all incidents', async () => {
      await createAs(reporter);
      await createAs(otherReporter);
      const adminList = await admin.agent.get('/api/incidents').expect(200);
      const agentList = await agent.agent.get('/api/incidents').expect(200);
      expect(adminList.body.incidents).toHaveLength(2);
      expect(agentList.body.incidents).toHaveLength(2);
    });

    it('returns 400 for an invalid id and 404 for a missing incident', async () => {
      await admin.agent.get('/api/incidents/not-an-id').expect(400);
      await admin.agent.get('/api/incidents/64b7f0c2a1b2c3d4e5f60718').expect(404);
    });

    it('returns 413 when the request body is larger than 10 KB', async () => {
      const res = await reporter.agent
        .post('/api/incidents')
        .send({ ...sample, description: 'x'.repeat(20 * 1024) })
        .expect(413);
      expect(res.body.message).toBe('Request body is too large');
    });

    it('returns 400 when an update has no fields', async () => {
      const incident = await createAs(reporter);
      await admin.agent.put(`/api/incidents/${incident._id}`).expect(400);
      await admin.agent.put(`/api/incidents/${incident._id}`).send({}).expect(400);
    });
  });

  describe('search, filters and pagination', () => {
    beforeEach(async () => {
      await createAs(reporter, { ...sample, title: 'VPN keeps disconnecting', category: 'Network', priority: 'Critical' });
      await createAs(reporter, { ...sample, title: 'Printer offline', category: 'Hardware', priority: 'Low' });
      await createAs(reporter, { ...sample, title: 'Outlook password reset', category: 'Email', priority: 'Medium' });
    });

    it('searches by title (case-insensitive)', async () => {
      const res = await admin.agent.get('/api/incidents?search=vpn').expect(200);
      expect(res.body.incidents.map((i) => i.title)).toEqual(['VPN keeps disconnecting']);
    });

    it('filters by priority, category and status', async () => {
      const byPriority = await admin.agent.get('/api/incidents?priority=Low').expect(200);
      expect(byPriority.body.incidents).toHaveLength(1);
      const byCategory = await admin.agent.get('/api/incidents?category=Email').expect(200);
      expect(byCategory.body.incidents[0].title).toBe('Outlook password reset');
      const byStatus = await admin.agent.get('/api/incidents?status=Resolved').expect(200);
      expect(byStatus.body.incidents).toHaveLength(0);
    });

    it('paginates results', async () => {
      const res = await admin.agent.get('/api/incidents?limit=2&page=2').expect(200);
      expect(res.body.incidents).toHaveLength(1);
      expect(res.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
    });

    it('treats regex characters in search as plain text', async () => {
      await admin.agent.get('/api/incidents?search=.*(').expect(200);
    });
  });

  describe('reporter edit and delete rules', () => {
    it('lets a reporter edit and delete their own Open incident', async () => {
      const incident = await createAs(reporter);
      const res = await reporter.agent
        .put(`/api/incidents/${incident._id}`)
        .send({ title: 'Updated title' })
        .expect(200);
      expect(res.body.incident.title).toBe('Updated title');
      await reporter.agent.delete(`/api/incidents/${incident._id}`).expect(200);
    });

    it("blocks editing or deleting another reporter's incident", async () => {
      const incident = await createAs(otherReporter);
      await reporter.agent.put(`/api/incidents/${incident._id}`).send({ title: 'x' }).expect(403);
      await reporter.agent.delete(`/api/incidents/${incident._id}`).expect(403);
    });

    it('blocks a reporter from changing status, priority or assignment', async () => {
      const incident = await createAs(reporter);
      await reporter.agent.put(`/api/incidents/${incident._id}`).send({ status: 'In Progress' }).expect(403);
      await reporter.agent.put(`/api/incidents/${incident._id}`).send({ priority: 'Low' }).expect(403);
      await reporter.agent
        .put(`/api/incidents/${incident._id}`)
        .send({ assignedTo: agent.user._id })
        .expect(403);
    });

    it('blocks editing or deleting once the incident is no longer Open', async () => {
      const incident = await createAs(reporter);
      await agent.agent.put(`/api/incidents/${incident._id}`).send({ status: 'In Progress' }).expect(200);
      await reporter.agent.put(`/api/incidents/${incident._id}`).send({ title: 'x' }).expect(403);
      await reporter.agent.delete(`/api/incidents/${incident._id}`).expect(403);
    });
  });

  describe('agent permissions', () => {
    it('can update status, priority and resolution notes through the workflow', async () => {
      const incident = await createAs(reporter);
      const url = `/api/incidents/${incident._id}`;

      await agent.agent.put(url).send({ status: 'In Progress', priority: 'Critical' }).expect(200);

      const noNotes = await agent.agent.put(url).send({ status: 'Resolved' }).expect(400);
      expect(noNotes.body.message).toMatch(/Resolution notes are required/);

      const resolved = await agent.agent
        .put(url)
        .send({ status: 'Resolved', resolutionNotes: 'Reinstalled the driver' })
        .expect(200);
      expect(resolved.body.incident).toMatchObject({ status: 'Resolved', priority: 'Critical' });
    });

    it('cannot clear resolution notes on a Resolved or Closed incident', async () => {
      const incident = await createAs(reporter);
      const url = `/api/incidents/${incident._id}`;
      await agent.agent.put(url).send({ status: 'In Progress' }).expect(200);
      await agent.agent.put(url).send({ status: 'Resolved', resolutionNotes: 'Replaced the cable' }).expect(200);

      const onResolved = await agent.agent.put(url).send({ resolutionNotes: '   ' }).expect(400);
      expect(onResolved.body.message).toMatch(/Resolution notes are required/);

      await admin.agent.put(url).send({ status: 'Closed' }).expect(200);
      await admin.agent.put(url).send({ resolutionNotes: '' }).expect(400);

      // Notes can still be edited, as long as they are not empty
      const edited = await agent.agent.put(url).send({ resolutionNotes: 'Replaced the network cable' }).expect(200);
      expect(edited.body.incident.resolutionNotes).toBe('Replaced the network cable');
    });

    it('cannot skip workflow steps', async () => {
      const incident = await createAs(reporter);
      const res = await agent.agent
        .put(`/api/incidents/${incident._id}`)
        .send({ status: 'Closed' })
        .expect(400);
      expect(res.body.message).toMatch(/Invalid status change/);
    });

    it('cannot delete, assign or edit the title', async () => {
      const incident = await createAs(reporter);
      const url = `/api/incidents/${incident._id}`;
      await agent.agent.delete(url).expect(403);
      await agent.agent.put(url).send({ assignedTo: agent.user._id }).expect(403);
      await agent.agent.put(url).send({ title: 'Changed' }).expect(403);
    });

    it('can list only the incidents assigned to them', async () => {
      const mine = await createAs(reporter);
      await createAs(reporter);
      await admin.agent.put(`/api/incidents/${mine._id}`).send({ assignedTo: agent.user._id }).expect(200);

      const res = await agent.agent.get('/api/incidents?assigned=me').expect(200);
      expect(res.body.incidents).toHaveLength(1);
      expect(res.body.incidents[0]._id).toBe(mine._id);
    });
  });

  describe('admin permissions', () => {
    it('can assign an incident to an agent, but not to a reporter', async () => {
      const incident = await createAs(reporter);
      const url = `/api/incidents/${incident._id}`;

      const res = await admin.agent.put(url).send({ assignedTo: agent.user._id }).expect(200);
      expect(res.body.incident.assignedTo.email).toBe('agent@test.com');

      await admin.agent.put(url).send({ assignedTo: reporter.user._id }).expect(400);

      const unassigned = await admin.agent.put(url).send({ assignedTo: null }).expect(200);
      expect(unassigned.body.incident.assignedTo).toBeNull();
    });

    it('can edit any field and delete any incident', async () => {
      const incident = await createAs(reporter);
      const url = `/api/incidents/${incident._id}`;
      await admin.agent
        .put(url)
        .send({ title: 'Admin edit', priority: 'Low', category: 'Software', status: 'In Progress' })
        .expect(200);
      await admin.agent.delete(url).expect(200);
      expect(await Incident.countDocuments()).toBe(0);
    });
  });

  describe('dashboard statistics', () => {
    beforeEach(async () => {
      const first = await createAs(reporter);
      await createAs(reporter);
      await createAs(otherReporter);
      await admin.agent.put(`/api/incidents/${first._id}`).send({ assignedTo: agent.user._id, status: 'In Progress' });
    });

    it('returns global numbers and user count for admins', async () => {
      const res = await admin.agent.get('/api/incidents/stats').expect(200);
      expect(res.body.total).toBe(3);
      expect(res.body.byStatus).toMatchObject({ Open: 2, 'In Progress': 1, Resolved: 0, Closed: 0 });
      expect(res.body.totalUsers).toBe(4);
      expect(res.body.recent).toHaveLength(3);
    });

    it('returns assigned count for agents', async () => {
      const res = await agent.agent.get('/api/incidents/stats').expect(200);
      expect(res.body.total).toBe(3);
      expect(res.body.assignedToMe).toBe(1);
      expect(res.body.totalUsers).toBeUndefined();
    });

    it('returns only their own numbers for reporters', async () => {
      const res = await otherReporter.agent.get('/api/incidents/stats').expect(200);
      expect(res.body.total).toBe(1);
      expect(res.body.recent).toHaveLength(1);
    });
  });
});
