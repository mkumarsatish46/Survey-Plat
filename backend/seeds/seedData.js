const mongoose = require('mongoose');
const User = require('../models/User');
const Survey = require('../models/Survey');
const Response = require('../models/Response');
require('dotenv').config();

// Sample users data
const sampleUsers = [
  {
    firstName: 'John',
    lastName: 'Smith',
    email: 'admin@company.com',
    password: 'Admin123!',
    role: 'admin',
    department: 'IT',
    position: 'System Administrator',
    employeeId: 'EMP001',
    isActive: true,
    dateOfJoining: new Date('2020-01-15')
  },
  {
    firstName: 'Sarah',
    lastName: 'Johnson',
    email: 'hr@company.com',
    password: 'HR123!',
    role: 'hr_manager',
    department: 'Human Resources',
    position: 'HR Manager',
    employeeId: 'EMP002',
    isActive: true,
    dateOfJoining: new Date('2020-03-01')
  },
  {
    firstName: 'Michael',
    lastName: 'Davis',
    email: 'exec@company.com',
    password: 'Exec123!',
    role: 'executive',
    department: 'Management',
    position: 'CEO',
    employeeId: 'EMP003',
    isActive: true,
    dateOfJoining: new Date('2019-01-01')
  },
  {
    firstName: 'Emily',
    lastName: 'Wilson',
    email: 'emily@company.com',
    password: 'Employee123!',
    role: 'employee',
    department: 'Marketing',
    position: 'Marketing Specialist',
    employeeId: 'EMP004',
    isActive: true,
    dateOfJoining: new Date('2021-06-15')
  },
  {
    firstName: 'David',
    lastName: 'Brown',
    email: 'david@company.com',
    password: 'Employee123!',
    role: 'employee',
    department: 'Engineering',
    position: 'Software Developer',
    employeeId: 'EMP005',
    isActive: true,
    dateOfJoining: new Date('2021-09-01')
  },
  {
    firstName: 'Lisa',
    lastName: 'Garcia',
    email: 'lisa@company.com',
    password: 'Employee123!',
    role: 'employee',
    department: 'Sales',
    position: 'Sales Representative',
    employeeId: 'EMP006',
    isActive: true,
    dateOfJoining: new Date('2022-01-10')
  },
  {
    firstName: 'Robert',
    lastName: 'Martinez',
    email: 'robert@company.com',
    password: 'Employee123!',
    role: 'employee',
    department: 'Finance',
    position: 'Financial Analyst',
    employeeId: 'EMP007',
    isActive: true,
    dateOfJoining: new Date('2022-04-01')
  },
  {
    firstName: 'Jessica',
    lastName: 'Rodriguez',
    email: 'jessica@company.com',
    password: 'Employee123!',
    role: 'employee',
    department: 'Engineering',
    position: 'UX Designer',
    employeeId: 'EMP008',
    isActive: true,
    dateOfJoining: new Date('2022-08-15')
  }
];

