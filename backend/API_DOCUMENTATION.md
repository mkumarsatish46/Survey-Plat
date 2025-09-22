# Survey Platform API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

The API uses JWT (JSON Web Token) authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Sample Accounts

| Role | Email | Password | Description |
|------|-------|----------|-------------|
| Admin | admin@company.com | Admin123! | Full system access |
| HR Manager | hr@company.com | HR123! | Can create/manage surveys |
| Executive | exec@company.com | Exec123! | Can view all analytics |
| Employee | emily@company.com | Employee123! | Can take surveys |
| Employee | david@company.com | Employee123! | Can take surveys |

## API Endpoints

### Authentication Endpoints

#### POST /api/auth/login
Login to the system and get JWT token.

**Request Body:**
```json
{
  "email": "admin@company.com",
  "password": "Admin123!"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "...",
      "firstName": "John",
      "lastName": "Smith",
      "email": "admin@company.com",
      "role": "admin",
      "department": "IT",
      "position": "System Administrator"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "..."
  }
}
```

#### POST /api/auth/register
Register a new user.

**Request Body:**
```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@company.com",
  "password": "Password123!",
  "department": "Marketing",
  "position": "Marketing Coordinator",
  "role": "employee"
}
```

#### GET /api/auth/me
Get current user profile (requires authentication).

---

### Survey Endpoints

#### GET /api/surveys
Get all surveys (filtered by user role).

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `status` (string): Filter by status (draft, active, paused, completed, archived)
- `category` (string): Filter by category
- `search` (string): Search in title/description

**Response:**
```json
{
  "success": true,
  "data": {
    "surveys": [...],
    "pagination": {
      "currentPage": 1,
      "totalPages": 2,
      "totalItems": 15,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

#### GET /api/surveys/:id
Get a specific survey by ID.

#### POST /api/surveys
Create a new survey (HR Manager, Executive, Admin only).

**Request Body:**
```json
{
  "title": "Employee Feedback Survey",
  "description": "We want to hear your thoughts on our company culture",
  "category": "feedback",
  "targetAudience": {
    "includeAll": true,
    "departments": [],
    "roles": [],
    "specificUsers": []
  },
  "questions": [
    {
      "id": "q1",
      "type": "rating",
      "question": "How satisfied are you with the company culture?",
      "required": true,
      "options": [
        {"value": "1", "label": "Very Dissatisfied"},
        {"value": "2", "label": "Dissatisfied"},
        {"value": "3", "label": "Neutral"},
        {"value": "4", "label": "Satisfied"},
        {"value": "5", "label": "Very Satisfied"}
      ]
    }
  ],
  "settings": {
    "anonymous": false,
    "allowMultipleResponses": false,
    "showProgressBar": true
  },
  "schedule": {
    "startDate": "2023-07-01T00:00:00.000Z",
    "endDate": "2023-07-31T23:59:59.000Z"
  }
}
```

#### GET /api/surveys/my-surveys
Get surveys assigned to the current user (Employee view).

---

### Response Endpoints

#### POST /api/responses
Submit a survey response.

**Request Body:**
```json
{
  "surveyId": "64a...",
  "answers": [
    {
      "questionId": "q1",
      "questionType": "rating",
      "value": "4"
    },
    {
      "questionId": "q2",
      "questionType": "textarea",
      "value": "I really enjoy working here. The team is supportive and the projects are interesting."
    }
  ],
  "isAnonymous": false
}
```

#### GET /api/responses/my-responses
Get current user's responses.

#### GET /api/responses/survey/:surveyId
Get all responses for a specific survey (HR Manager, Executive, Admin only).

---

### Analytics Endpoints

#### GET /api/analytics/dashboard
Get dashboard analytics overview (HR Manager, Executive, Admin only).

**Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalSurveys": 10,
      "activeSurveys": 3,
      "totalResponses": 156,
      "totalUsers": 25,
      "avgResponseRate": 15.6
    },
    "recentSurveys": [...],
    "departmentEngagement": [...],
    "sentimentSummary": {
      "avgSentiment": 0.45,
      "positiveCount": 89,
      "neutralCount": 45,
      "negativeCount": 22,
      "totalResponses": 156
    }
  }
}
```

#### GET /api/analytics/survey/:id
Get detailed analytics for a specific survey.

#### GET /api/analytics/sentiment
Get sentiment analysis overview.

**Query Parameters:**
- `timeRange` (string): Time range filter (e.g., "30d", "7d")
- `surveyId` (string): Filter by specific survey
- `department` (string): Filter by department

---

### User Management Endpoints

#### GET /api/users
Get all users (Admin only).

#### GET /api/users/departments
Get list of all departments.

#### GET /api/users/stats
Get user statistics (HR Manager, Executive, Admin only).

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email",
      "value": "invalid-email"
    }
  ]
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Rate Limiting

API requests are limited to 100 requests per 15-minute window per IP address.

## Testing the API

### 1. Login and Get Token

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@company.com",
    "password": "Admin123!"
  }'
```

### 2. Get Dashboard Analytics

```bash
curl -X GET http://localhost:5000/api/analytics/dashboard \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 3. Get All Surveys

```bash
curl -X GET http://localhost:5000/api/surveys \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 4. Submit Survey Response (as Employee)

First login as employee:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "emily@company.com",
    "password": "Employee123!"
  }'
```

Then submit response:
```bash
curl -X POST http://localhost:5000/api/responses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer EMPLOYEE_JWT_TOKEN" \
  -d '{
    "surveyId": "SURVEY_ID_HERE",
    "answers": [
      {
        "questionId": "q1",
        "questionType": "rating",
        "value": "5"
      }
    ]
  }'
```