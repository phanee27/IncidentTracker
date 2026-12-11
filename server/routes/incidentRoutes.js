const express = require('express');
const { body, param } = require('express-validator');
const {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  getStats,
} = require('../controllers/incidentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validate } = require('../middleware/validateMiddleware');
const { PRIORITIES, STATUSES, CATEGORIES } = require('../models/Incident');

const router = express.Router();

const idRule = param('id').isMongoId().withMessage('Invalid incident id');

const createRules = [
  body('title')
    .isString().withMessage('Title is required')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ max: 120 }).withMessage('Title cannot exceed 120 characters'),
  body('description')
    .isString().withMessage('Description is required')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
];

// Same checks, but every field is optional. Which fields a role may send
// is decided in the controller.
const updateRules = [
  idRule,
  body('title')
    .optional()
    .isString().trim()
    .notEmpty().withMessage('Title cannot be empty')
    .isLength({ max: 120 }).withMessage('Title cannot exceed 120 characters'),
  body('description')
    .optional()
    .isString().trim()
    .notEmpty().withMessage('Description cannot be empty')
    .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority'),
  body('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  body('assignedTo')
    .optional({ values: 'null' })
    .custom((value) => value === '' || /^[a-f\d]{24}$/i.test(value))
    .withMessage('Invalid agent id'),
  body('resolutionNotes')
    .optional()
    .isString().trim()
    .isLength({ max: 2000 }).withMessage('Resolution notes cannot exceed 2000 characters'),
];

// Every incident route requires a logged-in user.
router.use(protect);

// /stats must come before /:id, otherwise "stats" would be treated as an id.
router.get('/stats', getStats);

router.route('/')
  .get(getIncidents)
  .post(createRules, validate, createIncident);

router.route('/:id')
  .get(idRule, validate, getIncidentById)
  .put(updateRules, validate, updateIncident)
  .delete(authorize('admin', 'reporter'), idRule, validate, deleteIncident);

module.exports = router;
