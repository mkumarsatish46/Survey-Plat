const Response = require('../models/Response');
const Survey = require('../models/Survey');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/validation');

// @desc    Submit survey response
// @route   POST /api/responses
// @access  Private
const submitResponse = asyncHandler(async (req, res) => {
  const { surveyId, answers, isAnonymous = false } = req.body;

  // Find the survey
  const survey = await Survey.findById(surveyId);
  if (!survey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Check if survey is active
  if (!survey.isActive()) {
    return res.status(400).json({
      success: false,
      message: 'Survey is not currently active'
    });
  }

  // Check if user has already responded (if multiple responses not allowed)
  if (!survey.settings.allowMultipleResponses && !isAnonymous) {
    const existingResponse = await Response.findOne({
      survey: surveyId,
      respondent: req.user.id,
      status: 'completed'
    });

    if (existingResponse) {
      return res.status(400).json({
        success: false,
        message: 'You have already completed this survey'
      });
    }
  }

  // Process answers
  const processedAnswers = answers.map(answer => {
    const processedAnswer = {
      questionId: answer.questionId,
      questionType: answer.questionType,
      value: answer.value,
      skipped: answer.skipped || false
    };

    // Store value in appropriate field based on type
    switch (answer.questionType) {
      case 'text':
      case 'textarea':
        processedAnswer.textValue = answer.value;
        break;
      case 'rating':
      case 'scale':
        processedAnswer.numericValue = parseInt(answer.value);
        break;
      case 'checkbox':
        processedAnswer.arrayValue = Array.isArray(answer.value) ? answer.value : [answer.value];
        break;
      case 'date':
        processedAnswer.dateValue = new Date(answer.value);
        break;
      default:
        processedAnswer.textValue = String(answer.value);
    }

    return processedAnswer;
  });

  // Create response
  const responseData = {
    survey: surveyId,
    answers: processedAnswers,
    status: 'completed',
    isAnonymous,
    ipAddress: req.ip,
    userAgent: req.get('User-Agent')
  };

  if (!isAnonymous) {
    responseData.respondent = req.user.id;
  }

  const response = await Response.create(responseData);

  // Calculate sentiment analysis
  response.calculateSentiment();
  await response.save();

  // Update survey analytics
  const surveyStats = await Response.getSurveyStats(surveyId);
  await Survey.findByIdAndUpdate(surveyId, {
    'analytics.totalResponses': surveyStats.totalResponses,
    'analytics.completionRate': surveyStats.completionRate,
    'analytics.averageCompletionTime': surveyStats.averageCompletionTime,
    'analytics.sentimentScore': surveyStats.averageSentiment
  });

  res.status(201).json({
    success: true,
    message: 'Response submitted successfully',
    data: { response }
  });
});

// @desc    Save partial response (draft)
// @route   POST /api/responses/draft
// @access  Private
const saveDraft = asyncHandler(async (req, res) => {
  const { surveyId, answers } = req.body;

  // Find the survey
  const survey = await Survey.findById(surveyId);
  if (!survey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Check if user already has a draft
  let response = await Response.findOne({
    survey: surveyId,
    respondent: req.user.id,
    status: 'in_progress'
  });

  const processedAnswers = answers.map(answer => ({
    questionId: answer.questionId,
    questionType: answer.questionType,
    value: answer.value,
    textValue: answer.questionType === 'text' || answer.questionType === 'textarea' ? answer.value : undefined,
    numericValue: answer.questionType === 'rating' || answer.questionType === 'scale' ? parseInt(answer.value) : undefined,
    arrayValue: answer.questionType === 'checkbox' ? (Array.isArray(answer.value) ? answer.value : [answer.value]) : undefined,
    dateValue: answer.questionType === 'date' ? new Date(answer.value) : undefined,
    skipped: answer.skipped || false
  }));

  if (response) {
    // Update existing draft
    response.answers = processedAnswers;
    await response.save();
  } else {
    // Create new draft
    response = await Response.create({
      survey: surveyId,
      respondent: req.user.id,
      answers: processedAnswers,
      status: 'in_progress',
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
  }

  res.json({
    success: true,
    message: 'Draft saved successfully',
    data: { response }
  });
});

// @desc    Get user's response for a survey
// @route   GET /api/responses/survey/:surveyId/my-response
// @access  Private
const getMyResponse = asyncHandler(async (req, res) => {
  const { surveyId } = req.params;

  const response = await Response.findOne({
    survey: surveyId,
    respondent: req.user.id
  }).populate('survey', 'title description');

  if (!response) {
    return res.status(404).json({
      success: false,
      message: 'No response found for this survey'
    });
  }

  res.json({
    success: true,
    data: { response }
  });
});

// @desc    Get all responses for a survey (HR/Admin view)
// @route   GET /api/responses/survey/:surveyId
// @access  Private (HR Manager, Executive, Admin)
const getSurveyResponses = asyncHandler(async (req, res) => {
  const { surveyId } = req.params;
  const { page = 1, limit = 10, status, includeAnonymous = true } = req.query;

  // Check if survey exists and user has permission
  const survey = await Survey.findById(surveyId);
  if (!survey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Check permissions
  if (req.user.role === 'hr_manager' && survey.createdBy.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to view these responses'
    });
  }

  // Build query
  const query = { survey: surveyId };
  
  if (status) {
    query.status = status;
  }

  if (!includeAnonymous) {
    query.isAnonymous = false;
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { createdAt: -1 },
    populate: {
      path: 'respondent',
      select: 'firstName lastName email department position'
    }
  };

  const responses = await Response.paginate(query, options);

  res.json({
    success: true,
    data: {
      responses: responses.docs,
      pagination: {
        currentPage: responses.page,
        totalPages: responses.totalPages,
        totalItems: responses.totalDocs,
        hasNext: responses.hasNextPage,
        hasPrev: responses.hasPrevPage
      }
    }
  });
});

// @desc    Get individual response details
// @route   GET /api/responses/:id
// @access  Private (HR Manager, Executive, Admin or Response Owner)
const getResponse = asyncHandler(async (req, res) => {
  const response = await Response.findById(req.params.id)
    .populate('survey', 'title description createdBy')
    .populate('respondent', 'firstName lastName email department position');

  if (!response) {
    return res.status(404).json({
      success: false,
      message: 'Response not found'
    });
  }

  // Check permissions
  const isOwner = response.respondent && response.respondent._id.toString() === req.user.id;
  const isAuthorized = ['hr_manager', 'executive', 'admin'].includes(req.user.role);
  const isCreator = response.survey.createdBy.toString() === req.user.id;

  if (!isOwner && !isAuthorized && !isCreator) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to view this response'
    });
  }

  res.json({
    success: true,
    data: { response }
  });
});

