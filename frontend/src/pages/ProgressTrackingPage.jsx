import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, BookOpen, Award, HelpCircle, PlayCircle } from 'lucide-react';
import { Bar } from 'react-chartjs-2';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import ProgressBar from '../components/common/ProgressBar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import LearningActivityChart from '../components/charts/LearningActivityChart';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';

export default function ProgressTrackingPage() {
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/progress')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const quizChartData = {
    labels: (data?.quizPerformance || []).map((q) =>
      q.label.length > 18 ? `${q.label.slice(0, 18)}...` : q.label
    ),
    datasets: [
      {
        label: 'Quiz Score %',
        data: (data?.quizPerformance || []).map((q) => q.percentage),
        backgroundColor: '#7c3aed',
        borderRadius: 8,
      },
    ],
  };

  return (
    <AppLayout>
      {loading ? (
        <LoadingSpinner label="Analyzing your learning progress..." />
      ) : (
        <div className="space-y-8 animate-fadeIn">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Progress Tracking
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Detailed breakdown of your course completions, lessons watched, and quiz mastery.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Overall Completion"
              value={`${data?.summary?.overallProgress ?? 0}%`}
              subtitle={`${data?.summary?.completedCount ?? 0} of ${data?.summary?.enrolledCount ?? 0} courses finished`}
              icon={TrendingUp}
              color="blue"
            />
            <StatCard
              title="Lessons Completed"
              value={data?.summary?.totalCompletedLessons ?? 0}
              subtitle="Across all courses"
              icon={BookOpen}
              color="purple"
            />
            <StatCard
              title="Average Quiz Score"
              value={`${data?.summary?.avgQuizScore ?? 0}%`}
              subtitle={`${data?.summary?.assignmentsSubmitted ?? 0} assignment(s) submitted`}
              icon={HelpCircle}
              color="amber"
            />
            <StatCard
              title="Certificates Earned"
              value={data?.summary?.certificatesEarned ?? 0}
              subtitle="Verified PDF credentials"
              icon={Award}
              color="emerald"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-6">
              <h2 className="mb-4 text-lg font-bold">Weekly Study Minutes</h2>
              <LearningActivityChart activity={data?.learningActivity || []} />
            </div>

            <div className="card p-6">
              <h2 className="mb-4 text-lg font-bold">Recent Quiz Scores (%)</h2>
              {data?.quizPerformance?.length ? (
                <div className="h-64">
                  <Bar
                    data={quizChartData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false } },
                      scales: {
                        x: {
                          grid: { display: false },
                          ticks: { color: isDark ? '#94a3b8' : '#64748b' },
                        },
                        y: {
                          beginAtZero: true,
                          max: 100,
                          grid: {
                            color: isDark ? 'rgba(148,163,184,0.12)' : 'rgba(148,163,184,0.2)',
                          },
                          ticks: { color: isDark ? '#94a3b8' : '#64748b' },
                        },
                      },
                    }}
                  />
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center text-sm text-slate-500">
                  Complete a quiz to visualize your score history.
                </div>
              )}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <h2 className="text-lg font-bold">Course-by-Course Breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70">
                  <tr>
                    <th className="px-6 py-3">Course</th>
                    <th className="px-6 py-3">Lessons</th>
                    <th className="px-6 py-3 w-56">Progress</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(data?.courseProgress || []).map((item) => (
                    <tr key={item.enrollmentId}>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {item.course?.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.course?.category?.name} • {item.course?.instructor?.name}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        {item.completedLessonsCount} / {item.totalLessonsCount}
                      </td>
                      <td className="px-6 py-4">
                        <ProgressBar value={item.progressPercentage} size="sm" />
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            item.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          }`}
                        >
                          {item.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          to={`/learn/${item.course?._id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          <PlayCircle className="h-4 w-4" /> Resume
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {(!data?.courseProgress || data.courseProgress.length === 0) && (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                        You haven&apos;t enrolled in any courses yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
