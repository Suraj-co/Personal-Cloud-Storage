// SettingsPage.tsx
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, User, Lock, HardDrive, Bell } from 'lucide-react';
import { useAuthStore } from '../store';
import { authAPI } from '../services/api';
import { formatBytes } from '../utils/helpers';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authAPI.updateProfile({ name });
      updateUser({ name: res.data.data.name });
      toast.success('Profile updated');
    } catch { toast.error('Update failed'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) { toast.error('Passwords do not match'); return; }
    setSaving(true);
    try {
      await authAPI.changePassword({ currentPassword: passwords.current, newPassword: passwords.new });
      setPasswords({ current: '', new: '', confirm: '' });
      toast.success('Password changed');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setSaving(false); }
  };

  const storagePercent = user ? Math.round((user.storageUsed / user.storageLimit) * 100) : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-6 h-6 text-accent" />
        <h1 className="text-2xl font-display font-semibold text-text-primary">Settings</h1>
      </div>

      {/* Profile */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <User className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Profile</h2>
        </div>
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-text-secondary block mb-1.5">Display Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary block mb-1.5">Email</label>
            <input value={user?.email} disabled className="input opacity-50 cursor-not-allowed" />
            <p className="text-xs text-text-muted mt-1">Email cannot be changed</p>
          </div>
          <button type="submit" disabled={saving} className="btn-primary text-sm h-9 px-6">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Storage */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <HardDrive className="w-4 h-4 text-neon-purple" />
          <h2 className="text-sm font-semibold text-text-primary">Storage</h2>
        </div>
        <div>
          <div className="flex justify-between mb-2">
            <span className="text-xs text-text-muted">Used</span>
            <span className="text-xs text-text-secondary">{storagePercent}%</span>
          </div>
          <div className="w-full bg-border rounded-full h-2 mb-2">
            <motion.div className="h-2 rounded-full bg-gradient-to-r from-accent to-neon-purple"
              initial={{ width: 0 }} animate={{ width: `${Math.min(storagePercent, 100)}%` }} transition={{ duration: 1 }} />
          </div>
          <p className="text-xs text-text-muted">
            {formatBytes(user?.storageUsed || 0)} used of {formatBytes(user?.storageLimit || 0)}
          </p>
        </div>
      </div>

      {/* Password */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Lock className="w-4 h-4 text-neon-green" />
          <h2 className="text-sm font-semibold text-text-primary">Change Password</h2>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-3">
          {(['current', 'new', 'confirm'] as const).map((field) => (
            <div key={field}>
              <label className="text-xs font-medium text-text-secondary block mb-1.5 capitalize">
                {field === 'confirm' ? 'Confirm New Password' : `${field} Password`}
              </label>
              <input type="password" value={passwords[field]} onChange={(e) => setPasswords({ ...passwords, [field]: e.target.value })} className="input" placeholder="••••••••" />
            </div>
          ))}
          <button type="submit" disabled={saving} className="btn-primary text-sm h-9 px-6">
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
