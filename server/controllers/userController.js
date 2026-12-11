const User = require('../models/User');
const Incident = require('../models/Incident');

// GET /api/users  (admin only). Optional ?role=agent filter.
const getUsers = async (req, res) => {
  const filter = User.ROLES.includes(req.query.role) ? { role: req.query.role } : {};
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ users });
};

// PUT /api/users/:id/role  (admin only). Switches a user between reporter and agent.
const updateUserRole = async (req, res) => {
  const { role } = req.body;

  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ message: 'You cannot change your own role' });
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  if (user.role === 'admin') {
    return res.status(403).json({ message: 'Admin roles cannot be changed' });
  }

  const wasAgent = user.role === 'agent';
  user.role = role;
  await user.save();

  // A reporter cannot work on incidents, so release their unfinished assignments.
  if (wasAgent && role === 'reporter') {
    await Incident.updateMany(
      { assignedTo: user._id, status: { $in: ['Open', 'In Progress'] } },
      { assignedTo: null }
    );
  }

  res.json({ message: `${user.name} is now a ${role}`, user });
};

module.exports = { getUsers, updateUserRole };
