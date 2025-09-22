// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'hr_manager' | 'executive' | 'employee';
  department: string;
  position: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  category: string;
  type: 'feedback' | 'evaluation' | 'poll' | 'assessment';
  questions: Question[];
  targetAudience: {
    roles: string[];
    departments: string[];
    specificUsers: string[];
  };
  settings: {
    isAnonymous: boolean;
    allowMultipleResponses: boolean;
    showProgressBar: boolean;
    shuffleQuestions: boolean;
  };
  schedule: {
    startDate: string;
    endDate: string;
    timezone: string;
  };
  status: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  responseCount: number;
}

export interface Question {
  id: string;
  type: 'multiple-choice' | 'single-choice' | 'text' | 'rating' | 'yes-no' | 'date' | 'number';
  question: string;
  description?: string;
  required: boolean;
  options?: string[];
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: string;
  };
  order: number;
}

export interface Response {
  id: string;
  surveyId: string;
  userId?: string;
  answers: Answer[];
  isAnonymous: boolean;
  status: 'draft' | 'submitted';
  sentiment?: 'positive' | 'neutral' | 'negative';
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Answer {
  questionId: string;
  value: string | number | boolean | string[];
  textValue?: string;
}

export interface DashboardStats {
  totalSurveys: number;
  activeSurveys: number;
  totalResponses: number;
  averageResponseRate: number;
  recentActivity: RecentActivity[];
  sentimentBreakdown: {
    positive: number;
    neutral: number;
    negative: number;
  };
  responsesByDepartment: {
    department: string;
    count: number;
  }[];
}

export interface RecentActivity {
  id: string;
  type: 'survey_created' | 'survey_completed' | 'response_submitted';
  message: string;
  timestamp: string;
  user: string;
}

export interface SurveyAnalytics {
  surveyId: string;
  title: string;
  totalResponses: number;
  responseRate: number;
  averageCompletionTime: number;
  questionAnalytics: QuestionAnalytics[];
  sentimentAnalysis: {
    positive: number;
    neutral: number;
    negative: number;
  };
  demographics: {
    byDepartment: { [key: string]: number };
    byRole: { [key: string]: number };
  };
}

export interface QuestionAnalytics {
  questionId: string;
  question: string;
  type: string;
  responses: number;
  skipRate: number;
  data: any; // Different structure based on question type
}