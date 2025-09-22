const Survey = require('../models/Survey');
const Response = require('../models/Response');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/validation');

// @desc    Get all surveys
// @route   GET /api/surveys
// @access  Private
const getSurveys = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    status,
    category,
    createdBy,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  // Build query
  const query = {};
  
  // Filter by status
  if (status) {
    query.status = status;
  }
  
  // Filter by category
  if (category) {
    query.category = category;
  }
  
  // Filter by creator (for HR managers to see their own surveys)
  if (createdBy || req.user.role === 'hr_manager') {
    query.createdBy = createdBy || req.user.id;
  }
  
  // Search in title and description
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  // For employees, only show active surveys they're eligible for
  if (req.user.role === 'employee') {
    query.status = 'active';
    query['schedule.startDate'] = { $lte: new Date() };
    query['schedule.endDate'] = { $gte: new Date() };
  }

  // Pagination
  const options = {
    page: parseInt(page),
    limit: parseInt(limit),
    sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 },
    populate: {
      path: 'createdBy',
      select: 'firstName lastName email role department'
    }
  };

  const surveys = await Survey.paginate(query, options);

  res.json({
    success: true,
    data: {
      surveys: surveys.docs,
      pagination: {
        currentPage: surveys.page,
        totalPages: surveys.totalPages,
        totalItems: surveys.totalDocs,
        hasNext: surveys.hasNextPage,
        hasPrev: surveys.hasPrevPage
      }
    }
  });
});

// @desc    Get single survey
// @route   GET /api/surveys/:id
// @access  Private
const getSurvey = asyncHandler(async (req, res) => {
  const survey = await Survey.findById(req.params.id)
    .populate('createdBy', 'firstName lastName email role department')
    .populate('targetAudience.specificUsers', 'firstName lastName email department');

  if (!survey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Check permissions
  if (req.user.role === 'employee' && !survey.isActive()) {
    return res.status(403).json({
      success: false,
      message: 'Survey is not available'
    });
  }

  // Get response statistics
  const responseStats = await Response.getSurveyStats(survey._id);
  
  res.json({
    success: true,
    data: {
      survey,
      stats: responseStats
    }
  });
});

// @desc    Create new survey
// @route   POST /api/surveys
// @access  Private (HR Manager, Executive, Admin)
const createSurvey = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    targetAudience,
    questions,
    settings,
    schedule,
    notifications,
    tags
  } = req.body;

  const survey = await Survey.create({
    title,
    description,
    category,
    targetAudience,
    questions,
    settings,
    schedule,
    notifications,
    tags,
    createdBy: req.user.id
  });

  await survey.populate('createdBy', 'firstName lastName email role department');

  res.status(201).json({
    success: true,
    message: 'Survey created successfully',
    data: { survey }
  });
});

// @desc    Update survey
// @route   PUT /api/surveys/:id
// @access  Private (HR Manager, Executive, Admin)
const updateSurvey = asyncHandler(async (req, res) => {
  let survey = await Survey.findById(req.params.id);

  if (!survey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Check ownership or admin privileges
  if (survey.createdBy.toString() !== req.user.id && !['admin', 'executive'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to update this survey'
    });
  }

  // Don't allow editing if survey has responses (except status changes)
  const hasResponses = await Response.countDocuments({ survey: survey._id });
  if (hasResponses > 0 && Object.keys(req.body).some(key => !['status', 'schedule.endDate'].includes(key))) {
    return res.status(400).json({
      success: false,
      message: 'Cannot edit survey content after responses have been submitted. You can only change status or extend end date.'
    });
  }

  survey = await Survey.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  ).populate('createdBy', 'firstName lastName email role department');

  res.json({
    success: true,
    message: 'Survey updated successfully',
    data: { survey }
  });
});

// @desc    Delete survey
// @route   DELETE /api/surveys/:id
// @access  Private (HR Manager, Executive, Admin)
const deleteSurvey = asyncHandler(async (req, res) => {
  const survey = await Survey.findById(req.params.id);

  if (!survey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Check ownership or admin privileges
  if (survey.createdBy.toString() !== req.user.id && !['admin', 'executive'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to delete this survey'
    });
  }

  // Check if survey has responses
  const hasResponses = await Response.countDocuments({ survey: survey._id });
  if (hasResponses > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete survey with existing responses. Archive it instead.'
    });
  }

  await Survey.findByIdAndDelete(req.params.id);

  res.json({
    success: true,
    message: 'Survey deleted successfully'
  });
});

// @desc    Get surveys for current user (employee view)
// @route   GET /api/surveys/my-surveys
// @access  Private (Employee)
const getMySurveys = asyncHandler(async (req, res) => {
  const { status = 'all' } = req.query;

  // Find surveys targeted to this user
  const query = {
    status: 'active',
    'schedule.startDate': { $lte: new Date() },
    'schedule.endDate': { $gte: new Date() },
    $or: [
      { 'targetAudience.includeAll': true },
      { 'targetAudience.departments': req.user.department },
      { 'targetAudience.roles': req.user.role },
      { 'targetAudience.specificUsers': req.user.id }
    ]
  };

  const surveys = await Survey.find(query)
    .populate('createdBy', 'firstName lastName email role department')
    .sort({ createdAt: -1 });

  // Get user's response status for each survey
  const surveyIds = surveys.map(survey => survey._id);
  const userResponses = await Response.find({
    survey: { $in: surveyIds },
    respondent: req.user.id
  }).select('survey status completedAt');

  // Map response status to surveys
  const surveysWithStatus = surveys.map(survey => {
    const response = userResponses.find(r => r.survey.toString() === survey._id.toString());
    return {
      ...survey.toObject(),
      userResponse: response ? {
        status: response.status,
        completedAt: response.completedAt
      } : null
    };
  });

  // Filter by status if requested
  let filteredSurveys = surveysWithStatus;
  if (status === 'pending') {
    filteredSurveys = surveysWithStatus.filter(s => !s.userResponse || s.userResponse.status !== 'completed');
  } else if (status === 'completed') {
    filteredSurveys = surveysWithStatus.filter(s => s.userResponse?.status === 'completed');
  }

  res.json({
    success: true,
    data: { surveys: filteredSurveys }
  });
});

// @desc    Duplicate survey
// @route   POST /api/surveys/:id/duplicate
// @access  Private (HR Manager, Executive, Admin)
const duplicateSurvey = asyncHandler(async (req, res) => {
  const originalSurvey = await Survey.findById(req.params.id);

  if (!originalSurvey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Create duplicate
  const duplicateData = originalSurvey.toObject();
  delete duplicateData._id;
  delete duplicateData.createdAt;
  delete duplicateData.updatedAt;
  delete duplicateData.__v;

  // Modify title and reset analytics
  duplicateData.title = `${duplicateData.title} (Copy)`;
  duplicateData.status = 'draft';
  duplicateData.createdBy = req.user.id;
  duplicateData.analytics = {
    totalResponses: 0,
    completionRate: 0,
    averageCompletionTime: 0,
    sentimentScore: 0
  };

  const duplicatedSurvey = await Survey.create(duplicateData);
  await duplicatedSurvey.populate('createdBy', 'firstName lastName email role department');

  res.status(201).json({
    success: true,
    message: 'Survey duplicated successfully',
    data: { survey: duplicatedSurvey }
  });
});

module.exports = {
  getSurveys,
  getSurvey,
  createSurvey,
  updateSurvey,
  deleteSurvey,
  getMySurveys,
  duplicateSurvey
};