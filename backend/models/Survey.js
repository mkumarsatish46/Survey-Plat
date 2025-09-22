const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const questionSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['text', 'textarea', 'radio', 'checkbox', 'select', 'rating', 'scale', 'date'],
    required: true
  },
  question: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  required: {
    type: Boolean,
    default: false
  },
  options: [{
    value: String,
    label: String
  }], // For radio, checkbox, select questions
  validation: {
    min: Number,
    max: Number,
    minLength: Number,
    maxLength: Number,
    pattern: String
  },
  order: {
    type: Number,
    default: 0
  }
});

const surveySchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Survey title is required'],
    trim: true,
    maxLength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Survey description is required'],
    trim: true,
    maxLength: [1000, 'Description cannot exceed 1000 characters']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'completed', 'archived'],
    default: 'draft'
  },
  category: {
    type: String,
    enum: ['satisfaction', 'engagement', 'feedback', 'assessment', 'evaluation', 'other'],
    required: true
  },
  targetAudience: {
    departments: [String],
    roles: [String],
    specificUsers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    includeAll: {
      type: Boolean,
      default: false
    }
  },
  questions: [questionSchema],
  settings: {
    anonymous: {
      type: Boolean,
      default: false
    },
    allowMultipleResponses: {
      type: Boolean,
      default: false
    },
    showProgressBar: {
      type: Boolean,
      default: true
    },
    shuffleQuestions: {
      type: Boolean,
      default: false
    },
    requireLogin: {
      type: Boolean,
      default: true
    }
  },
  schedule: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    timeZone: {
      type: String,
      default: 'UTC'
    }
  },
  notifications: {
    sendReminders: {
      type: Boolean,
      default: true
    },
    reminderFrequency: {
      type: String,
      enum: ['daily', 'weekly', 'biweekly'],
      default: 'weekly'
    },
    notifyOnCompletion: {
      type: Boolean,
      default: true
    }
  },
  analytics: {
    totalResponses: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    },
    averageCompletionTime: {
      type: Number, // in minutes
      default: 0
    },
    sentimentScore: {
      type: Number,
      min: -1,
      max: 1,
      default: 0
    }
  },
  tags: [String]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
surveySchema.index({ createdBy: 1 });
surveySchema.index({ status: 1 });
surveySchema.index({ category: 1 });
surveySchema.index({ 'schedule.startDate': 1, 'schedule.endDate': 1 });
surveySchema.index({ tags: 1 });

// Virtual for response rate
surveySchema.virtual('responseRate').get(function() {
  if (!this.analytics.totalResponses || !this.targetAudience) return 0;
  // This would need to be calculated based on actual target audience size
  return Math.round((this.analytics.totalResponses / 100) * 100); // Placeholder calculation
});

// Pre-save middleware to update analytics
surveySchema.pre('save', function(next) {
  if (this.isModified('questions')) {
    // Ensure question IDs are unique and properly ordered
    this.questions.forEach((question, index) => {
      if (!question.id) {
        question.id = `q_${Date.now()}_${index}`;
      }
      question.order = index;
    });
  }
  next();
});

// Method to check if survey is active
surveySchema.methods.isActive = function() {
  const now = new Date();
  return this.status === 'active' && 
         this.schedule.startDate <= now && 
         this.schedule.endDate >= now;
};

// Method to get eligible users (simplified)
surveySchema.methods.getEligibleUsers = async function() {
  const User = mongoose.model('User');
  let query = { isActive: true };
  
  if (!this.targetAudience.includeAll) {
    const conditions = [];
    
    if (this.targetAudience.departments.length > 0) {
      conditions.push({ department: { $in: this.targetAudience.departments } });
    }
    
    if (this.targetAudience.roles.length > 0) {
      conditions.push({ role: { $in: this.targetAudience.roles } });
    }
    
    if (this.targetAudience.specificUsers.length > 0) {
      conditions.push({ _id: { $in: this.targetAudience.specificUsers } });
    }
    
    if (conditions.length > 0) {
      query.$or = conditions;
    }
  }
  
  return await User.find(query).select('-password');
};

// Add pagination plugin
surveySchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Survey', surveySchema);