import { useEffect, useState } from 'react';
import {
  Users,
  BookOpen,
  Award,
  TrendingUp,
  Plus,
  Trash2,
  Edit3,
  Download,
  Megaphone,
  FolderKanban,
  ShieldCheck,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ProgressBar from '../components/common/ProgressBar';
import {
  CategoryDistributionChart,
  RoleBreakdownChart,
  MonthlyEnrollmentChart,
} from '../components/charts/PlatformStatsCharts';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [adminData, setAdminData] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [reports, setReports] = useState([]);

  // Modals
  const [userModal, setUserModal] = useState(false);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    headline: '',
  });

  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', color: '#2563eb' });

  const [annModal, setAnnModal] = useState(false);
  const [annForm, setAnnForm] = useState({
    title: '',
    content: '',
    targetRole: 'all',
    priority: 'normal',
  });

  const [courseModal, setCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    category: '',
    difficulty: 'Beginner',
    duration: '6 hours',
    instructor: '',
    isPublished: true,
  });

  const loadAll = async () => {
    try {
      const [admRes, usrRes, crsRes, catRes, enrRes, annRes, repRes] = await Promise.all([
        api.get('/dashboard/admin'),
        api.get('/users'),
        api.get('/courses?includeUnpublished=true'),
        api.get('/categories'),
        api.get('/enrollments/all'),
        api.get('/announcements'),
        api.get('/dashboard/admin/reports'),
      ]);
      setAdminData(admRes.data);
      setUsers(usrRes.data.users || []);
      setCourses(crsRes.data.courses || []);
      setCategories(catRes.data.categories || []);
      setEnrollments(enrRes.data.enrollments || []);
      setAnnouncements(annRes.data.announcements || []);
      setReports(repRes.data.reports || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users', userForm);
      showToast('User created successfully.');
      setUserModal(false);
      setUserForm({ name: '', email: '', password: '', role: 'student', headline: '' });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleToggleUserActive = async (u) => {
    try {
      await api.put(`/users/${u._id}`, { isActive: !u.isActive });
      showToast(`User ${u.isActive ? 'suspended' : 'activated'}.`);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleChangeUserRole = async (u, role) => {
    try {
      await api.put(`/users/${u._id}`, { role });
      showToast(`Updated ${u.name}'s role to ${role}.`);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user permanently?')) return;
    try {
      await api.delete(`/users/${id}`);
      showToast('User deleted.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await api.put(`/categories/${editingCat._id}`, catForm);
        showToast('Category updated.');
      } else {
        await api.post('/categories', catForm);
        showToast('Category created.');
      }
      setCatModal(false);
      setEditingCat(null);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      showToast('Category deleted.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    try {
      if (editingCourse) {
        await api.put(`/courses/${editingCourse._id}`, courseForm);
        showToast('Course updated.');
      } else {
        await api.post('/courses', courseForm);
        showToast('Course created.');
      }
      setCourseModal(false);
      setEditingCourse(null);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteCourse = async (id) => {
    if (!window.confirm('Delete this course and all associated data?')) return;
    try {
      await api.delete(`/courses/${id}`);
      showToast('Course deleted.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await api.post('/announcements', annForm);
      showToast('Announcement published!');
      setAnnModal(false);
      setAnnForm({ title: '', content: '', targetRole: 'all', priority: 'normal' });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    try {
      await api.delete(`/announcements/${id}`);
      showToast('Announcement removed.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const exportCsvReport = () => {
    const header = [
      'Course Title',
      'Category',
      'Instructor',
      'Difficulty',
      'Enrolled',
      'Completed',
      'Avg Progress %',
      'Avg Quiz Score %',
      'Submissions',
      'Published',
    ];
    const rows = reports.map((r) => [
      `"${r.title.replace(/"/g, '""')}"`,
      `"${r.category}"`,
      `"${r.instructor}"`,
      r.difficulty,
      r.enrolled,
      r.completed,
      r.avgProgress,
      r.avgQuizScore,
      r.submissionsCount,
      r.isPublished ? 'Yes' : 'No',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartLearn-Platform-Report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = users.filter((u) => {
    const matchesRole = !userRoleFilter || u.role === userRoleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesQuery =
      !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  const instructorsList = users.filter((u) => u.role === 'instructor' || u.role === 'admin');

  const tabs = [
    { id: 'overview', label: 'Analytics Overview' },
    { id: 'users', label: `Users (${users.length})` },
    { id: 'courses', label: `Courses (${courses.length})` },
    { id: 'categories', label: `Categories (${categories.length})` },
    { id: 'progress', label: `Student Progress (${enrollments.length})` },
    { id: 'announcements', label: `Announcements (${announcements.length})` },
    { id: 'reports', label: 'Reports' },
  ];

  return (
    <AppLayout>
      {loading ? (
        <LoadingSpinner label="Loading Admin Control Center..." />
      ) : (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                <ShieldCheck className="h-4 w-4" /> System Administration
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Admin Control Center
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setUserModal(true)} className="btn-secondary text-xs">
                <Plus className="h-4 w-4" /> Add User
              </button>
              <button onClick={() => setAnnModal(true)} className="btn-primary text-xs">
                <Megaphone className="h-4 w-4" /> New Announcement
              </button>
            </div>
          </div>

          {/* Top KPI Cards */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Platform Users"
              value={adminData?.stats?.totalUsers ?? 0}
              subtitle={`${adminData?.stats?.totalStudents ?? 0} students • ${adminData?.stats?.totalInstructors ?? 0} instructors`}
              icon={Users}
              color="blue"
            />
            <StatCard
              title="Courses & Categories"
              value={adminData?.stats?.totalCourses ?? 0}
              subtitle={`${adminData?.stats?.totalCategories ?? 0} active categories`}
              icon={BookOpen}
              color="purple"
            />
            <StatCard
              title="Total Enrollments"
              value={adminData?.stats?.totalEnrollments ?? 0}
              subtitle={`${adminData?.stats?.completedEnrollments ?? 0} completed`}
              icon={TrendingUp}
              color="emerald"
            />
            <StatCard
              title="Certificates Issued"
              value={adminData?.stats?.totalCertificates ?? 0}
              subtitle={`Avg progress: ${adminData?.stats?.avgPlatformProgress ?? 0}%`}
              icon={Award}
              color="amber"
            />
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Overview Charts */}
          {activeTab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="card p-6 lg:col-span-2">
                <h2 className="mb-4 text-lg font-bold">Courses by Category</h2>
                <CategoryDistributionChart
                  dataPoints={adminData?.charts?.coursesPerCategory || []}
                />
              </div>
              <div className="card p-6">
                <h2 className="mb-4 text-lg font-bold">User Role Breakdown</h2>
                <RoleBreakdownChart breakdown={adminData?.charts?.roleBreakdown} />
              </div>
              <div className="card p-6 lg:col-span-3">
                <h2 className="mb-4 text-lg font-bold">Monthly Enrollments & Completions</h2>
                <MonthlyEnrollmentChart trends={adminData?.charts?.monthlyTrends || []} />
              </div>
            </div>
          )}

          {/* Tab 2: Users Management */}
          {activeTab === 'users' && (
            <div className="card overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 p-5 dark:border-slate-800">
                <div className="flex flex-wrap gap-3 flex-1">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name or email..."
                    className="input-field max-w-xs"
                  />
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="input-field max-w-[160px]"
                  >
                    <option value="">All Roles</option>
                    <option value="student">Students</option>
                    <option value="instructor">Instructors</option>
                    <option value="admin">Admins</option>
                  </select>
                </div>
                <button onClick={() => setUserModal(true)} className="btn-primary text-xs">
                  <Plus className="h-4 w-4" /> Add User
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70">
                    <tr>
                      <th className="px-6 py-3">User</th>
                      <th className="px-6 py-3">Role</th>
                      <th className="px-6 py-3">Enrolled</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.map((u) => (
                      <tr key={u._id}>
                        <td className="px-6 py-3.5">
                          <p className="font-semibold">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-6 py-3.5">
                          <select
                            value={u.role}
                            onChange={(e) => handleChangeUserRole(u, e.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold capitalize dark:border-slate-700 dark:bg-slate-800"
                          >
                            <option value="student">student</option>
                            <option value="instructor">instructor</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td className="px-6 py-3.5">{u.enrolledCount || 0}</td>
                        <td className="px-6 py-3.5">
                          <button
                            onClick={() => handleToggleUserActive(u)}
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.isActive
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Suspended'}
                          </button>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            onClick={() => handleDeleteUser(u._id)}
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                            title="Delete User"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Courses */}
          {activeTab === 'courses' && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">
                <h2 className="text-lg font-bold">All Platform Courses</h2>
                <button
                  onClick={() => {
                    setEditingCourse(null);
                    setCourseForm({
                      title: '',
                      description: '',
                      category: categories[0]?._id || '',
                      difficulty: 'Beginner',
                      duration: '6 hours',
                      instructor: instructorsList[0]?._id || '',
                      isPublished: true,
                    });
                    setCourseModal(true);
                  }}
                  className="btn-primary text-xs"
                >
                  <Plus className="h-4 w-4" /> Add Course
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70">
                    <tr>
                      <th className="px-6 py-3">Course</th>
                      <th className="px-6 py-3">Instructor</th>
                      <th className="px-6 py-3">Category</th>
                      <th className="px-6 py-3">Enrolled</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {courses.map((c) => (
                      <tr key={c._id}>
                        <td className="px-6 py-3.5 font-semibold">{c.title}</td>
                        <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">
                          {c.instructor?.name}
                        </td>
                        <td className="px-6 py-3.5">{c.category?.name}</td>
                        <td className="px-6 py-3.5">{c.enrollmentCount}</td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              c.isPublished
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {c.isPublished ? 'Published' : 'Draft'}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right space-x-1">
                          <button
                            onClick={() => {
                              setEditingCourse(c);
                              setCourseForm({
                                title: c.title,
                                description: c.description,
                                category: c.category?._id || '',
                                difficulty: c.difficulty,
                                duration: c.duration,
                                instructor: c.instructor?._id || '',
                                isPublished: c.isPublished,
                              });
                              setCourseModal(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(c._id)}
                            className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 4: Categories */}
          {activeTab === 'categories' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setEditingCat(null);
                    setCatForm({ name: '', description: '', color: '#2563eb' });
                    setCatModal(true);
                  }}
                  className="btn-primary text-xs"
                >
                  <Plus className="h-4 w-4" /> Add Category
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <div key={cat._id} className="card p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: cat.color || '#2563eb' }}
                          >
                            <FolderKanban className="h-4.5 w-4.5" />
                          </span>
                          <div>
                            <h3 className="font-bold">{cat.name}</h3>
                            <p className="text-xs text-slate-500">{cat.courseCount || 0} courses</p>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setEditingCat(cat);
                              setCatForm({
                                name: cat.name,
                                description: cat.description || '',
                                color: cat.color || '#2563eb',
                              });
                              setCatModal(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat._id)}
                            className="p-1.5 text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                        {cat.description || 'No description provided.'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 5: Student Progress Monitor */}
          {activeTab === 'progress' && (
            <div className="card overflow-hidden">
              <div className="border-b border-slate-100 p-5 dark:border-slate-800">
                <h2 className="text-lg font-bold">Student Progress Monitor</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70">
                    <tr>
                      <th className="px-6 py-3">Student</th>
                      <th className="px-6 py-3">Course</th>
                      <th className="px-6 py-3 w-56">Completion</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Last Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {enrollments.map((en) => (
                      <tr key={en._id}>
                        <td className="px-6 py-3.5">
                          <p className="font-semibold">{en.student?.name}</p>
                          <p className="text-xs text-slate-500">{en.student?.email}</p>
                        </td>
                        <td className="px-6 py-3.5 font-medium">{en.course?.title}</td>
                        <td className="px-6 py-3.5">
                          <ProgressBar value={en.progressPercentage} size="sm" />
                        </td>
                        <td className="px-6 py-3.5 capitalize">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              en.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            }`}
                          >
                            {en.status?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500">
                          {new Date(en.lastAccessedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 6: Announcements */}
          {activeTab === 'announcements' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setAnnModal(true)} className="btn-primary text-xs">
                  <Plus className="h-4 w-4" /> Publish Announcement
                </button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {announcements.map((a) => (
                  <div key={a._id} className="card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                          {a.targetRole} • {a.priority}
                        </span>
                        <h3 className="mt-2 font-bold text-slate-900 dark:text-white">{a.title}</h3>
                      </div>
                      <button
                        onClick={() => handleDeleteAnnouncement(a._id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{a.content}</p>
                    <p className="mt-3 text-xs text-slate-400">
                      Posted by {a.author?.name} • {new Date(a.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 7: Reports */}
          {activeTab === 'reports' && (
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-bold">Platform Performance Report</h2>
                  <p className="text-xs text-slate-500">
                    Real-time summary of enrollment, completion, quiz averages, and submissions.
                  </p>
                </div>
                <button onClick={exportCsvReport} className="btn-primary text-xs">
                  <Download className="h-4 w-4" /> Export CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/70">
                    <tr>
                      <th className="px-6 py-3">Course</th>
                      <th className="px-6 py-3">Instructor</th>
                      <th className="px-6 py-3">Enrolled</th>
                      <th className="px-6 py-3">Completed</th>
                      <th className="px-6 py-3">Avg Progress</th>
                      <th className="px-6 py-3">Avg Quiz</th>
                      <th className="px-6 py-3">Submissions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reports.map((r) => (
                      <tr key={r.courseId}>
                        <td className="px-6 py-3.5 font-semibold">{r.title}</td>
                        <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">
                          {r.instructor}
                        </td>
                        <td className="px-6 py-3.5">{r.enrolled}</td>
                        <td className="px-6 py-3.5">{r.completed}</td>
                        <td className="px-6 py-3.5 font-semibold text-blue-600 dark:text-blue-400">
                          {r.avgProgress}%
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-purple-600 dark:text-purple-400">
                          {r.avgQuizScore}%
                        </td>
                        <td className="px-6 py-3.5">{r.submissionsCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add User Modal */}
      <Modal isOpen={userModal} onClose={() => setUserModal(false)} title="Create New User">
        <form onSubmit={handleCreateUser} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={userForm.name}
            onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
            className="input-field"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={userForm.email}
            onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
            className="input-field"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={userForm.password}
            onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
            className="input-field"
          />
          <select
            value={userForm.role}
            onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
            className="input-field"
          >
            <option value="student">Student</option>
            <option value="instructor">Instructor</option>
            <option value="admin">Admin</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUserModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create User
            </button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={catModal}
        onClose={() => setCatModal(false)}
        title={editingCat ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Category Name"
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={3}
            placeholder="Category Description"
            value={catForm.description}
            onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            className="input-field"
          />
          <div>
            <label className="mb-1 block text-xs font-medium">Accent Color</label>
            <input
              type="color"
              value={catForm.color}
              onChange={(e) => setCatForm({ ...catForm, color: e.target.value })}
              className="h-10 w-20 rounded-lg border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCatModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      {/* Announcement Modal */}
      <Modal isOpen={annModal} onClose={() => setAnnModal(false)} title="Publish Announcement">
        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Announcement Title"
            value={annForm.title}
            onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={4}
            required
            placeholder="Announcement Content"
            value={annForm.content}
            onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
            className="input-field"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={annForm.targetRole}
              onChange={(e) => setAnnForm({ ...annForm, targetRole: e.target.value })}
              className="input-field"
            >
              <option value="all">All Users</option>
              <option value="student">Students Only</option>
              <option value="instructor">Instructors Only</option>
            </select>
            <select
              value={annForm.priority}
              onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value })}
              className="input-field"
            >
              <option value="normal">Normal Priority</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAnnModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Publish
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Course Modal */}
      <Modal
        isOpen={courseModal}
        onClose={() => setCourseModal(false)}
        title={editingCourse ? 'Edit Course' : 'Add Course'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveCourse} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Course Title"
            value={courseForm.title}
            onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={3}
            required
            placeholder="Course Description"
            value={courseForm.description}
            onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
            className="input-field"
          />
          <div className="grid grid-cols-2 gap-3">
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
            <select
              required
              value={courseForm.instructor}
              onChange={(e) => setCourseForm({ ...courseForm, instructor: e.target.value })}
              className="input-field"
            >
              {instructorsList.map((inst) => (
                <option key={inst._id} value={inst._id}>
                  {inst.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={courseForm.difficulty}
              onChange={(e) => setCourseForm({ ...courseForm, difficulty: e.target.value })}
              className="input-field"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
            <input
              type="text"
              value={courseForm.duration}
              onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
              placeholder="Duration (e.g., 6 hours)"
              className="input-field"
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={courseForm.isPublished}
              onChange={(e) => setCourseForm({ ...courseForm, isPublished: e.target.checked })}
            />
            Published
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCourseModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Course
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
