const express = require('express');
const { body, param } = require('express-validator');
const { handleValidationErrors } = require('../middleware/validation');
const { authenticateToken, authorize, optionalAuth } = require('../middleware/auth');
const {
  submitResponse,
  saveDraft,
  getMyResponse,
  getSurveyResponses,
  getResponse,
  deleteResponse,
  getMyResponses
} = require('../controllers/responseController');

const router = express.Router();

// Validation rules
const submitResponseValidation = [
  body('surveyId')
    .isMongoId()
    .withMessage('Invalid survey ID'),
  body('answers')
    .isArray({ min: 1 })
    .withMessage('At least one answer is required'),
  body('answers.*.questionId')
    .notEmpty()
    .withMessage('Question ID is required'),
  body('answers.*.questionType')
    .isIn(['text', 'textarea', 'radio', 'checkbox', 'select', 'rating', 'scale', 'date'])
    .withMessage('Invalid question type'),
  body('answers.*.value')
    .custom((value, { req, path }) => {
      const answerIndex = path.split('[')[1].split(']')[0];
      const answer = req.body.answers[answerIndex];
      
      if (answer.skipped) {
        return true; // Skip validation for skipped questions
      }
      
      if (value === undefined || value === null || value === '') {
        throw new Error('Answer value is required for non-skipped questions');
      }
      
      return true;
    })
];

const saveDraftValidation = [
  body('surveyId')
    .isMongoId()
    .withMessage('Invalid survey ID'),
  body('answers')
    .isArray()
    .withMessage('Answers must be an array')
];

const mongoIdValidation = [
  param('id').isMongoId().withMessage('Invalid ID'),
  param('surveyId').isMongoId().withMessage('Invalid survey ID')
];

// Routes
router.post('/', authenticateToken, submitResponseValidation, handleValidationErrors, submitResponse);
router.post('/draft', authenticateToken, saveDraftValidation, handleValidationErrors, saveDraft);
router.get('/my-responses', authenticateToken, getMyResponses);
router.get('/survey/:surveyId/my-response', authenticateToken, getMyResponse);
router.get('/survey/:surveyId', authenticateToken, authorize('hr_manager', 'executive', 'admin'), getSurveyResponses);
router.get('/:id', mongoIdValidation, handleValidationErrors, authenticateToken, getResponse);
router.delete('/:id', mongoIdValidation, handleValidationErrors, authenticateToken, deleteResponse);

module.exports = router;