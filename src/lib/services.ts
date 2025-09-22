import apiClient from './api';
import { AuthResponse, User, Survey, Response, DashboardStats, SurveyAnalytics } from '../types/api';

// Auth API functions
export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    return apiClient.post('/auth/login', { email, password });
  },
  
  register: async (userData: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    department: string;
    position: string;
    role?: string;
  }): Promise<AuthResponse> => {
    return apiClient.post('/auth/register', userData);
  },
  
  getMe: async (): Promise<{ user: User }> => {
    return apiClient.get('/auth/me');
  },
  
  updateProfile: async (profileData: any): Promise<{ user: User }> => {
    return apiClient.put('/auth/profile', profileData);
  },
  
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    return apiClient.put('/auth/change-password', { currentPassword, newPassword });
  },
  
  logout: async (): Promise<{ message: string }> => {
    return apiClient.post('/auth/logout');
  }
};

// Survey API functions
export const surveyApi = {
  getAllSurveys: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
    search?: string;
  }) => {
    return apiClient.get('/surveys', { params });
  },
  
  getMySurveys: async (status?: string) => {
    return apiClient.get('/surveys/my-surveys', { params: { status } });
  },
  
  getSurvey: async (id: string) => {
    return apiClient.get(`/surveys/${id}`);
  },
  
  createSurvey: async (surveyData: any) => {
    return apiClient.post('/surveys', surveyData);
  },
  
  updateSurvey: async (id: string, surveyData: any) => {
    return apiClient.put(`/surveys/${id}`, surveyData);
  },
  
  deleteSurvey: async (id: string) => {
    return apiClient.delete(`/surveys/${id}`);
  },
  
  duplicateSurvey: async (id: string) => {
    return apiClient.post(`/surveys/${id}/duplicate`);
  }
};

// Response API functions
export const responseApi = {
  submitResponse: async (responseData: {
    surveyId: string;
    answers: any[];
    isAnonymous?: boolean;
  }) => {
    return apiClient.post('/responses', responseData);
  },
  
  saveDraft: async (draftData: {
    surveyId: string;
    answers: any[];
  }) => {
    return apiClient.post('/responses/draft', draftData);
  },
  
  getMyResponse: async (surveyId: string) => {
    return apiClient.get(`/responses/survey/${surveyId}/my-response`);
  },
  
  getMyResponses: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
  }) => {
    return apiClient.get('/responses/my-responses', { params });
  },
  
  getSurveyResponses: async (surveyId: string, params?: {
    page?: number;
    limit?: number;
    status?: string;
    includeAnonymous?: boolean;
  }) => {
    return apiClient.get(`/responses/survey/${surveyId}`, { params });
  }
};

// Analytics API functions
export const analyticsApi = {
  getDashboard: async () => {
    return apiClient.get('/analytics/dashboard');
  },
  
  getSurveyAnalytics: async (surveyId: string) => {
    return apiClient.get(`/analytics/survey/${surveyId}`);
  },
  
  getSentimentAnalysis: async (params?: {
    timeRange?: string;
    surveyId?: string;
    department?: string;
  }) => {
    return apiClient.get('/analytics/sentiment', { params });
  }
};

// User API functions
export const userApi = {
  getAllUsers: async (params?: {
    page?: number;
    limit?: number;
    role?: string;
    department?: string;
    search?: string;
    isActive?: boolean;
  }) => {
    return apiClient.get('/users', { params });
  },
  
  getUser: async (id: string) => {
    return apiClient.get(`/users/${id}`);
  },
  
  updateUser: async (id: string, userData: any) => {
    return apiClient.put(`/users/${id}`, userData);
  },
  
  deleteUser: async (id: string) => {
    return apiClient.delete(`/users/${id}`);
  },
  
  getDepartments: async () => {
    return apiClient.get('/users/departments');
  },
  
  getUserStats: async () => {
    return apiClient.get('/users/stats');
  }
};