// @desc    Delete response
// @route   DELETE /api/responses/:id
// @access  Private (Admin or Response Owner - if allowed by survey settings)
const deleteResponse = asyncHandler(async (req, res) => {
  const response = await Response.findById(req.params.id).populate('survey');

  if (!response) {
    return res.status(404).json({
      success: false,
      message: 'Response not found'
    });
  }

  // Check permissions
  const isOwner = response.respondent && response.respondent.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this response'
    });
  }

  // Check if deletion is allowed after survey completion
  if (response.survey.status === 'completed' && !isAdmin) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete response after survey completion'
    });
  }

  await Response.findByIdAndDelete(req.params.id);

  // Update survey analytics
  const surveyStats = await Response.getSurveyStats(response.survey._id);
  await Survey.findByIdAndUpdate(response.survey._id, {
    'analytics.totalResponses': surveyStats.totalResponses,
    'analytics.completionRate': surveyStats.completionRate,
    'analytics.averageCompletionTime': surveyStats.averageCompletionTime,
    'analytics.sentimentScore': surveyStats.averageSentiment
  });

  res.json({
    success: true,
    message: 'Response deleted successfully'
  });
});

// @desc    Get user's all responses
// @route   GET /api/responses/my-responses
// @access  Private
const getMyResponses = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;

  const query = { respondent: req.user.id };
  
  if (status) {
    query.status = status;
  }

  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { createdAt: -1 },
    populate: {
      path: 'survey',
      select: 'title description category createdBy',
      populate: {
        path: 'createdBy',
        select: 'firstName lastName'
      }
    }
  };

  const responses = await Response.paginate(query, options);

  res.json({
    success: true,
    data: {
      responses: responses.docs,
      pagination: {
        currentPage: responses.page,
        totalPages: responses.totalPages,
        totalItems: responses.totalDocs,
        hasNext: responses.hasNextPage,
        hasPrev: responses.hasPrevPage
      }
    }
  });
});

module.exports = {
  submitResponse,
  saveDraft,
  getMyResponse,
  getSurveyResponses,
  getResponse,
  deleteResponse,
  getMyResponses
};