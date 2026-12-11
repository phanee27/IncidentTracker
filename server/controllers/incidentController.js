const Incident = require('../models/Incident');
const User = require('../models/User');

const { PRIORITIES, STATUSES, CATEGORIES } = Incident;

// Reporter and assigned agent details returned with every incident.
const POPULATE = [
  { path: 'createdBy', select: 'name email role' },
  { path: 'assignedTo', select: 'name email role' },
];

// Workflow: Open -> In Progress -> Resolved -> Closed (one step at a time).
const NEXT_STATUS = {
  Open: 'In Progress',
  'In Progress': 'Resolved',
  Resolved: 'Closed',
  Closed: null,
};

// Which fields each role may change with PUT /api/incidents/:id
const EDITABLE_FIELDS = {
  admin: ['title', 'description', 'category', 'priority', 'status', 'assignedTo', 'resolutionNotes'],
  agent: ['status', 'priority', 'resolutionNotes'],
  reporter: ['title', 'description', 'category'],
};

// Works whether the reference is populated ({ _id, name }) or a plain ObjectId.
const idOf = (ref) => (ref?._id ?? ref)?.toString();
const isOwner = (incident, user) => idOf(incident.createdBy) === user._id.toString();

// Escape user input before using it inside a regular expression.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Counts incidents grouped by a field, e.g. { Open: 3, Resolved: 1, ... }
const countBy = async (field, values, match) => {
  const rows = await Incident.aggregate([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(values.map((value) => [value, 0]));
  rows.forEach((row) => {
    counts[row._id] = row.count;
  });
  return counts;
};

// POST /api/incidents  (all roles)
const createIncident = async (req, res) => {
  const { title, description, category, priority } = req.body;

  const incident = await Incident.create({
    title,
    description,
    category,
    priority,
    status: 'Open', // always starts as Open, whatever the client sends
    createdBy: req.user._id,
  });

  await incident.populate(POPULATE);
  res.status(201).json({ message: 'Incident created', incident });
};

// GET /api/incidents  (all roles, filtered by role)
// Query: search, status, priority, category, assigned=me (agents), page, limit
const getIncidents = async (req, res) => {
  const { search, status, priority, category, assigned } = req.query;
  const filter = {};

  // Role-based data filtering
  if (req.user.role === 'reporter') filter.createdBy = req.user._id;
  if (req.user.role === 'agent' && assigned === 'me') filter.assignedTo = req.user._id;

  // Only accept known values, so query params can never inject operators.
  if (STATUSES.includes(status)) filter.status = status;
  if (PRIORITIES.includes(priority)) filter.priority = priority;
  if (CATEGORIES.includes(category)) filter.category = category;
  if (typeof search === 'string' && search.trim()) {
    filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);

  res.json({
    incidents,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
};

// GET /api/incidents/:id
const getIncidentById = async (req, res) => {
  const incident = await Incident.findById(req.params.id).populate(POPULATE);

  if (!incident) {
    return res.status(404).json({ message: 'Incident not found' });
  }
  if (req.user.role === 'reporter' && !isOwner(incident, req.user)) {
    return res.status(403).json({ message: 'You can only view your own incidents' });
  }

  res.json({ incident });
};

// PUT /api/incidents/:id
const updateIncident = async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    return res.status(404).json({ message: 'Incident not found' });
  }

  const updates = req.body;
  if (!updates || typeof updates !== 'object' || Array.isArray(updates) || Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'No fields to update were provided' });
  }

  const { role } = req.user;

  // Reporters may only edit their own incidents, and only while Open.
  if (role === 'reporter') {
    if (!isOwner(incident, req.user)) {
      return res.status(403).json({ message: 'You can only edit your own incidents' });
    }
    if (incident.status !== 'Open') {
      return res.status(403).json({ message: 'Incidents can only be edited while they are Open' });
    }
  }

  // Reject any field this role is not allowed to change.
  const allowed = EDITABLE_FIELDS[role];
  const forbidden = Object.keys(updates).filter((field) => !allowed.includes(field));
  if (forbidden.length > 0) {
    return res.status(403).json({ message: `You are not allowed to change: ${forbidden.join(', ')}` });
  }

  // Status must follow the workflow one step at a time.
  if (updates.status !== undefined && updates.status !== incident.status) {
    const next = NEXT_STATUS[incident.status];
    if (updates.status !== next) {
      const hint = next ? `It can only move to "${next}".` : 'Closed incidents cannot change status.';
      return res
        .status(400)
        .json({ message: `Invalid status change from "${incident.status}" to "${updates.status}". ${hint}` });
    }
  }

  // Resolved and Closed incidents must always keep their resolution notes,
  // both when resolving and when editing an already resolved incident.
  const finalStatus = updates.status ?? incident.status;
  const finalNotes = updates.resolutionNotes ?? incident.resolutionNotes;
  if (['Resolved', 'Closed'].includes(finalStatus) && !finalNotes?.trim()) {
    return res
      .status(400)
      .json({ message: 'Resolution notes are required for resolved and closed incidents' });
  }

  // Only registered support agents can be assigned (admin only, see EDITABLE_FIELDS).
  if (updates.assignedTo !== undefined) {
    if (!updates.assignedTo) {
      updates.assignedTo = null; // unassign
    } else {
      const agent = await User.findById(updates.assignedTo);
      if (!agent || agent.role !== 'agent') {
        return res.status(400).json({ message: 'Incidents can only be assigned to support agents' });
      }
    }
  }

  Object.assign(incident, updates);
  await incident.save();
  await incident.populate(POPULATE);

  res.json({ message: 'Incident updated', incident });
};

// DELETE /api/incidents/:id  (admin, or the reporter who owns it while Open)
const deleteIncident = async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    return res.status(404).json({ message: 'Incident not found' });
  }

  if (req.user.role === 'reporter') {
    if (!isOwner(incident, req.user)) {
      return res.status(403).json({ message: 'You can only delete your own incidents' });
    }
    if (incident.status !== 'Open') {
      return res.status(403).json({ message: 'Incidents can only be deleted while they are Open' });
    }
  }

  await incident.deleteOne();
  res.json({ message: 'Incident deleted' });
};

// GET /api/incidents/stats  (dashboard numbers for the logged-in user's role)
const getStats = async (req, res) => {
  const { role, _id: userId } = req.user;

  // Reporters only see numbers about their own incidents.
  const match = role === 'reporter' ? { createdBy: userId } : {};

  const [byStatus, byPriority] = await Promise.all([
    countBy('status', STATUSES, match),
    countBy('priority', PRIORITIES, match),
  ]);
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);

  const stats = { total, byStatus, byPriority };

  if (role === 'admin') {
    stats.totalUsers = await User.countDocuments();
    stats.recent = await Incident.find().populate(POPULATE).sort({ createdAt: -1 }).limit(5);
  } else if (role === 'agent') {
    stats.assignedToMe = await Incident.countDocuments({ assignedTo: userId });
    stats.recent = await Incident.find().populate(POPULATE).sort({ updatedAt: -1 }).limit(5);
  } else {
    stats.recent = await Incident.find(match).populate(POPULATE).sort({ createdAt: -1 }).limit(5);
  }

  res.json(stats);
};

module.exports = {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  getStats,
};
