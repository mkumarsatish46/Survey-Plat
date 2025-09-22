const express = require('express');
const { param, query } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const {
  getDashboardAnalytics,
  getSurveyAnalytics,
  getSentimentAnalysis
} = require('../controllers/analyticsController');

const router = express.Router();

// Validation rules
const surveyIdValidation = [
  param('id').isMongoId().withMessage('Invalid survey ID')
];

const sentimentQueryValidation = [
  query('timeRange')
    .optional()
    .matches(/^\d+d$/)
    .withMessage('Time range must be in format: 30d, 7d, etc.'),
  query('surveyId')
    .optional()
    .isMongoId()
    .withMessage('Invalid survey ID'),
  query('department')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Department name cannot be empty')
];

// Routes
router.get('/dashboard', authenticateToken, authorize('hr_manager', 'executive', 'admin'), getDashboardAnalytics);
router.get('/survey/:id', surveyIdValidation, handleValidationErrors, authenticateToken, authorize('hr_manager', 'executive', 'admin'), getSurveyAnalytics);
router.get('/sentiment', sentimentQueryValidation, handleValidationErrors, authenticateToken, authorize('hr_manager', 'executive', 'admin'), getSentimentAnalysis);

module.exports = router;