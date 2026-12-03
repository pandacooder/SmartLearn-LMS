import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  FileText,
  Download,
  Award,
  ClipboardList,
  HelpCircle,
  ArrowLeft,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import ProgressBar from '../components/common/ProgressBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

export default function VideoLearningPage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [courseQuizzes, setCourseQuizzes] = useState([]);
  const [courseAssignments, setCourseAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingProgress, setUpdatingProgress] = useState(false);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [courseRes, lessonsRes, quizRes, assignRes] = await Promise.all([
        api.get(`/courses/${courseId}`),
        api.get(`/lessons/course/${courseId}`),
        api.get(`/quizzes/course/${courseId}`).catch(() => ({ data: { quizzes: [] } })),
        api.get(`/assignments/course/${courseId}`).catch(() => ({ data: { assignments: [] } })),
      ]);

      const fetchedCourse = courseRes.data.course;
      const fetchedLessons = lessonsRes.data.lessons || [];
      setCourse(fetchedCourse);
      setLessons(fetchedLessons);
      setEnrollment(fetchedCourse.enrollment || null);
      setCourseQuizzes(quizRes.data.quizzes || []);
      setCourseAssignments(assignRes.data.assignments || []);

      if (fetchedLessons.length > 0) {
        const target =
          fetchedLessons.find((l) => l._id === lessonId) ||
          fetchedLessons.find((l) => l._id === fetchedCourse.enrollment?.lastAccessedLesson) ||
          fetchedLessons[0];
        setActiveLesson(target);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to load course player.'), 'error');
      navigate(`/courses/${courseId}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [courseId]);

  useEffect(() => {
    if (lessonId && lessons.length > 0) {
      const found = lessons.find((l) => l._id === lessonId);
      if (found) setActiveLesson(found);
    }
  }, [lessonId, lessons]);

  useEffect(() => {
    if (activeLesson && enrollment) {
      api.post(`/enrollments/access/${courseId}/${activeLesson._id}`).catch(() => {});
    }
  }, [activeLesson?._id]);

  const completedIds = new Set(
    (enrollment?.completedLessons || []).map((id) => id.toString())
  );

  const isLessonCompleted = activeLesson && completedIds.has(activeLesson._id.toString());

  const toggleCompletion = async (targetState) => {
    if (!activeLesson || !enrollment) return;
    setUpdatingProgress(true);
    try {
      const { data } = await api.post(
        `/enrollments/progress/${courseId}/lesson/${activeLesson._id}`,
        { completed: targetState }
      );
      setEnrollment(data.enrollment);
      if (data.certificate) {
        showToast('Course 100% complete! Your PDF certificate is ready in Certificates.');
      } else {
        showToast(targetState ? 'Lesson marked as completed!' : 'Lesson marked incomplete.');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdatingProgress(false);
    }
  };

  const currentIdx = lessons.findIndex((l) => l._id === activeLesson?._id);
  const prevLesson = currentIdx > 0 ? lessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < lessons.length - 1 ? lessons[currentIdx + 1] : null;

  const ytEmbed = getYouTubeEmbedUrl(activeLesson?.videoUrl);

  return (
    <AppLayout>
      {loading ? (
        <LoadingSpinner label="Loading video classroom..." />
      ) : (
        <div className="space-y-6 animate-fadeIn">
          {/* Top Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <Link
                to={`/courses/${courseId}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Course Overview
              </Link>
              <h1 className="mt-1 text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                {course?.title}
              </h1>
            </div>
            {enrollment?.progressPercentage >= 100 && (
              <Link to="/certificates" className="btn-primary shrink-0">
                <Award className="h-4.5 w-4.5" /> View &amp; Download Certificate
              </Link>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Video Player & Lesson Details */}
            <div className="lg:col-span-8 space-y-5">
              <div className="card overflow-hidden">
                <div className="aspect-video bg-slate-950">
                  {activeLesson ? (
                    ytEmbed ? (
                      <iframe
                        src={ytEmbed}
                        title={activeLesson.title}
                        className="h-full w-full"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        key={activeLesson._id}
                        src={activeLesson.videoUrl}
                        controls
                        className="h-full w-full"
                        onEnded={() => {
                          if (enrollment && !isLessonCompleted) toggleCompletion(true);
                        }}
                      />
                    )
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400 text-sm">
                      No video lessons uploaded for this course yet.
                    </div>
                  )}
                </div>

                {activeLesson && (
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                          Lesson {currentIdx + 1} of {lessons.length} • {activeLesson.durationMinutes} min
                        </span>
                        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                          {activeLesson.title}
                        </h2>
                      </div>

                      {enrollment && user?.role === 'student' && (
                        <button
                          onClick={() => toggleCompletion(!isLessonCompleted)}
                          disabled={updatingProgress}
                          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                            isLessonCompleted
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'btn-primary'
                          }`}
                        >
                          <CheckCircle2 className="h-4.5 w-4.5" />
                          {isLessonCompleted ? 'Completed' : 'Mark Complete'}
                        </button>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {activeLesson.description || 'Watch the lecture and download attached notes below.'}
                    </p>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                      <button
                        disabled={!prevLesson}
                        onClick={() => prevLesson && navigate(`/learn/${courseId}/${prevLesson._id}`)}
                        className="btn-secondary py-2 text-xs disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" /> Previous Lesson
                      </button>
                      <button
                        disabled={!nextLesson}
                        onClick={() => nextLesson && navigate(`/learn/${courseId}/${nextLesson._id}`)}
                        className="btn-secondary py-2 text-xs disabled:opacity-40"
                      >
                        Next Lesson <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Study Materials & PDF Notes */}
              <div className="card p-5 sm:p-6 space-y-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  PDF Notes &amp; Study Materials
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ...(activeLesson?.resources || []),
                    ...(course?.resources || []),
                  ].map((res, i) => (
                    <a
                      key={res._id || i}
                      href={res.fileUrl}
                      download
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-800 dark:hover:bg-slate-800/60 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="h-5 w-5 shrink-0 text-blue-600" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {res.title}
                          </p>
                          <p className="text-xs text-slate-500">{res.fileType || 'PDF'}</p>
                        </div>
                      </div>
                      <Download className="h-4 w-4 shrink-0 text-slate-400" />
                    </a>
                  ))}
                  {!(activeLesson?.resources?.length || course?.resources?.length) && (
                    <p className="text-sm text-slate-500 col-span-2">
                      No downloadable PDFs attached to this course yet.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar: Lesson Playlist + Course Quizzes & Assignments */}
            <div className="lg:col-span-4 space-y-5">
              <div className="card p-5 space-y-4">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2">
                    Course Content ({lessons.length})
                  </h3>
                  {enrollment && <ProgressBar value={enrollment.progressPercentage} />}
                </div>

                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {lessons.map((lesson, idx) => {
                    const active = activeLesson?._id === lesson._id;
                    const done = completedIds.has(lesson._id.toString());
                    return (
                      <button
                        key={lesson._id}
                        onClick={() => navigate(`/learn/${courseId}/${lesson._id}`)}
                        className={`w-full flex items-start gap-3 rounded-xl p-3 text-left transition ${
                          active
                            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2
                            className={`h-4.5 w-4.5 shrink-0 mt-0.5 ${
                              active ? 'text-white' : 'text-emerald-500'
                            }`}
                          />
                        ) : (
                          <Circle
                            className={`h-4.5 w-4.5 shrink-0 mt-0.5 ${
                              active ? 'text-white/80' : 'text-slate-400'
                            }`}
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold line-clamp-2">
                            {idx + 1}. {lesson.title}
                          </p>
                          <p
                            className={`text-xs mt-0.5 ${
                              active ? 'text-blue-100' : 'text-slate-500'
                            }`}
                          >
                            {lesson.durationMinutes} min
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Assessments Links */}
              <div className="card p-5 space-y-3">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Assessments &amp; Practice
                </h3>
                {courseQuizzes.map((q) => (
                  <Link
                    key={q._id}
                    to={`/quizzes/${q._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:border-purple-400 dark:border-slate-800 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <HelpCircle className="h-4.5 w-4.5 text-purple-600" />
                      <div>
                        <p className="text-sm font-semibold">{q.title}</p>
                        <p className="text-xs text-slate-500">
                          {q.questions?.length} questions • {q.timeLimitMinutes} min
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-purple-600">Take Quiz</span>
                  </Link>
                ))}
                {courseAssignments.map((a) => (
                  <Link
                    key={a._id}
                    to="/assignments"
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:border-blue-400 dark:border-slate-800 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <ClipboardList className="h-4.5 w-4.5 text-blue-600" />
                      <div>
                        <p className="text-sm font-semibold">{a.title}</p>
                        <p className="text-xs text-slate-500">
                          Due {new Date(a.dueDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-blue-600">Open</span>
                  </Link>
                ))}
                {courseQuizzes.length === 0 && courseAssignments.length === 0 && (
                  <p className="text-xs text-slate-500">No quizzes or assignments in this course.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
