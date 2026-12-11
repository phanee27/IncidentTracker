const express = require('express');
const { body, param } = require('express-validator');
const { getUsers, updateUserRole } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

// All user-management routes are admin only.
router.use(protect, authorize('admin'));

router.get('/', getUsers);

router.put(
  '/:id/role',
  [
    param('id').isMongoId().withMessage('Invalid user id'),
    body('role')
      .isIn(['reporter', 'agent'])
      .withMessage('Role must be either reporter or agent'),
  ],
  validate,
  updateUserRole
);

module.exports = router;