// Sample surveys data
const getSampleSurveys = (users) => {
  const hrManager = users.find(u => u.role === 'hr_manager');
  
  return [
    {
      title: 'Q2 Employee Satisfaction Survey',
      description: 'Help us understand your experience and satisfaction with your current role and work environment.',
      category: 'satisfaction',
      status: 'active',
      createdBy: hrManager._id,
      targetAudience: {
        includeAll: true,
        departments: [],
        roles: [],
        specificUsers: []
      },
      questions: [
        {
          id: 'q1',
          type: 'rating',
          question: 'How satisfied are you with your current role?',
          description: 'Please rate your overall satisfaction on a scale of 1-5',
          required: true,
          options: [
            { value: '1', label: 'Very Dissatisfied' },
            { value: '2', label: 'Dissatisfied' },
            { value: '3', label: 'Neutral' },
            { value: '4', label: 'Satisfied' },
            { value: '5', label: 'Very Satisfied' }
          ],
          order: 0
        },
        {
          id: 'q2',
          type: 'textarea',
          question: 'What aspects of your job do you enjoy most?',
          description: 'Please provide detailed feedback',
          required: true,
          validation: { minLength: 10, maxLength: 500 },
          order: 1
        },
        {
          id: 'q3',
          type: 'checkbox',
          question: 'Which areas would you like to see improved?',
          required: false,
          options: [
            { value: 'communication', label: 'Communication' },
            { value: 'work_life_balance', label: 'Work-life balance' },
            { value: 'career_development', label: 'Career development' },
            { value: 'compensation', label: 'Compensation' },
            { value: 'workplace_culture', label: 'Workplace culture' },
            { value: 'management', label: 'Management' }
          ],
          order: 2
        },
        {
          id: 'q4',
          type: 'rating',
          question: 'How likely are you to recommend this company as a great place to work?',
          description: 'Net Promoter Score (1-10)',
          required: true,
          options: [
            { value: '1', label: '1 - Very Unlikely' },
            { value: '2', label: '2' },
            { value: '3', label: '3' },
            { value: '4', label: '4' },
            { value: '5', label: '5' },
            { value: '6', label: '6' },
            { value: '7', label: '7' },
            { value: '8', label: '8' },
            { value: '9', label: '9' },
            { value: '10', label: '10 - Very Likely' }
          ],
          order: 3
        }
      ],
      settings: {
        anonymous: false,
        allowMultipleResponses: false,
        showProgressBar: true,
        shuffleQuestions: false,
        requireLogin: true
      },
      schedule: {
        startDate: new Date('2023-06-01'),
        endDate: new Date('2023-06-30'),
        timeZone: 'UTC'
      },
      notifications: {
        sendReminders: true,
        reminderFrequency: 'weekly',
        notifyOnCompletion: true
      },
      tags: ['satisfaction', 'quarterly', 'company-wide']
    },
    {
      title: 'Work-Life Balance Assessment',
      description: 'Evaluate the balance between your professional and personal life.',
      category: 'assessment',
      status: 'completed',
      createdBy: hrManager._id,
      targetAudience: {
        includeAll: true,
        departments: [],
        roles: [],
        specificUsers: []
      },
      questions: [
        {
          id: 'q1',
          type: 'scale',
          question: 'How would you rate your current work-life balance?',
          required: true,
          validation: { min: 1, max: 10 },
          order: 0
        },
        {
          id: 'q2',
          type: 'radio',
          question: 'How many hours do you typically work per week?',
          required: true,
          options: [
            { value: 'under_40', label: 'Under 40 hours' },
            { value: '40_45', label: '40-45 hours' },
            { value: '45_50', label: '45-50 hours' },
            { value: '50_55', label: '50-55 hours' },
            { value: 'over_55', label: 'Over 55 hours' }
          ],
          order: 1
        },
        {
          id: 'q3',
          type: 'textarea',
          question: 'What changes would help improve your work-life balance?',
          required: false,
          validation: { maxLength: 300 },
          order: 2
        }
      ],
      settings: {
        anonymous: false,
        allowMultipleResponses: false,
        showProgressBar: true,
        shuffleQuestions: false,
        requireLogin: true
      },
      schedule: {
        startDate: new Date('2023-05-01'),
        endDate: new Date('2023-05-31'),
        timeZone: 'UTC'
      },
      notifications: {
        sendReminders: true,
        reminderFrequency: 'weekly',
        notifyOnCompletion: true
      },
      tags: ['work-life-balance', 'assessment']
    },
    {
      title: 'Remote Work Technology Feedback',
      description: 'Evaluate the effectiveness of our current remote work tools and technologies.',
      category: 'feedback',
      status: 'active',
      createdBy: hrManager._id,
      targetAudience: {
        includeAll: false,
        departments: ['Engineering', 'Marketing', 'Sales'],
        roles: ['employee'],
        specificUsers: []
      },
      questions: [
        {
          id: 'q1',
          type: 'rating',
          question: 'How effective are our current collaboration tools?',
          required: true,
          options: [
            { value: '1', label: 'Very Poor' },
            { value: '2', label: 'Poor' },
            { value: '3', label: 'Average' },
            { value: '4', label: 'Good' },
            { value: '5', label: 'Excellent' }
          ],
          order: 0
        },
        {
          id: 'q2',
          type: 'checkbox',
          question: 'Which tools do you use most frequently?',
          required: true,
          options: [
            { value: 'slack', label: 'Slack' },
            { value: 'zoom', label: 'Zoom' },
            { value: 'teams', label: 'Microsoft Teams' },
            { value: 'jira', label: 'Jira' },
            { value: 'confluence', label: 'Confluence' },
            { value: 'github', label: 'GitHub' }
          ],
          order: 1
        }
      ],
      settings: {
        anonymous: false,
        allowMultipleResponses: false,
        showProgressBar: true,
        shuffleQuestions: false,
        requireLogin: true
      },
      schedule: {
        startDate: new Date('2023-06-15'),
        endDate: new Date('2023-07-15'),
        timeZone: 'UTC'
      },
      notifications: {
        sendReminders: true,
        reminderFrequency: 'weekly',
        notifyOnCompletion: true
      },
      tags: ['technology', 'remote-work', 'feedback']
    }
  ];
};

