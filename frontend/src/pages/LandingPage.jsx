import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  ArrowRight,
  BookOpen,
  Award,
  Users,
  Video,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import CourseCard from '../components/common/CourseCard';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [stats, setStats] = useState({
    studentsCount: 0,
    instructorsCount: 0,
    coursesCount: 0,
    certificatesCount: 0,
  });
  const [featuredCourses, setFeaturedCourses] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/dashboard/public-stats'), api.get('/courses?sort=popular')])
      .then(([statsRes, coursesRes]) => {
        setStats(statsRes.data.stats || {});
        setFeaturedCourses((coursesRes.data.courses || []).slice(0, 3));
      })
      .catch(() => {});
  }, []);

  const dashboardPath = user ? `/dashboard/${user.role}` : '/login';

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              SmartLearn
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link to="/courses" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
              Courses
            </Link>
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
              Platform Features
            </a>
            <a href="#roles" className="hover:text-blue-600 dark:hover:text-blue-400 transition">
              For Teams & Schools
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 transition"
              aria-label="Toggle theme"
            >
              {isDark ? (
                <Sun className="h-4.5 w-4.5 text-amber-400" />
              ) : (
                <Moon className="h-4.5 w-4.5" />
              )}
            </button>

            {isAuthenticated ? (
              <Link to={dashboardPath} className="btn-primary">
                Go to Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary hidden sm:inline-flex">
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-white pt-16 pb-20 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center animate-slideUp">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 dark:border-purple-800/60 dark:bg-purple-950/50 dark:text-purple-300">
              <Sparkles className="h-3.5 w-3.5" />
              Modern Cloud-Ready Learning Management System
            </span>
            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              Learn Smarter, Teach Faster,{' '}
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Master Skills Online
              </span>
            </h1>
            <p className="mt-6 text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              SmartLearn unites interactive video courses, downloadable study guides, timed quizzes,
              instructor-graded assignments, and verified PDF certificates in one unified workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link to="/courses" className="btn-primary px-6 py-3 text-base">
                Explore Courses <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              <Link to="/register" className="btn-secondary px-6 py-3 text-base">
                Create Free Account
              </Link>
            </div>
          </div>

          {/* Live Platform Stats */}
          <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-4xl mx-auto">
            {[
              { label: 'Active Courses', value: stats.coursesCount, icon: BookOpen },
              { label: 'Registered Students', value: stats.studentsCount, icon: Users },
              { label: 'Expert Instructors', value: stats.instructorsCount, icon: GraduationCap },
              { label: 'Certificates Issued', value: stats.certificatesCount, icon: Award },
            ].map((item) => (
              <div
                key={item.label}
                className="card p-5 text-center hover:shadow-md transition"
              >
                <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-purple-950/60 dark:text-purple-400">
                  <item.icon className="h-5 w-5" />
                </div>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {item.value}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="py-16 bg-slate-50/70 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
                Popular Courses
              </h2>
              <p className="mt-2 text-slate-600 dark:text-slate-400">
                Hands-on curricula built by industry engineers and designers.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-purple-600 dark:text-blue-400"
            >
              View All Courses <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredCourses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        </div>
      </section>

      {/* Features & Roles */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Everything Required for Modern Online Education
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Built with dedicated workflows for Students, Instructors, and Administrators.
            </p>
          </div>

          <div id="roles" className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'For Students',
                icon: Video,
                accent: 'from-blue-600 to-blue-500',
                points: [
                  'HD video player with automatic progress tracking',
                  'Downloadable PDF study notes & resources',
                  'Timed quizzes with instant score breakdowns',
                  'Downloadable verified PDF completion certificates',
                ],
              },
              {
                title: 'For Instructors',
                icon: BookOpen,
                accent: 'from-purple-600 to-indigo-600',
                points: [
                  'Publish courses with custom video lessons & PDFs',
                  'Build multiple-choice quizzes with timers',
                  'Grade student assignments with detailed feedback',
                  'Track enrollment & completion analytics',
                ],
              },
              {
                title: 'For Administrators',
                icon: ShieldCheck,
                accent: 'from-blue-700 to-purple-700',
                points: [
                  'Manage student & instructor accounts and roles',
                  'Curate course categories & platform catalog',
                  'Monitor live student progress across courses',
                  'Publish announcements & export CSV reports',
                ],
              },
            ].map((roleCard) => (
              <div key={roleCard.title} className="card p-6 hover:shadow-lg transition">
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${roleCard.accent} text-white`}
                >
                  <roleCard.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {roleCard.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {roleCard.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-400"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-purple-400" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-blue-600 dark:text-purple-400" />
            <span className="font-bold text-slate-900 dark:text-white">SmartLearn LMS</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} SmartLearn Learning Management System. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
