import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  ClipboardCheck,
  TrendingUp,
  Plus,
  Edit3,
  Trash2,
  Video,
  FileText,
  Upload,
  Eye,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function InstructorDashboard() {
  const { isDark } = useTheme();
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Course Create/Edit Modal
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    category: '',
    difficulty: 'Beginner',
    duration: '6 hours',
    isPublished: true,
    tags: '',
  });
  const [thumbnailFile, setThumbnailFile] = useState(null);

  // Course Content Manager Modal (Lessons, PDFs, Students)
  const [contentCourse, setContentCourse] = useState(null);
  const [contentTab, setContentTab] = useState('lessons');
  const [lessons, setLessons] = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [lessonForm, setLessonForm] = useState({
    title: '',
    description: '',
    videoUrl: '',
    durationMinutes: 12,
    isFreePreview: false,
  });
  const [lessonVideoFile, setLessonVideoFile] = useState(null);
  const [lessonPdfFile, setLessonPdfFile] = useState(null);
  const [coursePdfFile, setCoursePdfFile] = useState(null);
  const [coursePdfTitle, setCoursePdfTitle] = useState('');

  // Grading Modal
  const [gradingSubmission, setGradingSubmission] = useState(null);
  const [gradeForm, setGradeForm] = useState({ grade: '', feedback: '' });
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    try {
      const [dashRes, coursesRes, catRes] = await Promise.all([
        api.get('/dashboard/instructor'),
        api.get('/courses/my-teaching'),
        api.get('/categories'),
      ]);
      setDashboard(dashRes.data);
      setCourses(coursesRes.data.courses || []);
      setCategories(catRes.data.categories || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openNewCourseModal = () => {
    setEditingCourse(null);
    setCourseForm({
      title: '',
      description: '',
      category: categories[0]?._id || '',
      difficulty: 'Beginner',
      duration: '6 hours',
      isPublished: true,
      tags: '',
    });
    setThumbnailFile(null);
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (course) => {
    setEditingCourse(course);
    setCourseForm({
      title: course.title,
      description: course.description,
      category: course.category?._id || course.category || '',
      difficulty: course.difficulty || 'Beginner',
      duration: course.duration || '4 hours',
      isPublished: course.isPublished !== false,
      tags: (course.tags || []).join(', '),
    });
    setThumbnailFile(null);
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', courseForm.title);
      fd.append('description', courseForm.description);
      fd.append('category', courseForm.category);
      fd.append('difficulty', courseForm.difficulty);
      fd.append('duration', courseForm.duration);
      fd.append('isPublished', String(courseForm.isPublished));
      fd.append('tags', courseForm.tags);
      if (thumbnailFile) fd.append('thumbnail', thumbnailFile);

      if (editingCourse) {
        await api.put(`/courses/${editingCourse._id}`, fd);
        showToast('Course updated successfully.');
      } else {
        await api.post('/courses', fd);
        showToast('Course created and published!');
      }
      setCourseModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Delete this course and all its lessons, quizzes, and assignments?')) {
      return;
    }
    try {
      await api.delete(`/courses/${courseId}`);
      showToast('Course deleted.');
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const openManageContent = async (course) => {
    setContentCourse(course);
    setContentTab('lessons');
    try {
      const [lessRes, enRes, detailRes] = await Promise.all([
        api.get(`/lessons/course/${course._id}`),
        api.get(`/enrollments/course/${course._id}`),
        api.get(`/courses/${course._id}`),
      ]);
      setLessons(lessRes.data.lessons || []);
      setEnrolledStudents(enRes.data.enrollments || []);
      setContentCourse(detailRes.data.course);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!contentCourse) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', lessonForm.title);
      fd.append('description', lessonForm.description);
      fd.append('videoUrl', lessonForm.videoUrl);
      fd.append('durationMinutes', String(lessonForm.durationMinutes));
      fd.append('isFreePreview', String(lessonForm.isFreePreview));
      if (lessonVideoFile) fd.append('video', lessonVideoFile);
      if (lessonPdfFile) fd.append('resource', lessonPdfFile);

      await api.post(`/lessons/course/${contentCourse._id}`, fd);
      showToast('Lesson added to course!');
      setLessonForm({
        title: '',
        description: '',
        videoUrl: '',
        durationMinutes: 12,
        isFreePreview: false,
      });
      setLessonVideoFile(null);
      setLessonPdfFile(null);

      const lessRes = await api.get(`/lessons/course/${contentCourse._id}`);
      setLessons(lessRes.data.lessons || []);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    try {
      await api.delete(`/lessons/${lessonId}`);
      showToast('Lesson removed.');
      const lessRes = await api.get(`/lessons/course/${contentCourse._id}`);
      setLessons(lessRes.data.lessons || []);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleUploadCourseResource = async (e) => {
    e.preventDefault();
    if (!coursePdfFile || !contentCourse) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('resource', coursePdfFile);
      fd.append('title', coursePdfTitle || coursePdfFile.name);
      const res = await api.post(`/courses/${contentCourse._id}/resources`, fd);
      setContentCourse((prev) => ({ ...prev, resources: res.data.resources }));
      setCoursePdfFile(null);
      setCoursePdfTitle('');
      showToast('Study material uploaded!');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteResource = async (resourceId) => {
    try {
      const res = await api.delete(`/courses/${contentCourse._id}/resources/${resourceId}`);
      setContentCourse((prev) => ({ ...prev, resources: res.data.resources }));
      showToast('Resource removed.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    if (!gradingSubmission) return;
    setSaving(true);
    try {
      await api.put(`/assignments/submissions/${gradingSubmission._id}/grade`, {
        grade: Number(gradeForm.grade),
        feedback: gradeForm.feedback,
      });
      showToast('Grade & feedback saved!');
      setGradingSubmission(null);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const chartData = {
    labels: (dashboard?.courseChart || []).map((c) => c.title),
    datasets: [
      {
        label: 'Enrolled Students',
        data: (dashboard?.courseChart || []).map((c) => c.students),
        backgroundColor: '#2563eb',
        borderRadius: 6,
      },
      {
        label: 'Avg Completion %',
        data: (dashboard?.courseChart || []).map((c) => c.avgProgress),
        backgroundColor: '#7c3aed',
        borderRadius: 6,
      },
    ],
  };

  return (
    <AppLayout>
      {loading ? (
        <LoadingSpinner label="Loading Instructor Studio..." />
      ) : (
        <div className="space-y-8 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Instructor Studio
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Create courses, upload video lectures & PDFs, and grade student work.
              </p>
            </div>
            <button onClick={openNewCourseModal} className="btn-primary">
              <Plus className="h-4.5 w-4.5" /> Create Course
            </button>
          </div>

          {/* KPI Cards */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="My Courses"
              value={dashboard?.stats?.totalCourses ?? 0}
              subtitle={`${dashboard?.stats?.totalQuizzes ?? 0} quizzes created`}
              icon={BookOpen}
              color="blue"
            />
            <StatCard
              title="Enrolled Students"
              value={dashboard?.stats?.totalStudents ?? 0}
              subtitle="Unique learners"
              icon={Users}
              color="purple"
            />
            <StatCard
              title="Pending Grading"
              value={dashboard?.stats?.pendingGrades ?? 0}
              subtitle="Submissions awaiting review"
              icon={ClipboardCheck}
              color="amber"
            />
            <StatCard
              title="Avg Completion"
              value={`${dashboard?.stats?.avgCompletion ?? 0}%`}
              subtitle="Across your courses"
              icon={TrendingUp}
              color="emerald"
            />
          </div>

          {/* Performance Chart + Pending Submissions */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-6 lg:col-span-2">
              <h2 className="mb-4 text-lg font-bold text-slate-900 dark:text-white">
                Course Enrollment & Completion Performance
              </h2>
              <div className="h-64">
                <Bar
                  data={chartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'bottom',
                        labels: { color: isDark ? '#cbd5e1' : '#334155' },
                      },
                    },
                    scales: {
                      x: {
                        grid: { display: false },
                        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
                      },
                      y: {
                        beginAtZero: true,
                        grid: { color: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.2)' },
                        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
                      },
                    },
                  }}
                />
              </div>
            </div>

            <div className="card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Pending Grading
                </h2>
                <Link
                  to="/assignments"
                  className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  All Assignments
                </Link>
              </div>
              {!dashboard?.pendingSubmissions?.length ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No submissions awaiting grading!
                </p>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {dashboard.pendingSubmissions.map((sub) => (
                    <div
                      key={sub._id}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {sub.student?.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {sub.assignment?.title} • {sub.course?.title}
                      </p>
                      <button
                        onClick={() => {
                          setGradingSubmission(sub);
                          setGradeForm({ grade: String(sub.assignment?.maxScore || 90), feedback: '' });
                        }}
                        className="mt-2 text-xs font-semibold text-blue-600 hover:text-purple-600 dark:text-blue-400"
                      >
                        Review & Grade →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Courses Management Table */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Your Published & Draft Courses
              </h2>
              <div className="flex gap-2">
                <Link to="/quizzes" className="btn-secondary text-xs py-2">
                  Quiz Builder
                </Link>
                <Link to="/assignments" className="btn-secondary text-xs py-2">
                  Assignments
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-3.5">Course</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5">Lessons</th>
                    <th className="px-6 py-3.5">Students</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {courses.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={c.thumbnail || '/uploads/thumbnails/default-course.svg'}
                            alt={c.title}
                            className="h-11 w-16 rounded-lg object-cover shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white">{c.title}</p>
                            <p className="text-xs text-slate-500">
                              {c.difficulty} • {c.duration}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                        {c.category?.name || 'General'}
                      </td>
                      <td className="px-6 py-4 font-medium">{c.lessonCount ?? 0}</td>
                      <td className="px-6 py-4 font-medium">{c.enrolledStudents ?? 0}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            c.isPublished
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {c.isPublished ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openManageContent(c)}
                            className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/70 dark:text-blue-300"
                          >
                            Lessons & Materials
                          </button>
                          <Link
                            to={`/courses/${c._id}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Preview Course"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => openEditCourseModal(c)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Edit Course"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(c._id)}
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                            title="Delete Course"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {courses.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                        You haven&apos;t created any courses yet. Click &ldquo;Create Course&rdquo; to begin!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Course Modal */}
      <Modal
        isOpen={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        title={editingCourse ? 'Edit Course' : 'Create New Course'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Course Title</label>
            <input
              type="text"
              required
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              placeholder="e.g., TypeScript & Next.js Production Systems"
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Category</label>
              <select
                required
                value={courseForm.category}
                onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                className="input-field"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Difficulty</label>
              <select
                value={courseForm.difficulty}
                onChange={(e) => setCourseForm({ ...courseForm, difficulty: e.target.value })}
                className="input-field"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Duration</label>
              <input
                type="text"
                value={courseForm.duration}
                onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                placeholder="e.g., 8 hours"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              rows={4}
              required
              value={courseForm.description}
              onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
              placeholder="Describe what students will master in this course..."
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Tags (comma separated)</label>
              <input
                type="text"
                value={courseForm.tags}
                onChange={(e) => setCourseForm({ ...courseForm, tags: e.target.value })}
                placeholder="React, TypeScript, API"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Thumbnail Image (Optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                className="input-field py-2 text-xs"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={courseForm.isPublished}
              onChange={(e) => setCourseForm({ ...courseForm, isPublished: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Publish course immediately so students can enroll
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCourseModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingCourse ? 'Update Course' : 'Create Course'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Course Content Manager Modal (Lessons, PDFs, Students) */}
      <Modal
        isOpen={Boolean(contentCourse)}
        onClose={() => setContentCourse(null)}
        title={`Manage Content: ${contentCourse?.title || ''}`}
        maxWidth="max-w-3xl"
      >
        {contentCourse && (
          <div className="space-y-5">
            <div className="flex gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              {[
                { id: 'lessons', label: `Lessons (${lessons.length})`, icon: Video },
                {
                  id: 'materials',
                  label: `Study Materials (${contentCourse.resources?.length || 0})`,
                  icon: FileText,
                },
                {
                  id: 'students',
                  label: `Enrolled Students (${enrolledStudents.length})`,
                  icon: Users,
                },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setContentTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    contentTab === t.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              ))}
            </div>

            {contentTab === 'lessons' && (
              <div className="space-y-5">
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {lessons.map((l, idx) => (
                    <div
                      key={l._id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {idx + 1}. {l.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {l.durationMinutes} min • {l.videoUrl}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteLesson(l._id)}
                        className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {lessons.length === 0 && (
                    <p className="text-sm text-slate-500 text-center py-4">
                      No lessons added yet.
                    </p>
                  )}
                </div>

                <form
                  onSubmit={handleAddLesson}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Add New Video Lesson
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={lessonForm.title}
                      onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                      placeholder="Lesson title"
                      className="input-field"
                    />
                    <input
                      type="number"
                      min={1}
                      value={lessonForm.durationMinutes}
                      onChange={(e) =>
                        setLessonForm({ ...lessonForm, durationMinutes: e.target.value })
                      }
                      placeholder="Duration (minutes)"
                      className="input-field"
                    />
                  </div>
                  <input
                    type="text"
                    value={lessonForm.videoUrl}
                    onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                    placeholder="Video URL (MP4 or YouTube link) — or upload MP4 below"
                    className="input-field"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        Upload Video File (Optional)
                      </label>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => setLessonVideoFile(e.target.files?.[0] || null)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-500">
                        Attach Lesson PDF Notes (Optional)
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.txt,.ppt,.pptx"
                        onChange={(e) => setLessonPdfFile(e.target.files?.[0] || null)}
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={lessonForm.description}
                    onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
                    placeholder="Lesson summary..."
                    className="input-field"
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={lessonForm.isFreePreview}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, isFreePreview: e.target.checked })
                        }
                      />
                      Free Preview
                    </label>
                    <button type="submit" disabled={saving} className="btn-primary text-xs py-2">
                      <Plus className="h-3.5 w-3.5" /> {saving ? 'Adding...' : 'Add Lesson'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {contentTab === 'materials' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  {(contentCourse.resources || []).map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <div>
                          <p className="text-sm font-semibold">{r.title}</p>
                          <p className="text-xs text-slate-500">
                            {r.fileType} {r.fileSize ? `• ${r.fileSize}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteResource(r._id)}
                        className="text-red-500 hover:text-red-700 p-1.5"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {(!contentCourse.resources || contentCourse.resources.length === 0) && (
                    <p className="text-sm text-slate-500 text-center py-4">
                      No course study guides uploaded yet.
                    </p>
                  )}
                </div>

                <form
                  onSubmit={handleUploadCourseResource}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <h4 className="text-sm font-bold">Upload Study Material (PDF / Notes)</h4>
                  <input
                    type="text"
                    value={coursePdfTitle}
                    onChange={(e) => setCoursePdfTitle(e.target.value)}
                    placeholder="Resource title (e.g., Week 1 Lecture Notes)"
                    className="input-field"
                  />
                  <input
                    type="file"
                    required
                    accept=".pdf,.doc,.docx,.txt,.ppt,.pptx,.zip"
                    onChange={(e) => setCoursePdfFile(e.target.files?.[0] || null)}
                    className="input-field py-2 text-xs"
                  />
                  <button type="submit" disabled={saving} className="btn-primary text-xs">
                    <Upload className="h-3.5 w-3.5" /> {saving ? 'Uploading...' : 'Upload Resource'}
                  </button>
                </form>
              </div>
            )}

            {contentTab === 'students' && (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {enrolledStudents.map((en) => (
                  <div
                    key={en._id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-semibold">{en.student?.name}</p>
                      <p className="text-xs text-slate-500">{en.student?.email}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-blue-600 dark:text-purple-400">
                        {en.progressPercentage}%
                      </p>
                      <p className="text-xs capitalize text-slate-500">
                        {en.status?.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                ))}
                {enrolledStudents.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-6">
                    No students enrolled in this course yet.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Grade Submission Modal */}
      <Modal
        isOpen={Boolean(gradingSubmission)}
        onClose={() => setGradingSubmission(null)}
        title="Grade Student Submission"
      >
        {gradingSubmission && (
          <form onSubmit={handleGradeSubmit} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/70">
              <p className="text-sm font-bold">{gradingSubmission.student?.name}</p>
              <p className="text-xs text-slate-500">{gradingSubmission.assignment?.title}</p>
              {gradingSubmission.content && (
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {gradingSubmission.content}
                </p>
              )}
              {gradingSubmission.fileUrl && (
                <a
                  href={gradingSubmission.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline"
                >
                  Download Attached File ({gradingSubmission.fileName || 'Attachment'})
                </a>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Score (Max: {gradingSubmission.assignment?.maxScore || 100})
              </label>
              <input
                type="number"
                required
                min={0}
                max={gradingSubmission.assignment?.maxScore || 100}
                value={gradeForm.grade}
                onChange={(e) => setGradeForm({ ...gradeForm, grade: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Instructor Feedback</label>
              <textarea
                rows={3}
                value={gradeForm.feedback}
                onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                placeholder="Write constructive feedback for the student..."
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGradingSubmission(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Grade'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