// Sample responses data
const getSampleResponses = (users, surveys) => {
  const employees = users.filter(u => u.role === 'employee');
  const responses = [];

  // Generate responses for the satisfaction survey
  const satisfactionSurvey = surveys.find(s => s.title.includes('Satisfaction'));
  employees.forEach((employee, index) => {
    if (index < 4) { // Only some employees have responded
      responses.push({
        survey: satisfactionSurvey._id,
        respondent: employee._id,
        status: 'completed',
        answers: [
          {
            questionId: 'q1',
            questionType: 'rating',
            value: (3 + index).toString(),
            numericValue: 3 + index
          },
          {
            questionId: 'q2',
            questionType: 'textarea',
            value: index % 2 === 0 
              ? 'I really enjoy the collaborative environment and the challenging projects that help me grow professionally.'
              : 'The flexible working hours and supportive team make this a great place to work.',
            textValue: index % 2 === 0 
              ? 'I really enjoy the collaborative environment and the challenging projects that help me grow professionally.'
              : 'The flexible working hours and supportive team make this a great place to work.'
          },
          {
            questionId: 'q3',
            questionType: 'checkbox',
            value: index % 2 === 0 
              ? ['communication', 'career_development']
              : ['work_life_balance', 'compensation'],
            arrayValue: index % 2 === 0 
              ? ['communication', 'career_development']
              : ['work_life_balance', 'compensation']
          },
          {
            questionId: 'q4',
            questionType: 'rating',
            value: (7 + index).toString(),
            numericValue: 7 + index
          }
        ],
        completedAt: new Date(Date.now() - (index * 24 * 60 * 60 * 1000)),
        completionTime: 8 + (index * 2),
        sentimentAnalysis: {
          score: index % 2 === 0 ? 0.3 : 0.6,
          magnitude: 0.4 + (index * 0.1),
          keywords: index % 2 === 0 
            ? ['collaborative', 'challenging', 'growth'] 
            : ['flexible', 'supportive', 'great']
        }
      });
    }
  });

  return responses;
};

const seedDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/survey_platform');
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await User.deleteMany({});
    await Survey.deleteMany({});
    await Response.deleteMany({});

    // Create users
    console.log('👥 Creating sample users...');
    const createdUsers = await User.create(sampleUsers);
    console.log(`✅ Created ${createdUsers.length} users`);

    // Create surveys
    console.log('📋 Creating sample surveys...');
    const surveyData = getSampleSurveys(createdUsers);
    const createdSurveys = await Survey.create(surveyData);
    console.log(`✅ Created ${createdSurveys.length} surveys`);

    // Create responses
    console.log('💬 Creating sample responses...');
    const responseData = getSampleResponses(createdUsers, createdSurveys);
    const createdResponses = await Response.create(responseData);
    console.log(`✅ Created ${createdResponses.length} responses`);

    // Update survey analytics
    console.log('📊 Updating survey analytics...');
    for (const survey of createdSurveys) {
      const stats = await Response.getSurveyStats(survey._id);
      await Survey.findByIdAndUpdate(survey._id, {
        'analytics.totalResponses': stats.totalResponses,
        'analytics.completionRate': stats.completionRate,
        'analytics.averageCompletionTime': stats.averageCompletionTime,
        'analytics.sentimentScore': stats.averageSentiment
      });
    }

    console.log('🎉 Sample data seeded successfully!');
    console.log('\n📝 Sample accounts:');
    console.log('Admin: admin@company.com / Admin123!');
    console.log('HR Manager: hr@company.com / HR123!');
    console.log('Executive: exec@company.com / Exec123!');
    console.log('Employee: emily@company.com / Employee123!');
    console.log('Employee: david@company.com / Employee123!');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('📴 Disconnected from MongoDB');
    process.exit(0);
  }
};

// Run seed function if called directly
if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };