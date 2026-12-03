const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Course = require('./models/Course');
const Lesson = require('./models/Lesson');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');
const Quiz = require('./models/Quiz');
const QuizResult = require('./models/QuizResult');
const Certificate = require('./models/Certificate');
const Announcement = require('./models/Announcement');
const { createStudyGuidePDF } = require('./utils/pdfGenerator');

const SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
];

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createCourseThumbnailSVG(filePath, { title, subtitle, c1, c2, badge }) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const safeTitle = escapeXml(title.slice(0, 34));
  const safeSub = escapeXml(subtitle.slice(0, 42));
  const safeBadge = escapeXml(badge);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="100%" stop-color="${c2}" />
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bg)" />
  <circle cx="690" cy="90" r="140" fill="#ffffff" fill-opacity="0.08" />
  <circle cx="120" cy="390" r="110" fill="#ffffff" fill-opacity="0.08" />
  <rect x="48" y="48" width="160" height="34" rx="17" fill="#ffffff" fill-opacity="0.2" />
  <text x="128" y="70" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle">${safeBadge}</text>
  <text x="48" y="210" font-family="Arial, sans-serif" font-size="36" font-weight="bold" fill="#ffffff">${safeTitle}</text>
  <text x="48" y="254" font-family="Arial, sans-serif" font-size="20" fill="#e2e8f0">${safeSub}</text>
  <rect x="48" y="348" width="220" height="42" rx="10" fill="#ffffff" fill-opacity="0.16" />
  <text x="158" y="375" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#ffffff" text-anchor="middle">SmartLearn Academy</text>
