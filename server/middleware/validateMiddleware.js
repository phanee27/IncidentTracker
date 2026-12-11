const { validationResult } = require('express-validator');

// Runs after express-validator rules. Stops the request with 400
// and a list of field errors if any rule failed.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array().map((err) => ({ field: err.path, message: err.msg }));
    return res.status(400).json({ message: list[0].message, errors: list });
  }
  next();
};

module.exports = { validate };
