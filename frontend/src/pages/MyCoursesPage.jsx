import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Award, ArrowRight, PlayCircle } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import CourseCard from '../components/common/CourseCard';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function MyCoursesPage() {
  const { user } = useAuth();
  const isInstructor = user?.role === 'instructor';

  const [enrollments, setEnrollments] = useState([]);
  const [teachingCourses, setTeachingCourses] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (isInstructor) {
      api
        .get('/courses/my-teaching')
        .then((res) => setTeachingCourses(res.data.courses || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      api
        .get('/enrollments/my')
        .then((res) => setEnrollments(res.data.enrollments || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [isInstructor]);

  const filteredEnrollments = enrollments.filter((e) => {
    if (tab === 'in_progress') return e.status !== 'completed';
    if (tab === 'completed') return e.status === 'completed';
    return true;
  });

  return (
    <AppLayout>
      <div className="space-y-6 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {isInstructor ? 'My Authored Courses' : 'My Courses'}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {isInstructor
                ? 'Courses you have created and published on SmartLearn.'
                : 'Continue watching your enrolled courses and track completion.'}
            </p>
          </div>
          {isInstructor ? (
            <Link to="/dashboard/instructor" className="btn-primary">
              Open Course Studio <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link to="/courses" className="btn-primary">
              Browse More Courses <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {!isInstructor && (
          <div className="flex gap-2">
            {[
              { id: 'all', label: `All (${enrollments.length})` },
              {
                id: 'in_progress',
                label: `In Progress (${enrollments.filter((e) => e.status !== 'completed').length})`,
              },
              {
                id: 'completed',
                label: `Completed (${enrollments.filter((e) => e.status === 'completed').length})`,
              },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading your courses..." />
        ) : isInstructor ? (
          teachingCourses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No courses created yet"
              description="Visit the Instructor Studio to create and publish your first course."
              action={
                <Link to="/dashboard/instructor" className="btn-primary">
                  Go to Instructor Studio
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {teachingCourses.map((c) => (
                <CourseCard key={c._id} course={c} />
              ))}
            </div>
          )
        ) : filteredEnrollments.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No courses in this view"
            description="Browse the SmartLearn catalog to enroll in a new course."
            action={
              <Link to="/courses" className="btn-primary">
                Browse Courses
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEnrollments.map((en) => (
              <div key={en._id} className="flex flex-col gap-2">
                <CourseCard
                  course={{ ...en.course, lessonCount: en.totalLessons }}
                  showProgress
                  progressValue={en.progressPercentage}
                />
                {en.certificate && (
                  <Link
                    to="/certificates"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <Award className="h-4 w-4" /> Certificate Earned ({en.certificate.certificateId})
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
