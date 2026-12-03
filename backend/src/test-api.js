const assert = require('assert');

const BASE = process.env.API_BASE_URL || 'http://localhost:5000/api';

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, buffer: buf, headers: res.headers };
  }

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

async function runTests() {
  console.log('=== SmartLearn LMS End-to-End API Verification ===');

  // 1. Health & Public Stats
  const health = await request('/health');
  assert.strictEqual(health.status, 200, 'Health check must return 200');
  const pubStats = await request('/dashboard/public-stats');
  assert.strictEqual(pubStats.status, 200);
  assert(pubStats.data.stats.coursesCount >= 6, 'Should have seeded courses');
  console.log('[PASS] Health check & public stats');

  // 2. Public Courses & Categories
  const catRes = await request('/categories');
  assert.strictEqual(catRes.status, 200);
  assert(catRes.data.categories.length >= 6, 'Should have seeded categories');

  const coursesRes = await request('/courses');
  assert.strictEqual(coursesRes.status, 200);
  assert(coursesRes.data.courses.length >= 6);
  const targetCourse = coursesRes.data.courses.find((c) => c.title.includes('Docker')) || coursesRes.data.courses[0];
  console.log('[PASS] Public categories & courses listing');

  // 3. Student Registration, Profile, Settings, Password Change
  const testEmail = `e2e.student.${Date.now()}@smartlearn.edu`;
  const regRes = await request('/auth/register', {
    method: 'POST',
    body: { name: 'E2E Test Student', email: testEmail, password: 'Password123', role: 'student' },
  });
  assert.strictEqual(regRes.status, 201, 'Registration must return 201');
  const studentToken = regRes.data.token;
  const studentId = regRes.data.user._id;
  assert(studentToken, 'JWT token must be returned on register');

  const meRes = await request('/auth/me', { token: studentToken });
  assert.strictEqual(meRes.status, 200);
  assert.strictEqual(meRes.data.user.email, testEmail);

  const profRes = await request('/auth/profile', {
    method: 'PUT',
    token: studentToken,
    body: { name: 'E2E Updated Student', headline: 'Automation Learner', bio: 'Testing SmartLearn' },
  });
  assert.strictEqual(profRes.status, 200);
  assert.strictEqual(profRes.data.user.name, 'E2E Updated Student');

  const setRes = await request('/auth/settings', {
    method: 'PUT',
    token: studentToken,
    body: { theme: 'dark', notifications: { assignments: false } },
  });
  assert.strictEqual(setRes.status, 200);
  assert.strictEqual(setRes.data.user.preferences.theme, 'dark');

  const passRes = await request('/auth/password', {
    method: 'PUT',
    token: studentToken,
    body: { currentPassword: 'Password123', newPassword: 'NewPassword123' },
  });
  assert.strictEqual(passRes.status, 200);

  const loginNewPass = await request('/auth/login', {
    method: 'POST',
    body: { email: testEmail, password: 'NewPassword123' },
  });
  assert.strictEqual(loginNewPass.status, 200, 'Login with updated password must succeed');
  console.log('[PASS] Student registration, profile, settings & password update');

  // 4. Unauthorized lesson access must be blocked (403) before enrollment
  const unauthLessonRes = await request(`/lessons/course/${targetCourse._id}`, {
    token: studentToken,
  });
  assert.strictEqual(unauthLessonRes.status, 403, 'Unenrolled student must be blocked from course lessons');
  console.log('[PASS] Course access control check (403 when not enrolled)');

  // 5. Enroll -> Complete all lessons -> Auto Certificate -> Download PDF
  const enrollRes = await request(`/enrollments/enroll/${targetCourse._id}`, {
    method: 'POST',
    token: studentToken,
  });
  assert.strictEqual(enrollRes.status, 201);

  const lessonsRes = await request(`/lessons/course/${targetCourse._id}`, { token: studentToken });
  assert.strictEqual(lessonsRes.status, 200);
  assert(lessonsRes.data.lessons.length > 0, 'Course must have lessons');

  let finalProgressRes = null;
  for (const lesson of lessonsRes.data.lessons) {
    finalProgressRes = await request(
      `/enrollments/progress/${targetCourse._id}/lesson/${lesson._id}`,
      { method: 'POST', token: studentToken, body: { completed: true } }
    );
    assert.strictEqual(finalProgressRes.status, 200);
  }
  assert.strictEqual(finalProgressRes.data.enrollment.progressPercentage, 100);
  assert.strictEqual(finalProgressRes.data.enrollment.status, 'completed');
  assert(finalProgressRes.data.certificate, 'Certificate must be auto-issued at 100% completion');

  const certId = finalProgressRes.data.certificate._id;
  const pdfRes = await request(`/certificates/${certId}/download`, { token: studentToken });
  assert.strictEqual(pdfRes.status, 200);
  assert.strictEqual(pdfRes.buffer.slice(0, 5).toString('utf8'), '%PDF-', 'Downloaded certificate must be a valid PDF');
  console.log('[PASS] Enrollment, 100% progress calculation, auto certificate & PDF download');

  // 6. Instructor creates course, lesson, assignment, quiz -> Student submits quiz & assignment -> Instructor grades
  const instLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'sarah.chen@smartlearn.edu', password: 'Instructor@123' },
  });
  assert.strictEqual(instLogin.status, 200);
  const instToken = instLogin.data.token;

  const newCourseRes = await request('/courses', {
    method: 'POST',
    token: instToken,
    body: {
      title: 'E2E Automated Testing Course',
      description: 'Temporary E2E verification course',
      category: catRes.data.categories[0]._id,
      difficulty: 'Beginner',
      duration: '2 hours',
    },
  });
  assert.strictEqual(newCourseRes.status, 201);
  const createdCourseId = newCourseRes.data.course._id;

  const newLessonRes = await request(`/lessons/course/${createdCourseId}`, {
    method: 'POST',
    token: instToken,
    body: {
      title: 'Lesson 1: Verification',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      durationMinutes: 10,
    },
  });
  assert.strictEqual(newLessonRes.status, 201);

  const newAssignRes = await request(`/assignments/course/${createdCourseId}`, {
    method: 'POST',
    token: instToken,
    body: {
      title: 'E2E Assignment',
      description: 'Submit test summary',
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      maxScore: 100,
    },
  });
  assert.strictEqual(newAssignRes.status, 201);
  const createdAssignId = newAssignRes.data.assignment._id;

  const newQuizRes = await request(`/quizzes/course/${createdCourseId}`, {
    method: 'POST',
    token: instToken,
    body: {
      title: 'E2E Quiz',
      timeLimitMinutes: 5,
      passingPercentage: 50,
      questions: [
        {
          questionText: '2 + 2 = ?',
          options: ['3', '4', '5', '6'],
          correctOptionIndex: 1,
          explanation: 'Basic arithmetic',
        },
        {
          questionText: 'HTTP 200 means?',
          options: ['OK', 'Not Found', 'Server Error', 'Forbidden'],
          correctOptionIndex: 0,
          explanation: 'Standard success status',
        },
      ],
    },
  });
  assert.strictEqual(newQuizRes.status, 201);
  const createdQuizId = newQuizRes.data.quiz._id;

  // Student enrolls in instructor's new course
  await request(`/enrollments/enroll/${createdCourseId}`, { method: 'POST', token: studentToken });

  // Student fetches quiz -> assert correctOptionIndex is NOT leaked
  const fetchQuizStudent = await request(`/quizzes/${createdQuizId}`, { token: studentToken });
  assert.strictEqual(fetchQuizStudent.status, 200);
  assert.strictEqual(
    fetchQuizStudent.data.quiz.questions[0].correctOptionIndex,
    undefined,
    'Student quiz payload must NOT expose correctOptionIndex'
  );

  // Student submits quiz
  const submitQuizRes = await request(`/quizzes/${createdQuizId}/submit`, {
    method: 'POST',
    token: studentToken,
    body: { answers: [1, 0], timeTakenSeconds: 30 },
  });
  assert.strictEqual(submitQuizRes.status, 201);
  assert.strictEqual(submitQuizRes.data.result.score, 2);
  assert.strictEqual(submitQuizRes.data.result.percentage, 100);
  assert.strictEqual(submitQuizRes.data.result.passed, true);

  // Student submits assignment
  const subAssignRes = await request(`/assignments/${createdAssignId}/submit`, {
    method: 'POST',
    token: studentToken,
    body: { content: 'Here is my verified E2E assignment submission.' },
  });
  assert.strictEqual(subAssignRes.status, 201);
  const submissionId = subAssignRes.data.submission._id;

  // Instructor grades submission
  const gradeRes = await request(`/assignments/submissions/${submissionId}/grade`, {
    method: 'PUT',
    token: instToken,
    body: { grade: 96, feedback: 'Great job on E2E verification!' },
  });
  assert.strictEqual(gradeRes.status, 200);
  assert.strictEqual(gradeRes.data.submission.grade, 96);
  assert.strictEqual(gradeRes.data.submission.status, 'graded');
  console.log('[PASS] Instructor CRUD, Quiz security & evaluation, Assignment submission & grading');

  // 7. Admin controls & cleanup
  const adminLogin = await request('/auth/login', {
    method: 'POST',
    body: { email: 'admin@smartlearn.edu', password: 'Admin@123' },
  });
  assert.strictEqual(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  const adminDash = await request('/dashboard/admin', { token: adminToken });
  assert.strictEqual(adminDash.status, 200);
  const adminRep = await request('/dashboard/admin/reports', { token: adminToken });
  assert.strictEqual(adminRep.status, 200);

  const catCreate = await request('/categories', {
    method: 'POST',
    token: adminToken,
    body: { name: `Temp Category ${Date.now()}`, description: 'Temp' },
  });
  assert.strictEqual(catCreate.status, 201);
  await request(`/categories/${catCreate.data.category._id}`, {
    method: 'DELETE',
    token: adminToken,
  });

  const annCreate = await request('/announcements', {
    method: 'POST',
    token: adminToken,
    body: { title: 'Temp Notice', content: 'Temporary', targetRole: 'all', priority: 'normal' },
  });
  assert.strictEqual(annCreate.status, 201);
  await request(`/announcements/${annCreate.data.announcement._id}`, {
    method: 'DELETE',
    token: adminToken,
  });

  // Clean up test course & test student
  await request(`/courses/${createdCourseId}`, { method: 'DELETE', token: instToken });
  await request(`/users/${studentId}`, { method: 'DELETE', token: adminToken });
  console.log('[PASS] Admin analytics, reports, category/announcement CRUD & test cleanup');
  console.log('=== ALL E2E API TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error('[FAIL]', err);
  process.exit(1);
});
