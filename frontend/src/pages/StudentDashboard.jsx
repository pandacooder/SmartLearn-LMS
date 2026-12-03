import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  TrendingUp,
  Calendar,
  ArrowRight,
  Bell,
  PlayCircle,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import ProgressBar from '../components/common/ProgressBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import LearningActivityChart from '../components/charts/LearningActivityChart';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/student')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppLayout>
      {loading ? (
        <LoadingSpinner label="Loading your learning dashboard..." />
      ) : (
        <div className="space-y-8 animate-fadeIn">
          {/* Welcome Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-6 sm:p-8 text-white shadow-lg">
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-blue-100">Student Learning Hub</p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">
                  Welcome back, {user?.name}!
                </h1>
                <p className="mt-2 max-w-xl text-sm text-blue-100">
                  Track your active courses, stay ahead of assignment deadlines, and keep your daily
                  learning momentum going.
                </p>
              </div>
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 shadow hover:bg-blue-50 transition shrink-0"
              >
                Explore Catalog <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* 4 Required KPI Cards */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Enrolled Courses"
              value={data?.stats?.totalEnrolled ?? 0}
              subtitle="Total active & finished"
              icon={BookOpen}
              color="blue"
            />
            <StatCard
              title="Completed Courses"
              value={data?.stats?.completedCourses ?? 0}
              subtitle={`${data?.stats?.certificatesCount ?? 0} certificate(s) earned`}
              icon={CheckCircle2}
              color="emerald"
            />
            <StatCard
              title="In Progress"
              value={data?.stats?.inProgressCourses ?? 0}
              subtitle="Currently studying"
              icon={Clock}
              color="purple"
            />
            <StatCard
              title="Overall Progress"
              value={`${data?.stats?.overallProgress ?? 0}%`}
              subtitle={`Avg Quiz Score: ${data?.stats?.avgQuizScore ?? 0}%`}
              icon={TrendingUp}
              color="blue"
            />
          </div>

          {/* Learning Activity Chart + Upcoming Deadlines */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Learning Activity (Last 7 Days)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Study minutes logged automatically across lessons & quizzes
                  </p>
                </div>
                <Link
                  to="/progress"
                  className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  Full Analytics
                </Link>
              </div>
              <LearningActivityChart activity={data?.learningActivity || []} />
            </div>

            <div className="card p-6 flex flex-col">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Upcoming Deadlines
                </h2>
                <Link
                  to="/assignments"
                  className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  View All
                </Link>
              </div>

              {!data?.upcomingAssignments?.length ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
                  <CheckCircle2 className="h-9 w-9 text-emerald-500 mb-2" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    All caught up!
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    No pending assignment deadlines right now.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.upcomingAssignments.map((a) => (
                    <Link
                      key={a._id}
                      to="/assignments"
                      className="block rounded-xl border border-slate-100 bg-slate-50 p-3.5 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-800/60 transition"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">
                        {a.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 truncate">{a.course?.title}</p>
                      <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-purple-600 dark:text-purple-400">
                        <Calendar className="h-3.5 w-3.5" />
                        Due {new Date(a.dueDate).toLocaleDateString()}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recently Accessed Courses + Announcements */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Recently Accessed Courses
                </h2>
                <Link
                  to="/my-courses"
                  className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                >
                  My Courses
                </Link>
              </div>

              {!data?.recentCourses?.length ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    You haven&apos;t enrolled in any courses yet.
                  </p>
                  <Link to="/courses" className="btn-primary mt-4">
                    Browse Courses
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {data.recentCourses.map((en) => (
                    <div
                      key={en._id}
                      className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                            {en.course?.category?.name || 'Course'}
                          </span>
                          <span className="text-xs font-medium text-slate-400">
                            {en.status === 'completed' ? 'Completed' : 'In Progress'}
                          </span>
                        </div>
                        <h3 className="mt-2 font-bold text-slate-900 dark:text-white line-clamp-1">
                          {en.course?.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {en.course?.instructor?.name}
                        </p>
                      </div>

                      <div className="mt-4 space-y-3">
                        <ProgressBar value={en.progressPercentage} size="sm" />
                        <Link
                          to={`/learn/${en.course?._id}`}
                          className="btn-secondary w-full py-2 text-xs"
                        >
                          <PlayCircle className="h-4 w-4 text-blue-600" />
                          {en.progressPercentage >= 100 ? 'Review Lessons' : 'Resume Learning'}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-6">
              <div className="mb-4 flex items-center gap-2">
                <Bell className="h-5 w-5 text-purple-600" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Announcements</h2>
              </div>
              {!data?.announcements?.length ? (
                <p className="text-sm text-slate-500 py-8 text-center">No recent announcements.</p>
              ) : (
                <div className="space-y-3">
                  {data.announcements.map((ann) => (
                    <div
                      key={ann._id}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {ann.title}
                        </h4>
                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                          {ann.priority}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                        {ann.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
