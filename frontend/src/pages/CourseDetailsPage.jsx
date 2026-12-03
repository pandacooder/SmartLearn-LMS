import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Clock,
  BookOpen,
  Users,
  FileText,
  HelpCircle,
  ClipboardList,
  PlayCircle,
  Lock,
  CheckCircle2,
  ArrowLeft,
  GraduationCap,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ProgressBar from '../components/common/ProgressBar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function CourseDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  const loadCourse = () => {
    setLoading(true);
    api
      .get(`/courses/${id}`)
      .then((res) => setCourse(res.data.course))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCourse();
  }, [id]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }

    setEnrolling(true);
    try {
      await api.post(`/enrollments/enroll/${id}`);
      showToast('Enrolled successfully! Starting your first lesson.');
      navigate(`/learn/${id}`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const isInstructorOrAdmin =
    user && (user.role === 'admin' || course?.instructor?._id === user._id);

  const content = loading ? (
    <LoadingSpinner label="Loading course details..." />
  ) : !course ? (
    <div className="card p-10 text-center">
      <p className="text-lg font-bold">Course not found</p>
      <Link to="/courses" className="btn-primary mt-4">
        Back to Courses
      </Link>
    </div>
  ) : (
    <div className="space-y-8 animate-fadeIn">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Course Catalog
      </Link>

      {/* Hero Banner */}
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 text-white shadow-xl">
        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {course.category?.name && (
                <span className="rounded-full bg-blue-500/20 border border-blue-400/30 px-3 py-1 text-xs font-semibold text-blue-200">
                  {course.category.name}
                </span>
              )}
              <span className="rounded-full bg-purple-500/20 border border-purple-400/30 px-3 py-1 text-xs font-semibold text-purple-200">
                {course.difficulty}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">{course.title}</h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {course.description}
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs sm:text-sm text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-blue-400" /> {course.duration}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-purple-400" /> {course.lessonCount} lessons
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-emerald-400" /> {course.enrollmentCount} enrolled
              </span>
            </div>

            {course.isEnrolled && course.enrollment && (
              <div className="max-w-md pt-2">
                <ProgressBar value={course.enrollment.progressPercentage} />
              </div>
            )}

            <div className="pt-3 flex flex-wrap gap-3">
              {course.isEnrolled || isInstructorOrAdmin ? (
                <Link to={`/learn/${course._id}`} className="btn-primary px-6 py-3">
                  <PlayCircle className="h-5 w-5" />
                  {course.isEnrolled ? 'Continue Learning' : 'Preview Course Player'}
                </Link>
              ) : (
                <button
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="btn-primary px-7 py-3 text-base"
                >
                  {enrolling ? 'Enrolling...' : 'Enroll Now — Free'}
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <img
              src={course.thumbnail || '/uploads/thumbnails/default-course.svg'}
              alt={course.title}
              className="w-full rounded-2xl border border-white/10 shadow-2xl aspect-video object-cover"
            />
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Curriculum */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
              Course Curriculum
            </h2>
            <div className="space-y-3">
              {(course.lessons || []).map((lesson, index) => {
                const unlocked = course.isEnrolled || isInstructorOrAdmin || lesson.isFreePreview;
                return (
                  <div
                    key={lesson._id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {lesson.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">{lesson.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-medium text-slate-500">
                        {lesson.durationMinutes} min
                      </span>
                      {unlocked ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
                      ) : (
                        <Lock className="h-4.5 w-4.5 text-slate-400" />
                      )}
                    </div>
                  </div>
                );
              })}
              {(!course.lessons || course.lessons.length === 0) && (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Lessons are being added by the instructor.
                </p>
              )}
            </div>
          </div>

          {/* Study Materials */}
          {course.resources?.length > 0 && (
            <div className="card p-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
                Included Study Materials
              </h2>
              <div className="space-y-2.5">
                {course.resources.map((res) => (
                  <div
                    key={res._id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="text-sm font-semibold">{res.title}</p>
                        <p className="text-xs text-slate-500">
                          {res.fileType} {res.fileSize ? `• ${res.fileSize}` : ''}
                        </p>
                      </div>
                    </div>
                    {course.isEnrolled || isInstructorOrAdmin ? (
                      <a
                        href={res.fileUrl}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Download
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">Enroll to download</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Course Instructor
            </h3>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-lg font-bold text-white">
                {course.instructor?.name?.[0]?.toUpperCase() || 'I'}
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  {course.instructor?.name}
                </p>
                <p className="text-xs text-blue-600 dark:text-purple-400">
                  {course.instructor?.headline || 'SmartLearn Educator'}
                </p>
              </div>
            </div>
            {course.instructor?.bio && (
              <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                {course.instructor.bio}
              </p>
            )}
          </div>

          <div className="card p-6 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              What&apos;s Included
            </h3>
            <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-600" /> Video Lessons
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {course.lessonCount}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-purple-600" /> Assignments
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {course.assignmentsCount ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-blue-600" /> Quizzes
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {course.quizzesCount ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-emerald-600" /> PDF Certificate
              </span>
              <span className="font-semibold text-emerald-600">Included</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isAuthenticated) {
    return <AppLayout>{content}</AppLayout>;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-8 max-w-7xl mx-auto">
      {content}
    </div>
  );
}
