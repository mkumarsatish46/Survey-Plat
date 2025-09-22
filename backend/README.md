# Survey Platform Backend

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/survey_platform
JWT_SECRET=your_super_secure_jwt_secret_key_here
FRONTEND_URL=http://localhost:5173
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_email_password
```

## Installation

```bash
npm install
```

## Running the Server

Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Surveys
- `GET /api/surveys` - Get all surveys
- `GET /api/surveys/:id` - Get survey by ID
- `POST /api/surveys` - Create new survey
- `PUT /api/surveys/:id` - Update survey
- `DELETE /api/surveys/:id` - Delete survey

### Responses
- `GET /api/responses/survey/:surveyId` - Get responses for a survey
- `POST /api/responses` - Submit survey response
- `GET /api/responses/user/:userId` - Get user's responses

### Analytics
- `GET /api/analytics/dashboard` - Get dashboard data
- `GET /api/analytics/survey/:id` - Get survey analytics
- `GET /api/analytics/sentiment` - Get sentiment analysis

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

## Database Schema

The application uses MongoDB with the following collections:
- **users**: User accounts and profiles
- **surveys**: Survey definitions and metadata
- **responses**: Individual survey responses
- **analytics**: Cached analytics data