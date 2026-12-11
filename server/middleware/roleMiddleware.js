// Reusable role check. Must run after `protect`, which sets req.user.
// Usage: authorize('admin') or authorize('admin', 'agent')
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res
      .status(403)
      .json({ message: 'You do not have permission to perform this action' });
  }
  next();
};

module.exports = { authorize };
