import { useState } from 'react';
import { Sun, Moon, Lock, Bell, ShieldCheck } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import api, { extractErrorMessage } from '../services/api';

export default function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const { theme, applyTheme } = useTheme();
  const { showToast } = useToast();

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [notifications, setNotifications] = useState({
    assignments: user?.preferences?.notifications?.assignments ?? true,
    announcements: user?.preferences?.notifications?.announcements ?? true,
    courseUpdates: user?.preferences?.notifications?.courseUpdates ?? true,
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      showToast('Password updated successfully!');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveNotifications = async () => {
    setSavingPrefs(true);
    try {
      const { data } = await api.put('/auth/settings', { theme, notifications });
      updateUserState(data.user);
      showToast('Notification preferences saved!');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Account Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Customize theme appearance, notification alerts, and password security.
          </p>
        </div>

        {/* Appearance */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sun className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-bold">Appearance</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { id: 'light', label: 'Light Mode', icon: Sun },
              { id: 'dark', label: 'Dark Mode', icon: Moon },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => applyTheme(opt.id)}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  theme === opt.id
                    ? 'border-blue-600 bg-blue-50/70 text-blue-700 dark:border-purple-500 dark:bg-purple-950/50 dark:text-purple-200'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                }`}
              >
                <opt.icon className="h-5 w-5" />
                <div>
                  <p className="text-sm font-bold">{opt.label}</p>
                  <p className="text-xs opacity-75">
                    {opt.id === 'light' ? 'Clean white & blue workspace' : 'Low-glare dark workspace'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Notifications */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-purple-600" />
            <h2 className="text-lg font-bold">Notification Preferences</h2>
          </div>

          <div className="space-y-3">
            {[
              { key: 'assignments', label: 'Assignment deadlines & grade alerts' },
              { key: 'announcements', label: 'Platform & instructor announcements' },
              { key: 'courseUpdates', label: 'New lesson & course material updates' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-3.5 dark:border-slate-800 cursor-pointer"
              >
                <span className="text-sm font-medium">{item.label}</span>
                <input
                  type="checkbox"
                  checked={notifications[item.key]}
                  onChange={(e) =>
                    setNotifications((p) => ({ ...p, [item.key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded text-blue-600"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <button onClick={handleSaveNotifications} disabled={savingPrefs} className="btn-secondary">
              {savingPrefs ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>

        {/* Security / Change Password */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold">Security &amp; Password</h2>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">Current Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, currentPassword: e.target.value })
                  }
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirmPassword: e.target.value })
                  }
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingPassword} className="btn-primary">
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
