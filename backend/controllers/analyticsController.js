const Survey = require('../models/Survey');
const Response = require('../models/Response');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/validation');

// @desc    Get dashboard analytics
// @route   GET /api/analytics/dashboard
// @access  Private (HR Manager, Executive, Admin)
const getDashboardAnalytics = asyncHandler(async (req, res) => {
  // Overall statistics
  const totalSurveys = await Survey.countDocuments();
  const activeSurveys = await Survey.countDocuments({ status: 'active' });
  const totalResponses = await Response.countDocuments({ status: 'completed' });
  const totalUsers = await User.countDocuments({ isActive: true });

  // Recent surveys
  const recentSurveys = await Survey.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('createdBy', 'firstName lastName')
    .select('title status analytics.totalResponses analytics.sentimentScore createdAt');

  // Survey completion rates
  const completionRates = await Survey.aggregate([
    {
      $match: { status: { $in: ['active', 'completed'] } }
    },
    {
      $project: {
        title: 1,
        totalResponses: '$analytics.totalResponses',
        completionRate: '$analytics.completionRate',
        sentimentScore: '$analytics.sentimentScore'
      }
    },
    { $sort: { completionRate: -1 } },
    { $limit: 10 }
  ]);

  // Department-wise engagement
  const departmentEngagement = await Response.aggregate([
    {
      $match: { status: 'completed' }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'respondent',
        foreignField: '_id',
        as: 'user'
      }
    },
    {
      $unwind: '$user'
    },
    {
      $group: {
        _id: '$user.department',
        responseCount: { $sum: 1 },
        avgSentiment: { $avg: '$sentimentAnalysis.score' },
        avgCompletionTime: { $avg: '$completionTime' }
      }
    },
    {
      $sort: { responseCount: -1 }
    }
  ]);

  // Monthly response trends
  const monthlyTrends = await Response.aggregate([
    {
      $match: {
        status: 'completed',
        createdAt: { $gte: new Date(Date.now() - 12 * 30 * 24 * 60 * 60 * 1000) } // Last 12 months
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        responseCount: { $sum: 1 },
        avgSentiment: { $avg: '$sentimentAnalysis.score' }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1 }
    }
  ]);

  // Top performing surveys
  const topSurveys = await Survey.find({ status: { $in: ['active', 'completed'] } })
    .sort({ 'analytics.totalResponses': -1, 'analytics.sentimentScore': -1 })
    .limit(5)
    .populate('createdBy', 'firstName lastName')
    .select('title analytics category createdAt');

  // Sentiment analysis summary
  const sentimentSummary = await Response.aggregate([
    {
      $match: { status: 'completed' }
    },
    {
      $group: {
        _id: null,
        avgSentiment: { $avg: '$sentimentAnalysis.score' },
        positiveCount: {
          $sum: {
            $cond: [{ $gt: ['$sentimentAnalysis.score', 0.1] }, 1, 0]
          }
        },
        neutralCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gte: ['$sentimentAnalysis.score', -0.1] },
                  { $lte: ['$sentimentAnalysis.score', 0.1] }
                ]
              },
              1,
              0
            ]
          }
        },
        negativeCount: {
          $sum: {
            $cond: [{ $lt: ['$sentimentAnalysis.score', -0.1] }, 1, 0]
          }
        },
        totalResponses: { $sum: 1 }
      }
    }
  ]);

  res.json({
    success: true,
    data: {
      overview: {
        totalSurveys,
        activeSurveys,
        totalResponses,
        totalUsers,
        avgResponseRate: totalSurveys > 0 ? Math.round((totalResponses / totalSurveys) * 100) / 100 : 0
      },
      recentSurveys,
      completionRates,
      departmentEngagement,
      monthlyTrends,
      topSurveys,
      sentimentSummary: sentimentSummary[0] || {
        avgSentiment: 0,
        positiveCount: 0,
        neutralCount: 0,
        negativeCount: 0,
        totalResponses: 0
      }
    }
  });
});

