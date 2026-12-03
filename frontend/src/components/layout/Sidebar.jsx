import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  ClipboardList,
  HelpCircle,
  TrendingUp,
  Award,
  User,
  Settings,
  GraduationCap,
  X,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ mobileOpen, onClose }) {
  const { user } = useAuth();
  const role = user?.role || 'student';

  const studentNav = [
    { to: '/dashboard/student', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/courses', label: 'Browse Courses', icon: Compass },
    { to: '/my-courses', label: 'My Courses', icon: BookOpen },
    { to: '/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/quizzes', label: 'Quizzes', icon: HelpCircle },
    { to: '/progress', label: 'Progress Tracking', icon: TrendingUp },
    { to: '/certificates', label: 'Certificates', icon: Award },
  ];

  const instructorNav = [
    { to: '/dashboard/instructor', label: 'Instructor Studio', icon: PlusCircle },
    { to: '/my-courses', label: 'Manage Courses', icon: BookOpen },
    { to: '/assignments', label: 'Assignments & Grading', icon: ClipboardList },
    { to: '/quizzes', label: 'Quiz Builder', icon: HelpCircle },
    { to: '/courses', label: 'Course Catalog', icon: Compass },
  ];

  const adminNav = [
    { to: '/dashboard/admin', label: 'Admin Control', icon: ShieldCheck },
    { to: '/dashboard/instructor', label: 'Course Studio', icon: PlusCircle },
    { to: '/courses', label: 'All Courses', icon: Compass },
    { to: '/assignments', label: 'Assignments', icon: ClipboardList },
    { to: '/quizzes', label: 'Quizzes', icon: HelpCircle },
  ];

  const accountNav = [
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const primaryLinks =
    role === 'admin' ? adminNav : role === 'instructor' ? instructorNav : studentNav;

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-100'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-100 dark:border-slate-800">
        <Link to="/" className="flex items-center gap-2.5" onClick={onClose}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            SmartLearn
          </span>
        </Link>
        <button
          onClick={onClose}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
        <div>
          <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {role === 'admin' ? 'Administration' : role === 'instructor' ? 'Teaching' : 'Learning'}
          </p>
          <nav className="space-y-1">
            {primaryLinks.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass} onClick={onClose}>
                <item.icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Account
          </p>
          <nav className="space-y-1">
            {accountNav.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass} onClick={onClose}>
                <item.icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      <div className="border-t border-slate-100 p-4 dark:border-slate-800">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-xs font-bold text-white">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {user?.name}
            </p>
            <p className="truncate text-xs capitalize text-blue-600 dark:text-purple-400 font-medium">
              {role}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 animate-fadeIn">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
