const express = require('express');
const { body, param, query } = require('express-validator');
const studentController = require('../controllers/studentController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validator');
const { requireStudentAccess } = require('../middleware/authorization');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorize('admin', 'reception', 'teacher', 'cashier'),
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('status')
      .optional()
      .isIn(['pending', 'active', 'inactive', 'registered'])
      .withMessage('Status must be pending, active, inactive, or registered'),
  ],
  validate,
  studentController.getAllStudents
);

router.get('/check-duplicate', authorize('admin', 'reception'), studentController.checkDuplicate);

router.get(
  '/:id',
  authorize('admin', 'reception', 'teacher', 'parent', 'student'),
  requireStudentAccess,
  studentController.getStudentById
);

router.post(
  '/',
  authorize('admin', 'reception'),
  [
    body('full_name').trim().notEmpty().withMessage('Student full name is required'),
    body('sex').isIn(['male', 'female']).withMessage('Sex must be male or female'),
    body('date_of_birth').isDate().withMessage('Valid date of birth is required'),
    body('dob_is_estimated').optional().isBoolean().withMessage('dob_is_estimated must be a boolean'),
    body('level_id').isInt().withMessage('Valid level is required'),
    body('section_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Valid section is required'),
    body('session_id').isInt().withMessage('Valid session is required'),
    body('support_type')
      .optional()
      .isIn(['independent', 'family_dependent'])
      .withMessage('Support type must be independent or family_dependent'),
    body('payment_type')
      .optional()
      .isIn(['payment', 'free'])
      .withMessage('Payment type must be payment or free'),
    body('free_reason')
      .if(body('payment_type').equals('free'))
      .trim()
      .notEmpty()
      .withMessage('A reason is required for free students'),
  ],
  validate,
  studentController.registerStudent
);

router.post(
  '/:id/session-change',
  authorize('admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Valid student ID is required'),
    body('new_session_id').isInt({ min: 1 }).withMessage('Valid new session is required'),
    body('reason')
      .trim()
      .isLength({ min: 1, max: 255 })
      .withMessage('A session-change reason of 1 to 255 characters is required'),
  ],
  validate,
  studentController.scheduleSessionChange
);

router.put(
  '/:id',
  authorize('admin', 'reception'),
  [
    param('id').isInt().withMessage('Valid student ID is required'),
    body('sex').optional().isIn(['male', 'female']).withMessage('Sex must be male or female'),
    body('dob_is_estimated').optional().isBoolean().withMessage('dob_is_estimated must be a boolean'),
    body('section_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Valid section is required'),
    body('status').optional().isIn(['active', 'inactive']).withMessage('Status must be active or inactive'),
  ],
  validate,
  studentController.updateStudent
);

router.patch(
  '/:id/status',
  authorize('admin', 'reception'),
  [
    param('id').isInt().withMessage('Valid student ID is required'),
    body('status').isIn(['active', 'inactive']).withMessage('Status must be active or inactive'),
    body('reason')
      .trim()
      .isLength({ min: 3, max: 255 })
      .withMessage('A reason of 3 to 255 characters is required for a status change'),
  ],
  validate,
  studentController.toggleStatus
);

router.patch(
  '/:id/approval',
  authorize('admin'),
  [
    param('id').isInt().withMessage('Valid student ID is required'),
    body('decision').isIn(['approved', 'rejected']).withMessage("Decision must be 'approved' or 'rejected'"),
  ],
  validate,
  studentController.reviewRegistration
);

module.exports = router;