</svg>`;
  fs.writeFileSync(filePath, svg, 'utf8');
}

function daysAgoDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function seedDatabase({ force = false } = {}) {
  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Course.deleteMany({}),
      Lesson.deleteMany({}),
      Enrollment.deleteMany({}),
      Assignment.deleteMany({}),
      Submission.deleteMany({}),
      Quiz.deleteMany({}),
      QuizResult.deleteMany({}),
      Certificate.deleteMany({}),
      Announcement.deleteMany({}),
    ]);
  }

  const uploadsThumbDir = path.resolve(__dirname, '../uploads/thumbnails');
  const uploadsResDir = path.resolve(__dirname, '../uploads/resources');

  // Generate default thumbnail SVG + 6 custom course SVGs
  const thumbConfigs = [
    { file: 'default-course.svg', title: 'SmartLearn Course', subtitle: 'Interactive Online Learning', c1: '#2563eb', c2: '#7c3aed', badge: 'SMARTLEARN' },
    { file: 'course-fullstack.svg', title: 'Full-Stack Web Dev', subtitle: 'React, Node.js & MongoDB Mastery', c1: '#1d4ed8', c2: '#7c3aed', badge: 'WEB DEV' },
    { file: 'course-datascience.svg', title: 'Python & Data Science', subtitle: 'Analytics, Pandas & ML Foundations', c1: '#2563eb', c2: '#4f46e5', badge: 'DATA & AI' },
    { file: 'course-uiux.svg', title: 'Modern UI/UX Systems', subtitle: 'Design Thinking & Prototyping', c1: '#6d28d9', c2: '#2563eb', badge: 'UI/UX' },
    { file: 'course-cloud.svg', title: 'Cloud & Docker DevOps', subtitle: 'Containers, CI/CD & Scaling', c1: '#0284c7', c2: '#6d28d9', badge: 'DEVOPS' },
    { file: 'course-security.svg', title: 'Web App Cybersecurity', subtitle: 'OWASP Top 10 & Secure Auth', c1: '#1e3a8a', c2: '#7c3aed', badge: 'SECURITY' },
    { file: 'course-mobile.svg', title: 'React Native Mobile', subtitle: 'Cross-Platform iOS & Android', c1: '#3b82f6', c2: '#9333ea', badge: 'MOBILE' },
  ];

  for (const cfg of thumbConfigs) {
    createCourseThumbnailSVG(path.join(uploadsThumbDir, cfg.file), cfg);
  }

  // Generate real PDF study guides on disk
  const studyGuides = [
    {
      file: 'fullstack-architecture-guide.pdf',
      title: 'Full-Stack Architecture & REST API Cheatsheet',
      courseTitle: 'Full-Stack Web Development with React & Node.js',
      sections: [
        {
          heading: '1. Component-Driven UI Architecture',
          body: 'React applications scale best when organized into reusable presentational components, shared contexts for auth/theme state, and a dedicated API client layer using Axios interceptors.',
        },
        {
          heading: '2. RESTful API & Express Middleware Pipeline',
          body: 'Requests pass through security headers (Helmet), CORS validation, JSON body parsing, JWT authentication middleware, input validation, and centralized error handling.',
        },
        {
          heading: '3. MongoDB Data Modeling Best Practices',
          body: 'Use Mongoose schemas with explicit validation rules, compound unique indexes for enrollments and submissions, and lean queries for high-performance dashboard aggregations.',
        },
      ],
    },
    {
      file: 'python-data-handbook.pdf',
      title: 'Python Data Analysis & Visualization Handbook',
      courseTitle: 'Python for Data Science & Machine Learning',
      sections: [
        {
          heading: '1. Vectorized Operations with NumPy',
          body: 'NumPy ndarrays execute element-wise numerical computations in compiled C loops, providing orders-of-magnitude speedups over pure Python lists.',
        },
        {
          heading: '2. Data Cleaning with Pandas',
          body: 'Always inspect missing values, normalize column data types, and apply groupby aggregations before feeding features into predictive models.',
        },
      ],
    },
    {
      file: 'uiux-design-principles.pdf',
      title: 'Design Systems & Accessibility Reference',
      courseTitle: 'Modern UI/UX Design Systems with Tailwind',
      sections: [
        {
          heading: '1. Visual Hierarchy & Spacing Scales',
          body: 'Maintain consistent 4px/8px spacing grids, clear typographic contrast, and accessible color pairings across both light and dark themes.',
        },
        {
          heading: '2. Interactive States & Micro-animations',
          body: 'Every interactive button, form input, and navigation item should provide crisp hover, focus-visible, loading, and disabled states.',
        },
      ],
    },
    {
      file: 'cloud-devops-playbook.pdf',
      title: 'Docker & CI/CD Deployment Playbook',
      courseTitle: 'Cloud Architecture & Docker DevOps',
      sections: [
        {
          heading: '1. Multi-Stage Container Builds',
          body: 'Separate build dependencies from runtime images to produce lean, reproducible containers ready for cloud orchestration.',
        },
      ],
    },
    {
      file: 'cybersecurity-owasp-notes.pdf',
      title: 'OWASP Top 10 & JWT Security Notes',
      courseTitle: 'Practical Cybersecurity & Secure Auth',
      sections: [
        {
          heading: '1. Preventing Broken Access Control',
          body: 'Enforce role-based and resource-ownership checks on every protected API endpoint—never rely solely on client-side UI hiding.',
        },
      ],
    },
    {
      file: 'mobile-react-native-notes.pdf',
      title: 'Cross-Platform Mobile Performance Guide',
      courseTitle: 'React Native Mobile App Engineering',
      sections: [
        {
          heading: '1. Smooth 60fps Lists & Navigation',
          body: 'Optimize FlatList rendering with stable keys, memoized list items, and native stack transitions.',
        },
      ],
    },
  ];

  await Promise.all(
    studyGuides.map((g) => createStudyGuidePDF(path.join(uploadsResDir, g.file), g))
  );

  // 1. Users
  const admin = await User.create({
    name: 'Elena Vance',
    email: 'admin@smartlearn.edu',
    password: 'Admin@123',
    role: 'admin',
    headline: 'Platform Administrator & Academic Director',
    bio: 'Overseeing curriculum quality, faculty operations, and student success across SmartLearn.',
  });

  const instructor1 = await User.create({
    name: 'Dr. Sarah Chen',
    email: 'sarah.chen@smartlearn.edu',
    password: 'Instructor@123',
    role: 'instructor',
    headline: 'Principal Full-Stack Architect & Educator',
    bio: '12+ years building scalable web applications and mentoring software engineers worldwide.',
  });

  const instructor2 = await User.create({
    name: 'Marcus Reed',
    email: 'marcus.reed@smartlearn.edu',
    password: 'Instructor@123',
    role: 'instructor',
    headline: 'Lead Data Scientist & Cloud Systems Engineer',
    bio: 'Specializes in applied machine learning, cloud infrastructure, and modern product design.',
  });

  const student1 = await User.create({
    name: 'Alex Rivera',
    email: 'alex.rivera@smartlearn.edu',
    password: 'Student@123',
    role: 'student',
    headline: 'Full-Stack Developer Track',
    bio: 'Passionate computer science learner building real-world web and AI projects.',
  });

  const student2 = await User.create({
    name: 'Priya Patel',
    email: 'priya.patel@smartlearn.edu',
    password: 'Student@123',
    role: 'student',
    headline: 'Data Science & UI Engineering Enthusiast',
    bio: 'Exploring Python analytics, design systems, and cloud-native engineering.',
  });

  // 2. Categories
  const categories = await Category.insertMany([
    {
      name: 'Web Development',
      slug: 'web-development',
      description: 'Frontend, backend, REST APIs, and full-stack engineering.',
      icon: 'Code2',
      color: '#2563eb',
    },
    {
      name: 'Data Science & AI',
      slug: 'data-science-ai',
      description: 'Python analytics, machine learning, and visualization.',
      icon: 'Brain',
      color: '#7c3aed',
    },
    {
      name: 'UI/UX Design',
      slug: 'ui-ux-design',
      description: 'Design systems, prototyping, and responsive interfaces.',
      icon: 'Palette',
      color: '#6d28d9',
    },
    {
      name: 'Cloud & DevOps',
      slug: 'cloud-devops',
      description: 'Containers, CI/CD pipelines, and scalable infrastructure.',
      icon: 'Cloud',
      color: '#0284c7',
    },
    {
      name: 'Cybersecurity',
      slug: 'cybersecurity',
      description: 'Application security, authentication, and threat modeling.',
      icon: 'ShieldCheck',
      color: '#1d4ed8',
    },
    {
      name: 'Mobile Development',
      slug: 'mobile-development',
      description: 'Cross-platform mobile apps for iOS and Android.',
      icon: 'Smartphone',
      color: '#4f46e5',
    },
  ]);

  const [catWeb, catData, catDesign, catCloud, catSecurity, catMobile] = categories;

  // 3. Courses
  const courses = await Course.create([
    {
      title: 'Full-Stack Web Development with React & Node.js',
      description:
        'Master modern end-to-end web engineering from responsive React interfaces and Tailwind CSS to secure Express REST APIs, JWT authentication, and MongoDB database architecture.',
      thumbnail: '/uploads/thumbnails/course-fullstack.svg',
      instructor: instructor1._id,
      category: catWeb._id,
      difficulty: 'Intermediate',
      duration: '14 hours',
      tags: ['React', 'Node.js', 'Express', 'MongoDB'],
      enrollmentCount: 2,
      resources: [
        {
          title: 'Full-Stack Architecture & REST API Cheatsheet (PDF)',
          fileUrl: '/uploads/resources/fullstack-architecture-guide.pdf',
          fileType: 'PDF',
          fileSize: '420 KB',
        },
      ],
    },
    {
      title: 'Python for Data Science & Machine Learning',
      description:
        'Build practical analytical pipelines with Python, NumPy, Pandas, and scikit-learn. Clean real datasets, visualize insights, and train predictive models.',
      thumbnail: '/uploads/thumbnails/course-datascience.svg',
      instructor: instructor2._id,
      category: catData._id,
      difficulty: 'Beginner',
      duration: '12 hours',
      tags: ['Python', 'Pandas', 'Machine Learning'],
      enrollmentCount: 1,
      resources: [
        {
          title: 'Python Data Analysis & Visualization Handbook (PDF)',
          fileUrl: '/uploads/resources/python-data-handbook.pdf',
          fileType: 'PDF',
          fileSize: '380 KB',
        },
      ],
    },
    {
      title: 'Modern UI/UX Design Systems with Tailwind',
      description:
        'Design clean, accessible, high-converting user interfaces. Learn typography scales, color theory, dark mode theming, and reusable component libraries.',
      thumbnail: '/uploads/thumbnails/course-uiux.svg',
      instructor: instructor1._id,
      category: catDesign._id,
      difficulty: 'Beginner',
      duration: '8 hours',
      tags: ['UI/UX', 'Tailwind CSS', 'Design Systems'],
      enrollmentCount: 2,
      resources: [
        {
          title: 'Design Systems & Accessibility Reference (PDF)',
          fileUrl: '/uploads/resources/uiux-design-principles.pdf',
          fileType: 'PDF',
          fileSize: '310 KB',
        },
      ],
    },
    {
      title: 'Cloud Architecture & Docker DevOps',
      description:
        'Containerize full-stack applications with Docker, automate testing with CI/CD pipelines, and deploy resilient services to modern cloud providers.',
      thumbnail: '/uploads/thumbnails/course-cloud.svg',
      instructor: instructor2._id,
      category: catCloud._id,
      difficulty: 'Advanced',
      duration: '16 hours',
      tags: ['Docker', 'DevOps', 'CI/CD', 'Cloud'],
      enrollmentCount: 0,
      resources: [
        {
          title: 'Docker & CI/CD Deployment Playbook (PDF)',
          fileUrl: '/uploads/resources/cloud-devops-playbook.pdf',
          fileType: 'PDF',
          fileSize: '295 KB',
        },
      ],
    },
    {
      title: 'Practical Cybersecurity & Secure Auth',
      description:
        'Protect web applications against OWASP Top 10 vulnerabilities. Implement robust JWT authentication, bcrypt hashing, RBAC, and input sanitization.',
      thumbnail: '/uploads/thumbnails/course-security.svg',
      instructor: instructor1._id,
      category: catSecurity._id,
      difficulty: 'Intermediate',
      duration: '10 hours',
      tags: ['Cybersecurity', 'JWT', 'OWASP'],
      enrollmentCount: 0,
      resources: [
        {
          title: 'OWASP Top 10 & JWT Security Notes (PDF)',
          fileUrl: '/uploads/resources/cybersecurity-owasp-notes.pdf',
          fileType: 'PDF',
          fileSize: '275 KB',
        },
      ],
    },
    {
      title: 'React Native Mobile App Engineering',
      description:
        'Create native-quality iOS and Android apps from a single JavaScript codebase with smooth navigation, offline storage, and REST API integration.',
      thumbnail: '/uploads/thumbnails/course-mobile.svg',
      instructor: instructor2._id,
      category: catMobile._id,
      difficulty: 'Intermediate',
      duration: '11 hours',
      tags: ['React Native', 'Mobile', 'iOS', 'Android'],
      enrollmentCount: 0,
      resources: [
        {
          title: 'Cross-Platform Mobile Performance Guide (PDF)',
          fileUrl: '/uploads/resources/mobile-react-native-notes.pdf',
          fileType: 'PDF',
          fileSize: '260 KB',
        },
      ],
    },
  ]);

  const [courseFullstack, courseData, courseUiux, courseCloud, courseSecurity, courseMobile] =
    courses;

  // 4. Lessons (3-4 per course)
  const lessonTemplates = [
    {
      course: courseFullstack._id,
      items: [
        {
          title: 'Course Architecture & Project Setup',
          description: 'Setting up a scalable monorepo with Vite, React, Express, and MongoDB.',
          videoUrl: SAMPLE_VIDEOS[0],
          durationMinutes: 14,
          order: 1,
          isFreePreview: true,
          resources: [
            {
              title: 'Architecture Cheatsheet PDF',
              fileUrl: '/uploads/resources/fullstack-architecture-guide.pdf',
              fileType: 'PDF',
            },
          ],
        },
        {
          title: 'Designing REST APIs & Express Middleware',
          description: 'Building clean routes, validation rules, and JWT protection.',
          videoUrl: SAMPLE_VIDEOS[1],
          durationMinutes: 22,
          order: 2,
          isFreePreview: false,
        },
        {
          title: 'MongoDB Schema Relationships with Mongoose',
          description: 'Modeling users, courses, enrollments, and progress aggregations.',
          videoUrl: SAMPLE_VIDEOS[2],
          durationMinutes: 19,
          order: 3,
          isFreePreview: false,
        },
        {
          title: 'Connecting React Context & Protected Routes',
          description: 'Managing global authentication state and role-based dashboards.',
          videoUrl: SAMPLE_VIDEOS[3],
          durationMinutes: 25,
          order: 4,
          isFreePreview: false,
        },
      ],
    },
    {
      course: courseData._id,
      items: [
        {
          title: 'Python Environment & NumPy Foundations',
          description: 'Working with multidimensional arrays and fast vectorized math.',
          videoUrl: SAMPLE_VIDEOS[1],
          durationMinutes: 16,
          order: 1,
          isFreePreview: true,
          resources: [
            {
              title: 'Python Data Handbook PDF',
              fileUrl: '/uploads/resources/python-data-handbook.pdf',
              fileType: 'PDF',
            },
          ],
        },
        {
          title: 'Data Wrangling with Pandas DataFrames',
          description: 'Filtering, grouping, and cleaning messy real-world CSV datasets.',
          videoUrl: SAMPLE_VIDEOS[2],
          durationMinutes: 24,
          order: 2,
          isFreePreview: false,
        },
        {
          title: 'Training Your First Machine Learning Model',
          description: 'Train/test splits, feature scaling, and evaluating model accuracy.',
          videoUrl: SAMPLE_VIDEOS[3],
          durationMinutes: 28,
          order: 3,
          isFreePreview: false,
        },
      ],
    },
    {
      course: courseUiux._id,
      items: [
        {
          title: 'Visual Hierarchy, Typography & Color Palettes',
          description: 'Crafting clean blue, white, and purple design systems with clear contrast.',
          videoUrl: SAMPLE_VIDEOS[0],
          durationMinutes: 15,
          order: 1,
          isFreePreview: true,
          resources: [
            {
              title: 'Design Systems Reference PDF',
              fileUrl: '/uploads/resources/uiux-design-principles.pdf',
              fileType: 'PDF',
            },
          ],
        },
        {
          title: 'Responsive Dashboard Layouts & Sidebar Navigation',
          description: 'Designing adaptable layouts across mobile, tablet, and desktop.',
          videoUrl: SAMPLE_VIDEOS[2],
          durationMinutes: 20,
          order: 2,
          isFreePreview: false,
        },
        {
          title: 'Dark Mode & Accessible Component States',
          description: 'Implementing seamless light/dark mode and keyboard-friendly controls.',
          videoUrl: SAMPLE_VIDEOS[3],
          durationMinutes: 18,
          order: 3,
          isFreePreview: false,
        },
      ],
    },
    {
      course: courseCloud._id,
      items: [
        {
          title: 'Docker Containers & Image Layering',
          description: 'Packaging Node.js services into portable Docker containers.',
          videoUrl: SAMPLE_VIDEOS[0],
          durationMinutes: 18,
          order: 1,
          isFreePreview: true,
        },
        {
          title: 'Multi-Container Orchestration with Compose',
          description: 'Running API, frontend, and MongoDB together reliably.',
          videoUrl: SAMPLE_VIDEOS[1],
          durationMinutes: 22,
          order: 2,
          isFreePreview: false,
        },
        {
          title: 'Automated CI/CD & Cloud Deployment',
          description: 'Zero-downtime releases and environment configuration.',
          videoUrl: SAMPLE_VIDEOS[2],
          durationMinutes: 24,
          order: 3,
          isFreePreview: false,
        },
      ],
    },
    {
      course: courseSecurity._id,
      items: [
        {
          title: 'Threat Modeling & OWASP Top 10 Overview',
          description: 'Identifying injection, broken auth, and access control flaws.',
          videoUrl: SAMPLE_VIDEOS[1],
          durationMinutes: 17,
          order: 1,
          isFreePreview: true,
        },
        {
          title: 'Password Hashing with Bcrypt & JWT Best Practices',
          description: 'Salted hashing, token expiration, and role-based guards.',
          videoUrl: SAMPLE_VIDEOS[2],
          durationMinutes: 21,
          order: 2,
          isFreePreview: false,
        },
        {
          title: 'Securing File Uploads & Rate Limiting',
          description: 'Validating file extensions, limits, and preventing abuse.',
          videoUrl: SAMPLE_VIDEOS[3],
          durationMinutes: 19,
          order: 3,
          isFreePreview: false,
        },
      ],
    },
    {
      course: courseMobile._id,
      items: [
        {
          title: 'React Native Core Components & Flexbox',
          description: 'Building responsive mobile screens with View, Text, and Pressable.',
          videoUrl: SAMPLE_VIDEOS[0],
          durationMinutes: 16,
          order: 1,
          isFreePreview: true,
        },
        {
          title: 'Stack & Tab Navigation Patterns',
          description: 'Structuring multi-screen mobile journeys cleanly.',
          videoUrl: SAMPLE_VIDEOS[2],
          durationMinutes: 20,
          order: 2,
          isFreePreview: false,
        },
        {
          title: 'Connecting Mobile Apps to REST APIs',
          description: 'Persisting JWT tokens securely and handling offline states.',
          videoUrl: SAMPLE_VIDEOS[3],
          durationMinutes: 23,
          order: 3,
          isFreePreview: false,
        },
      ],
    },
  ];

  const lessonsByCourse = new Map();
  for (const group of lessonTemplates) {
    const created = await Lesson.insertMany(
      group.items.map((item) => ({ ...item, course: group.course }))
    );
    lessonsByCourse.set(group.course.toString(), created);
  }

  const fullstackLessons = lessonsByCourse.get(courseFullstack._id.toString());
  const uiuxLessons = lessonsByCourse.get(courseUiux._id.toString());
  const dataLessons = lessonsByCourse.get(courseData._id.toString());

  // 5. Enrollments (Alex has 1 completed course with certificate + 2 in-progress courses)
  await Enrollment.create({
    student: student1._id,
    course: courseUiux._id,
    completedLessons: uiuxLessons.map((l) => l._id),
    progressPercentage: 100,
    status: 'completed',
    lastAccessedLesson: uiuxLessons[uiuxLessons.length - 1]._id,
    lastAccessedAt: new Date(Date.now() - 86400000),
    completedAt: new Date(Date.now() - 86400000),
    activityLog: [
      { date: daysAgoDate(5), minutesSpent: 25, action: 'lesson_completed' },
      { date: daysAgoDate(3), minutesSpent: 35, action: 'lesson_completed' },
      { date: daysAgoDate(1), minutesSpent: 40, action: 'lesson_completed' },
    ],
  });

  await Enrollment.create({
    student: student1._id,
    course: courseFullstack._id,
    completedLessons: [fullstackLessons[0]._id, fullstackLessons[1]._id],
    progressPercentage: 50,
    status: 'in_progress',
    lastAccessedLesson: fullstackLessons[1]._id,
    lastAccessedAt: new Date(),
    activityLog: [
      { date: daysAgoDate(6), minutesSpent: 20, action: 'enrolled' },
      { date: daysAgoDate(4), minutesSpent: 45, action: 'lesson_completed' },
      { date: daysAgoDate(2), minutesSpent: 30, action: 'lesson_completed' },
      { date: daysAgoDate(0), minutesSpent: 25, action: 'quiz_completed' },
    ],
  });

  await Enrollment.create({
    student: student1._id,
    course: courseData._id,
    completedLessons: [dataLessons[0]._id],
    progressPercentage: 33,
    status: 'in_progress',
    lastAccessedLesson: dataLessons[0]._id,
    lastAccessedAt: new Date(Date.now() - 3600000 * 5),
    activityLog: [{ date: daysAgoDate(1), minutesSpent: 22, action: 'lesson_completed' }],
  });

  // Priya enrolled in Full-Stack & UI/UX
  await Enrollment.create({
    student: student2._id,
    course: courseFullstack._id,
    completedLessons: [fullstackLessons[0]._id],
    progressPercentage: 25,
    status: 'in_progress',
    lastAccessedLesson: fullstackLessons[0]._id,
    lastAccessedAt: new Date(Date.now() - 7200000),
    activityLog: [{ date: daysAgoDate(2), minutesSpent: 30, action: 'lesson_completed' }],
  });

  await Enrollment.create({
    student: student2._id,
    course: courseUiux._id,
    completedLessons: [uiuxLessons[0]._id, uiuxLessons[1]._id],
    progressPercentage: 67,
    status: 'in_progress',
    lastAccessedLesson: uiuxLessons[1]._id,
    lastAccessedAt: new Date(Date.now() - 10800000),
    activityLog: [{ date: daysAgoDate(3), minutesSpent: 40, action: 'lesson_completed' }],
  });

  // 6. Certificate for Alex's completed UI/UX course
  await Certificate.create({
    certificateId: 'SL-2026-UX9042',
    student: student1._id,
    course: courseUiux._id,
    studentName: student1.name,
    courseTitle: courseUiux.title,
    instructorName: instructor1.name,
    issuedAt: new Date(Date.now() - 86400000),
  });

  // 7. Assignments & Submissions
  const assignment1 = await Assignment.create({
    course: courseFullstack._id,
    instructor: instructor1._id,
    title: 'Build a RESTful Task API with JWT Auth',
    description:
      'Design and implement an Express.js REST API supporting user registration, login, and protected CRUD endpoints for tasks. Submit your repository summary or API documentation notes.',
    dueDate: daysFromNow(5),
    maxScore: 100,
  });

  const assignment2 = await Assignment.create({
    course: courseData._id,
    instructor: instructor2._id,
    title: 'Exploratory Data Analysis on Student Engagement Dataset',
    description:
      'Use Pandas to clean missing rows, compute summary statistics, and write a brief findings summary highlighting key engagement correlations.',
    dueDate: daysFromNow(8),
    maxScore: 100,
  });

  const assignment3 = await Assignment.create({
    course: courseUiux._id,
    instructor: instructor1._id,
    title: 'Design a Responsive Course Card & Dashboard System',
    description:
      'Create a blue-and-purple Tailwind component palette with accessible contrast ratios in both light and dark modes.',
    dueDate: daysFromNow(3),
    maxScore: 100,
  });

  // Graded submission for Alex on UI/UX
  await Submission.create({
    assignment: assignment3._id,
    course: courseUiux._id,
    student: student1._id,
    content:
      'Implemented a unified Tailwind color token system (#2563eb primary blue, #7c3aed accent purple) with AA contrast compliance across light and dark cards.',
    status: 'graded',
    grade: 94,
    feedback:
      'Excellent typography scale and crisp dark mode elevation contrast. Great work, Alex!',
    gradedBy: instructor1._id,
    gradedAt: new Date(Date.now() - 43200000),
  });

  // Pending submission for Priya on Full-Stack (so Instructor sees a pending submission to grade!)
  await Submission.create({
    assignment: assignment1._id,
    course: courseFullstack._id,
    student: student2._id,
    content:
      'Completed Express JWT middleware, bcrypt password hashing, and Mongoose validation for /api/tasks endpoints with Postman verification.',
    status: 'submitted',
    submittedAt: new Date(Date.now() - 7200000),
  });

  // 8. Quizzes & Results
  const quizFullstack = await Quiz.create({
    course: courseFullstack._id,
    instructor: instructor1._id,
    title: 'REST APIs, JWT & MongoDB Architecture Check',
    description: 'Assess your understanding of Express middleware, JWT authentication, and Mongoose schemas.',
    timeLimitMinutes: 10,
    passingPercentage: 60,
    questions: [
      {
        questionText: 'Which HTTP status code indicates a resource was successfully created?',
        options: ['200 OK', '201 Created', '204 No Content', '401 Unauthorized'],
        correctOptionIndex: 1,
        explanation: '201 Created indicates that the request succeeded and a new resource was created.',
      },
      {
        questionText: 'Why should passwords be hashed with bcrypt before storing in MongoDB?',
        options: [
          'To compress database storage size',
          'To allow plain-text password recovery emails',
          'To ensure stored credentials remain unreadable even if the database is compromised',
          'To speed up JWT decoding in the browser',
        ],
        correctOptionIndex: 2,
        explanation: 'Bcrypt applies salted one-way cryptographic hashing so plain-text passwords are never stored.',
      },
      {
        questionText: 'What does Mongoose populate() do when querying documents?',
        options: [
          'Deletes unused fields from MongoDB',
          'Replaces referenced ObjectIds with the actual documents from the related collection',
          'Encrypts the JSON response',
          'Creates a backup snapshot of the database',
        ],
        correctOptionIndex: 1,
        explanation: 'populate() automatically resolves ObjectId references from another collection.',
      },
      {
        questionText: 'Where should JWT tokens be attached in authenticated API requests?',
        options: [
          'Inside the Authorization: Bearer <token> header',
          'Inside the HTML <title> tag',
          'In the URL query string of every CSS file',
          'Inside MongoDB index names',
        ],
        correctOptionIndex: 0,
        explanation: 'Using the Authorization Bearer header is the standard pattern for stateless JWT APIs.',
      },
    ],
  });

  await Quiz.create({
    course: courseData._id,
    instructor: instructor2._id,
    title: 'Python & Pandas Fundamentals Quiz',
    description: 'Test your knowledge of NumPy arrays, DataFrame indexing, and ML evaluation.',
    timeLimitMinutes: 10,
    passingPercentage: 60,
    questions: [
      {
        questionText: 'Which Pandas method displays the first 5 rows of a DataFrame?',
        options: ['df.top()', 'df.head()', 'df.first()', 'df.sample(0)'],
        correctOptionIndex: 1,
        explanation: 'df.head() returns the first 5 rows by default.',
      },
      {
        questionText: 'Why do we split data into training and testing sets?',
        options: [
          'To double the size of the dataset',
          'To evaluate how well a model generalizes to unseen data',
          'To remove all numeric columns',
          'To convert CSV files into PDFs',
        ],
        correctOptionIndex: 1,
        explanation: 'A held-out test set measures generalization and detects overfitting.',
      },
      {
        questionText: 'Which library provides fast N-dimensional numerical arrays in Python?',
        options: ['NumPy', 'Flask', 'BeautifulSoup', 'Pillow'],
        correctOptionIndex: 0,
        explanation: 'NumPy is the foundational numerical computing package in Python.',
      },
    ],
  });

  await Quiz.create({
    course: courseUiux._id,
    instructor: instructor1._id,
    title: 'UI/UX Systems & Accessibility Quiz',
    description: 'Verify core concepts in visual hierarchy, spacing grids, and accessible contrast.',
    timeLimitMinutes: 8,
    passingPercentage: 60,
    questions: [
      {
        questionText: 'Which Tailwind CSS prefix applies styles only when dark mode is active?',
        options: ['night:', 'dark:', 'theme-dark:', 'dim:'],
        correctOptionIndex: 1,
        explanation: 'Tailwind uses the dark: variant when darkMode is configured.',
      },
      {
        questionText: 'What is the main benefit of an 8px spacing scale in UI design?',
        options: [
          'It restricts screens to 800px width',
          'It creates consistent visual rhythm and alignment across components',
          'It disables CSS Grid',
          'It forces all fonts to 8px',
        ],
        correctOptionIndex: 1,
        explanation: 'Consistent spacing multiples maintain clean alignment and visual harmony.',
      },
    ],
  });

  // Seed 1 completed quiz result for Alex
  await QuizResult.create({
    quiz: quizFullstack._id,
    course: courseFullstack._id,
    student: student1._id,
    answers: [
      { questionIndex: 0, selectedOptionIndex: 1, isCorrect: true },
      { questionIndex: 1, selectedOptionIndex: 2, isCorrect: true },
      { questionIndex: 2, selectedOptionIndex: 1, isCorrect: true },
      { questionIndex: 3, selectedOptionIndex: 0, isCorrect: true },
    ],
    score: 4,
    totalQuestions: 4,
    percentage: 100,
    passed: true,
    timeTakenSeconds: 145,
    completedAt: new Date(Date.now() - 1800000),
  });

  // 9. Announcements
  await Announcement.create([
    {
      title: 'Welcome to SmartLearn Spring 2026 Semester!',
      content:
        'Explore our newly updated Full-Stack Web Development, Data Science, and Cloud DevOps tracks. Complete all lessons in any course to unlock your downloadable PDF certificate.',
      author: admin._id,
      targetRole: 'all',
      priority: 'important',
    },
    {
      title: 'Upcoming Assignment Deadlines Reminder',
      content:
        'Remember to check the Assignments tab for upcoming due dates and submit your work before midnight on the deadline day.',
      author: instructor1._id,
      targetRole: 'student',
      priority: 'normal',
      course: courseFullstack._id,
    },
    {
      title: 'Instructor Grading Portal Enhancement',
      content:
        'Instructors can now review student submissions and enter feedback directly from the Instructor Dashboard or Assignments page.',
      author: admin._id,
      targetRole: 'instructor',
      priority: 'normal',
    },
  ]);

  console.log('[Seed] SmartLearn sample dataset populated successfully.');
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ force: true });
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error('[Seed] Failed:', err);
      await disconnectDB();
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