// @desc    Get survey-specific analytics
// @route   GET /api/analytics/survey/:id
// @access  Private (HR Manager, Executive, Admin)
const getSurveyAnalytics = asyncHandler(async (req, res) => {
  const { id: surveyId } = req.params;

  // Check if survey exists
  const survey = await Survey.findById(surveyId).populate('createdBy', 'firstName lastName');
  if (!survey) {
    return res.status(404).json({
      success: false,
      message: 'Survey not found'
    });
  }

  // Check permissions
  if (req.user.role === 'hr_manager' && survey.createdBy._id.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to view these analytics'
    });
  }

  // Basic survey statistics
  const totalResponses = await Response.countDocuments({ survey: surveyId, status: 'completed' });
  const inProgressResponses = await Response.countDocuments({ survey: surveyId, status: 'in_progress' });
  const abandonedResponses = await Response.countDocuments({ survey: surveyId, status: 'abandoned' });

  // Response time analysis
  const responseTimeStats = await Response.aggregate([
    { $match: { survey: survey._id, status: 'completed' } },
    {
      $group: {
        _id: null,
        avgCompletionTime: { $avg: '$completionTime' },
        minCompletionTime: { $min: '$completionTime' },
        maxCompletionTime: { $max: '$completionTime' }
      }
    }
  ]);

  // Daily response trends
  const dailyTrends = await Response.aggregate([
    {
      $match: { survey: survey._id, status: 'completed' }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        responseCount: { $sum: 1 },
        avgSentiment: { $avg: '$sentimentAnalysis.score' }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
    }
  ]);

  // Question-wise analysis
  const questionAnalysis = [];
  for (const question of survey.questions) {
    const questionResponses = await Response.aggregate([
      { $match: { survey: survey._id, status: 'completed' } },
      { $unwind: '$answers' },
      { $match: { 'answers.questionId': question.id } },
      {
        $group: {
          _id: '$answers.value',
          count: { $sum: 1 },
          percentage: { $multiply: [{ $divide: ['$count', totalResponses] }, 100] }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // For rating/scale questions, calculate average
    let avgRating = null;
    if (question.type === 'rating' || question.type === 'scale') {
      const ratingStats = await Response.aggregate([
        { $match: { survey: survey._id, status: 'completed' } },
        { $unwind: '$answers' },
        { $match: { 'answers.questionId': question.id, 'answers.numericValue': { $exists: true } } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$answers.numericValue' },
            minRating: { $min: '$answers.numericValue' },
            maxRating: { $max: '$answers.numericValue' }
          }
        }
      ]);
      avgRating = ratingStats[0] || { avgRating: 0, minRating: 0, maxRating: 0 };
    }

    questionAnalysis.push({
      questionId: question.id,
      question: question.question,
      type: question.type,
      responses: questionResponses,
      avgRating,
      responseCount: totalResponses
    });
  }

  // Sentiment analysis by question
  const sentimentByQuestion = await Response.aggregate([
    { $match: { survey: survey._id, status: 'completed' } },
    { $unwind: '$answers' },
    {
      $match: {
        'answers.questionType': { $in: ['text', 'textarea'] },
        'answers.textValue': { $exists: true, $ne: '' }
      }
    },
    {
      $lookup: {
        from: 'responses',
        localField: '_id',
        foreignField: '_id',
        as: 'response'
      }
    },
    { $unwind: '$response' },
    {
      $group: {
        _id: '$answers.questionId',
        avgSentiment: { $avg: '$response.sentimentAnalysis.score' },
        responseCount: { $sum: 1 }
      }
    }
  ]);

  // Department/role-wise breakdown
  const demographicBreakdown = await Response.aggregate([
    { $match: { survey: survey._id, status: 'completed', respondent: { $exists: true } } },
    {
      $lookup: {
        from: 'users',
        localField: 'respondent',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    {
      $group: {
        _id: {
          department: '$user.department',
          role: '$user.role'
        },
        responseCount: { $sum: 1 },
        avgSentiment: { $avg: '$sentimentAnalysis.score' },
        avgCompletionTime: { $avg: '$completionTime' }
      }
    }
  ]);

  res.json({
    success: true,
    data: {
      survey: {
        id: survey._id,
        title: survey.title,
        description: survey.description,
        status: survey.status,
        createdBy: survey.createdBy,
        createdAt: survey.createdAt
      },
      statistics: {
        totalResponses,
        inProgressResponses,
        abandonedResponses,
        completionRate: survey.analytics.completionRate,
        averageCompletionTime: responseTimeStats[0]?.avgCompletionTime || 0,
        sentimentScore: survey.analytics.sentimentScore
      },
      trends: {
        daily: dailyTrends
      },
      questionAnalysis,
      sentimentByQuestion,
      demographicBreakdown,
      responseTimeStats: responseTimeStats[0] || {
        avgCompletionTime: 0,
        minCompletionTime: 0,
        maxCompletionTime: 0
      }
    }
  });
});

// @desc    Get sentiment analysis overview
// @route   GET /api/analytics/sentiment
// @access  Private (HR Manager, Executive, Admin)
const getSentimentAnalysis = asyncHandler(async (req, res) => {
  const { timeRange = '30d', surveyId, department } = req.query;

  // Calculate date range
  let dateFilter = {};
  if (timeRange) {
    const daysBack = parseInt(timeRange.replace('d', '')) || 30;
    dateFilter.createdAt = { $gte: new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000) };
  }

  // Build match query
  const matchQuery = { status: 'completed', ...dateFilter };
  if (surveyId) {
    matchQuery.survey = surveyId;
  }

  // Overall sentiment trends
  const sentimentTrends = await Response.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        avgSentiment: { $avg: '$sentimentAnalysis.score' },
        responseCount: { $sum: 1 },
        positiveCount: {
          $sum: { $cond: [{ $gt: ['$sentimentAnalysis.score', 0.1] }, 1, 0] }
        },
        negativeCount: {
          $sum: { $cond: [{ $lt: ['$sentimentAnalysis.score', -0.1] }, 1, 0] }
        }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
  ]);

  // Sentiment by department
  let departmentSentiment = [];
  if (!department) {
    departmentSentiment = await Response.aggregate([
      { $match: { ...matchQuery, respondent: { $exists: true } } },
      {
        $lookup: {
          from: 'users',
          localField: 'respondent',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $group: {
          _id: '$user.department',
          avgSentiment: { $avg: '$sentimentAnalysis.score' },
          responseCount: { $sum: 1 },
          positiveCount: {
            $sum: { $cond: [{ $gt: ['$sentimentAnalysis.score', 0.1] }, 1, 0] }
          },
          negativeCount: {
            $sum: { $cond: [{ $lt: ['$sentimentAnalysis.score', -0.1] }, 1, 0] }
          }
        }
      },
      { $sort: { avgSentiment: -1 } }
    ]);
  } else {
    // Filter by specific department
    const deptFilter = { ...matchQuery, respondent: { $exists: true } };
    departmentSentiment = await Response.aggregate([
      { $match: deptFilter },
      {
        $lookup: {
          from: 'users',
          localField: 'respondent',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      { $match: { 'user.department': department } },
      {
        $group: {
          _id: '$user.department',
          avgSentiment: { $avg: '$sentimentAnalysis.score' },
          responseCount: { $sum: 1 },
          positiveCount: {
            $sum: { $cond: [{ $gt: ['$sentimentAnalysis.score', 0.1] }, 1, 0] }
          },
          negativeCount: {
            $sum: { $cond: [{ $lt: ['$sentimentAnalysis.score', -0.1] }, 1, 0] }
          }
        }
      }
    ]);
  }

  // Top positive and negative feedback
  const topPositiveFeedback = await Response.find(matchQuery)
    .sort({ 'sentimentAnalysis.score': -1 })
    .limit(5)
    .populate('survey', 'title')
    .populate('respondent', 'firstName lastName department')
    .select('sentimentAnalysis answers createdAt');

  const topNegativeFeedback = await Response.find(matchQuery)
    .sort({ 'sentimentAnalysis.score': 1 })
    .limit(5)
    .populate('survey', 'title')
    .populate('respondent', 'firstName lastName department')
    .select('sentimentAnalysis answers createdAt');

  // Common keywords in positive vs negative feedback
  const keywordAnalysis = await Response.aggregate([
    { $match: matchQuery },
    {
      $project: {
        keywords: '$sentimentAnalysis.keywords',
        sentiment: '$sentimentAnalysis.score',
        isPositive: { $gt: ['$sentimentAnalysis.score', 0.1] },
        isNegative: { $lt: ['$sentimentAnalysis.score', -0.1] }
      }
    },
    { $unwind: '$keywords' },
    {
      $group: {
        _id: {
          keyword: '$keywords',
          sentiment: {
            $cond: {
              if: '$isPositive',
              then: 'positive',
              else: { $cond: { if: '$isNegative', then: 'negative', else: 'neutral' } }
            }
          }
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 20 }
  ]);

  res.json({
    success: true,
    data: {
      timeRange,
      sentimentTrends,
      departmentSentiment,
      topPositiveFeedback,
      topNegativeFeedback,
      keywordAnalysis,
      summary: {
        totalResponses: sentimentTrends.reduce((sum, day) => sum + day.responseCount, 0),
        avgSentiment: sentimentTrends.length > 0 
          ? sentimentTrends.reduce((sum, day) => sum + day.avgSentiment, 0) / sentimentTrends.length 
          : 0,
        totalPositive: sentimentTrends.reduce((sum, day) => sum + day.positiveCount, 0),
        totalNegative: sentimentTrends.reduce((sum, day) => sum + day.negativeCount, 0)
      }
    }
  });
});

module.exports = {
  getDashboardAnalytics,
  getSurveyAnalytics,
  getSentimentAnalysis
};