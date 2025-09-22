const express = require('express');
const { body, param } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
  getDepartments,
  getUserStats
} = require('../controllers/userController');

const router = express.Router();

// Validation rules
const updateUserValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('role')
    .optional()
    .isIn(['employee', 'hr_manager', 'executive', 'admin'])
    .withMessage('Invalid role'),
  body('department')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Department must be between 2 and 100 characters'),
  body('position')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Position must be between 2 and 100 characters'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean value'),
  body('dateOfJoining')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format for dateOfJoining')
];

const mongoIdValidation = [
  param('id').isMongoId().withMessage('Invalid user ID')
];

// Routes
router.get('/', authenticateToken, authorize('admin'), getUsers);
router.get('/departments', authenticateToken, getDepartments);
router.get('/stats', authenticateToken, authorize('hr_manager', 'executive', 'admin'), getUserStats);
router.get('/:id', mongoIdValidation, handleValidationErrors, authenticateToken, getUser);
router.put('/:id', mongoIdValidation, updateUserValidation, handleValidationErrors, authenticateToken, authorize('admin'), updateUser);
router.delete('/:id', mongoIdValidation, handleValidationErrors, authenticateToken, authorize('admin'), deleteUser);

module.exports = router;