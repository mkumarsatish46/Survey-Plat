const express = require('express');
const { body, param } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const {
  getSurveys,
  getSurvey,
  createSurvey,
  updateSurvey,
  deleteSurvey,
  getMySurveys,
  duplicateSurvey
} = require('../controllers/surveyController');

const router = express.Router();

// Validation rules
const createSurveyValidation = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),
  body('category')
    .isIn(['satisfaction', 'engagement', 'feedback', 'assessment', 'evaluation', 'other'])
    .withMessage('Invalid category'),
  body('questions')
    .isArray({ min: 1 })
    .withMessage('At least one question is required'),
  body('questions.*.question')
    .trim()
    .isLength({ min: 5, max: 500 })
    .withMessage('Question must be between 5 and 500 characters'),
  body('questions.*.type')
    .isIn(['text', 'textarea', 'radio', 'checkbox', 'select', 'rating', 'scale', 'date'])
    .withMessage('Invalid question type'),
  body('schedule.startDate')
    .isISO8601()
    .withMessage('Invalid start date'),
  body('schedule.endDate')
    .isISO8601()
    .withMessage('Invalid end date')
    .custom((endDate, { req }) => {
      if (new Date(endDate) <= new Date(req.body.schedule.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    })
];

const updateSurveyValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),
  body('category')
    .optional()
    .isIn(['satisfaction', 'engagement', 'feedback', 'assessment', 'evaluation', 'other'])
    .withMessage('Invalid category'),
  body('status')
    .optional()
    .isIn(['draft', 'active', 'paused', 'completed', 'archived'])
    .withMessage('Invalid status')
];

const mongoIdValidation = [
  param('id').isMongoId().withMessage('Invalid survey ID')
];

// Routes
router.get('/', authenticateToken, getSurveys);
router.get('/my-surveys', authenticateToken, authorize('employee'), getMySurveys);
router.get('/:id', mongoIdValidation, handleValidationErrors, authenticateToken, getSurvey);
router.post('/', authenticateToken, authorize('hr_manager', 'executive', 'admin'), createSurveyValidation, handleValidationErrors, createSurvey);
router.put('/:id', mongoIdValidation, updateSurveyValidation, handleValidationErrors, authenticateToken, authorize('hr_manager', 'executive', 'admin'), updateSurvey);
router.delete('/:id', mongoIdValidation, handleValidationErrors, authenticateToken, authorize('hr_manager', 'executive', 'admin'), deleteSurvey);
router.post('/:id/duplicate', mongoIdValidation, handleValidationErrors, authenticateToken, authorize('hr_manager', 'executive', 'admin'), duplicateSurvey);

module.exports = router;