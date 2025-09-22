const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const answerSchema = new mongoose.Schema({
  questionId: {
    type: String,
    required: true
  },
  questionType: {
    type: String,
    enum: ['text', 'textarea', 'radio', 'checkbox', 'select', 'rating', 'scale', 'date'],
    required: true
  },
  value: mongoose.Schema.Types.Mixed, // Can be string, number, array, etc.
  textValue: String, // For storing text responses
  numericValue: Number, // For ratings, scales
  arrayValue: [String], // For checkbox selections
  dateValue: Date, // For date responses
  skipped: {
    type: Boolean,
    default: false
  }
});

const responseSchema = new mongoose.Schema({
  survey: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Survey',
    required: true
  },
  respondent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: function() {
      return !this.isAnonymous;
    }
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  anonymousId: {
    type: String, // For tracking anonymous responses
    sparse: true
  },
  answers: [answerSchema],
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'abandoned'],
    default: 'in_progress'
  },
  completedAt: Date,
  startedAt: {
    type: Date,
    default: Date.now
  },
  completionTime: {
    type: Number, // in minutes
    default: 0
  },
  ipAddress: String,
  userAgent: String,
  deviceInfo: {
    browser: String,
    os: String,
    device: String
  },
  location: {
    country: String,
    city: String,
    timezone: String
  },
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comments: String
  },
  sentimentAnalysis: {
    score: {
      type: Number,
      min: -1,
      max: 1
    },
    magnitude: {
      type: Number,
      min: 0,
      max: 1
    },
    keywords: [String],
    topics: [String]
  },
  flags: {
    isIncomplete: {
      type: Boolean,
      default: false
    },
    hasSkippedQuestions: {
      type: Boolean,
      default: false
    },
    isSpam: {
      type: Boolean,
      default: false
    },
    needsReview: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
responseSchema.index({ survey: 1 });
responseSchema.index({ respondent: 1 });
responseSchema.index({ status: 1 });
responseSchema.index({ completedAt: 1 });
responseSchema.index({ anonymousId: 1 });

// Virtual for completion percentage
responseSchema.virtual('completionPercentage').get(function() {
  if (!this.answers || this.answers.length === 0) return 0;
  
  const completedAnswers = this.answers.filter(answer => !answer.skipped && answer.value != null);
  return Math.round((completedAnswers.length / this.answers.length) * 100);
});

// Virtual for response duration in human-readable format
responseSchema.virtual('durationFormatted').get(function() {
  if (!this.completionTime) return 'Not completed';
  
  const hours = Math.floor(this.completionTime / 60);
  const minutes = this.completionTime % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
});

// Pre-save middleware
responseSchema.pre('save', function(next) {
  // Calculate completion time if response is completed
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
    this.completionTime = Math.round((this.completedAt - this.startedAt) / (1000 * 60)); // in minutes
  }
  
  // Check if there are skipped questions
  this.flags.hasSkippedQuestions = this.answers.some(answer => answer.skipped);
  
  // Check if response is incomplete
  this.flags.isIncomplete = this.status !== 'completed';
  
  // Generate anonymous ID if anonymous response
  if (this.isAnonymous && !this.anonymousId) {
    this.anonymousId = `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  next();
});

// Method to calculate sentiment score (simplified)
responseSchema.methods.calculateSentiment = function() {
  // This is a simplified sentiment analysis
  // In production, you'd use a proper NLP service like Google Cloud Natural Language API
  let totalSentiment = 0;
  let textAnswers = 0;
  
  this.answers.forEach(answer => {
    if (answer.questionType === 'text' || answer.questionType === 'textarea') {
      if (answer.textValue) {
        // Simple keyword-based sentiment (replace with proper NLP)
        const positiveWords = ['good', 'great', 'excellent', 'satisfied', 'happy', 'love', 'amazing', 'wonderful'];
        const negativeWords = ['bad', 'terrible', 'awful', 'disappointed', 'hate', 'horrible', 'worst'];
        
        const text = answer.textValue.toLowerCase();
        let score = 0;
        
        positiveWords.forEach(word => {
          if (text.includes(word)) score += 0.1;
        });
        
        negativeWords.forEach(word => {
          if (text.includes(word)) score -= 0.1;
        });
        
        totalSentiment += score;
        textAnswers++;
      }
    } else if (answer.questionType === 'rating' || answer.questionType === 'scale') {
      // Normalize rating to sentiment score (-1 to 1)
      if (answer.numericValue) {
        const normalizedScore = (answer.numericValue - 3) / 2; // Assuming 1-5 scale
        totalSentiment += normalizedScore;
        textAnswers++;
      }
    }
  });
  
  const averageSentiment = textAnswers > 0 ? totalSentiment / textAnswers : 0;
  
  this.sentimentAnalysis.score = Math.max(-1, Math.min(1, averageSentiment));
  this.sentimentAnalysis.magnitude = Math.abs(averageSentiment);
  
  return this.sentimentAnalysis;
};

// Method to get answer by question ID
responseSchema.methods.getAnswerByQuestionId = function(questionId) {
  return this.answers.find(answer => answer.questionId === questionId);
};

// Static method to get survey statistics
responseSchema.statics.getSurveyStats = async function(surveyId) {
  const stats = await this.aggregate([
    { $match: { survey: new mongoose.Types.ObjectId(surveyId), status: 'completed' } },
    {
      $group: {
        _id: null,
        totalResponses: { $sum: 1 },
        averageCompletionTime: { $avg: '$completionTime' },
        averageSentiment: { $avg: '$sentimentAnalysis.score' },
        completionRate: {
          $avg: {
            $cond: [{ $eq: ['$status', 'completed'] }, 1, 0]
          }
        }
      }
    }
  ]);
  
  return stats[0] || {
    totalResponses: 0,
    averageCompletionTime: 0,
    averageSentiment: 0,
    completionRate: 0
  };
};

// Add pagination plugin
responseSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Response', responseSchema);