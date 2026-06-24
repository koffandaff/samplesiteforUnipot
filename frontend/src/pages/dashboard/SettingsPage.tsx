import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User, Shield, Smartphone, Bell, Globe, Monitor, Smartphone as DeviceIcon,
  X, Loader2, LogOut,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

interface Session {
  id: string; device: string; browser: string; ip: string; location: string; lastActive: string; isCurrent: boolean;
}

interface Device {
  id: string; name: string; type: string; lastUsed: string; isTrusted: boolean;
}

const mockSessions: Session[] = [
  { id: 's1', device: 'Windows 11', browser: 'Chrome 118', ip: '192.168.1.100', location: 'Mumbai, IN', lastActive: 'Just now', isCurrent: true },
  { id: 's2', device: 'iPhone 15', browser: 'Safari', ip: '192.168.1.101', location: 'Mumbai, IN', lastActive: '2 hours ago', isCurrent: false },
  { id: 's3', device: 'macOS Sonoma', browser: 'Firefox 119', ip: '203.0.113.45', location: 'Delhi, IN', lastActive: '3 days ago', isCurrent: false },
];

const mockDevices: Device[] = [
  { id: 'd1', name: 'John\'s iPhone', type: 'mobile', lastUsed: '2 hours ago', isTrusted: true },
  { id: 'd2', name: 'John\'s Laptop', type: 'desktop', lastUsed: 'Just now', isTrusted: true },
  { id: 'd3', name: 'Office PC', type: 'desktop', lastUsed: '1 week ago', isTrusted: false },
];

function SectionCard({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <motion.div variants={itemVariants} className="card-base p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center">
          <Icon className="w-5 h-5 text-primary-600" />
        </div>
        <h2 className="text-base font-semibold text-text">{title}</h2>
      </div>
      {children}
    </motion.div>
  );
}

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!enabled)}
      className={clsx(
        'relative w-11 h-6 rounded-full transition-colors flex-shrink-0',
        enabled ? 'bg-primary-600' : 'bg-surface-border',
      )}
    >
      <span className={clsx(
        'block w-5 h-5 bg-white rounded-full shadow-sm transition-transform mt-0.5',
        enabled ? 'translate-x-[22px]' : 'translate-x-0.5',
      )} />
    </button>
  );
}

export default function SettingsPage() {
  const [profile, setProfile] = useState({ firstName: 'John', lastName: 'Doe', email: 'john.doe@example.com', phone: '+1 (555) 123-4567' });
  const [editProfile, setEditProfile] = useState(false);
  const [profileForm, setProfileForm] = useState(profile);
  const [profileLoading, setProfileLoading] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ current: '', newPass: '', confirm: '' });
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [twoFactor, setTwoFactor] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState({ transactions: true, security: true, promotions: false, account: true });
  const [sessions, setSessions] = useState<Session[]>(mockSessions);
  const [devices, setDevices] = useState<Device[]>(mockDevices);
  const [sessionLoading, setSessionLoading] = useState<string | null>(null);
  const [deviceLoading, setDeviceLoading] = useState<string | null>(null);

  const handleProfileSave = () => {
    setProfileLoading(true);
    setTimeout(() => {
      setProfile(profileForm);
      setEditProfile(false);
      setProfileLoading(false);
      toast.success('Profile updated');
    }, 1000);
  };

  const handlePasswordChange = () => {
    if (!passwordForm.current || !passwordForm.newPass) { toast.error('Fill all fields'); return; }
    if (passwordForm.newPass !== passwordForm.confirm) { toast.error('Passwords do not match'); return; }
    if (passwordForm.newPass.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setPasswordLoading(true);
    setTimeout(() => {
      setPasswordForm({ current: '', newPass: '', confirm: '' });
      setPasswordLoading(false);
      toast.success('Password changed');
    }, 1500);
  };

  const revokeSession = (id: string) => {
    setSessionLoading(id);
    setTimeout(() => {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      setSessionLoading(null);
      toast.success('Session revoked');
    }, 1000);
  };

  const removeDevice = (id: string) => {
    setDeviceLoading(id);
    setTimeout(() => {
      setDevices((prev) => prev.filter((d) => d.id !== id));
      setDeviceLoading(null);
      toast.success('Device removed');
    }, 1000);
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="max-w-3xl mx-auto space-y-6">
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl font-bold text-text">Settings</h1>
        <p className="text-sm text-text-secondary mt-0.5">Manage your account settings and preferences</p>
      </motion.div>

      <SectionCard icon={User} title="Profile">
        {editProfile ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1">First Name</label>
                <input value={profileForm.firstName} onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })} className="input-base" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text mb-1">Last Name</label>
                <input value={profileForm.lastName} onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })} className="input-base" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Email</label>
              <input value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} className="input-base" />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Phone</label>
              <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="input-base" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setEditProfile(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleProfileSave} disabled={profileLoading} className="btn-primary flex items-center gap-2">
                {profileLoading && <Loader2 className="w-4 h-4 animate-spin" />} Save Changes
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'First Name', value: profile.firstName },
                { label: 'Last Name', value: profile.lastName },
                { label: 'Email', value: profile.email },
                { label: 'Phone', value: profile.phone },
              ].map((field) => (
                <div key={field.label} className="p-3 rounded-lg bg-surface border border-surface-border">
                  <p className="text-xs text-text-secondary mb-0.5">{field.label}</p>
                  <p className="text-sm font-medium text-text">{field.value}</p>
                </div>
              ))}
            </div>
            <button onClick={() => setEditProfile(true)} className="btn-secondary">Edit Profile</button>
          </div>
        )}
      </SectionCard>

      <SectionCard icon={Shield} title="Security">
        <div className="space-y-5">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-text">Change Password</h3>
            <div className="relative">
              <input
                type={showPasswords ? 'text' : 'password'} placeholder="Current password" value={passwordForm.current}
                onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                className="input-base pr-10"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <input
                  type={showPasswords ? 'text' : 'password'} placeholder="New password" value={passwordForm.newPass}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPass: e.target.value })}
                  className="input-base pr-10"
                />
              </div>
              <div className="relative">
                <input
                  type={showPasswords ? 'text' : 'password'} placeholder="Confirm new password" value={passwordForm.confirm}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                  className="input-base pr-10"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={showPasswords} onChange={() => setShowPasswords(!showPasswords)} className="w-4 h-4 rounded border-surface-border text-primary-600" />
                <span className="text-xs text-text-secondary">Show passwords</span>
              </label>
              <button onClick={handlePasswordChange} disabled={passwordLoading} className="btn-primary text-xs flex items-center gap-1.5">
                {passwordLoading && <Loader2 className="w-3 h-3 animate-spin" />} Update Password
              </button>
            </div>
          </div>

          <div className="border-t border-surface-border pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-text">Two-Factor Authentication</h3>
                <p className="text-xs text-text-secondary mt-0.5">Add an extra layer of security to your account</p>
              </div>
              <Toggle enabled={twoFactor} onChange={setTwoFactor} />
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard icon={Smartphone} title="Trusted Devices">
        <div className="space-y-3">
          {devices.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-4">No trusted devices</p>
          ) : (
            devices.map((device) => (
              <div key={device.id} className="flex items-center justify-between p-3 rounded-lg bg-surface border border-surface-border">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center">
                    {device.type === 'mobile' ? <DeviceIcon className="w-4 h-4 text-primary-600" /> : <Monitor className="w-4 h-4 text-primary-600" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text">{device.name}</p>
                    <p className="text-xs text-text-muted">Last used: {device.lastUsed}</p>
                  </div>
                </div>
                <button
                  onClick={() => removeDevice(device.id)}
                  disabled={deviceLoading === device.id}
                  className="p-1.5 rounded-md hover:bg-danger-50 text-text-secondary hover:text-danger-600 transition-colors"
                >
                  {deviceLoading === device.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                </button>
              </div>
            ))
          )}
        </div>
      </SectionCard>

      <SectionCard icon={Bell} title="Notification Preferences">
        <div className="space-y-3">
          {([
            { key: 'transactions', label: 'Transaction Alerts', desc: 'Get notified of deposits, withdrawals, and transfers' },
            { key: 'security', label: 'Security Alerts', desc: 'Login attempts, password changes, and security events' },
            { key: 'account', label: 'Account Updates', desc: 'Statement ready, interest changes, and account notices' },
            { key: 'promotions', label: 'Promotional Emails', desc: 'Offers, rewards, and marketing communications' },
          ] as const).map((item) => (
            <div key={item.key} className="flex items-center justify-between p-3 rounded-lg bg-surface border border-surface-border">
              <div>
                <p className="text-sm font-medium text-text">{item.label}</p>
                <p className="text-xs text-text-muted">{item.desc}</p>
              </div>
              <Toggle
                enabled={notifPrefs[item.key]}
                onChange={(v) => setNotifPrefs({ ...notifPrefs, [item.key]: v })}
              />
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard icon={Globe} title="Active Sessions">
        <div className="space-y-3">
          {sessions.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-4">No active sessions</p>
          ) : (
            sessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between p-3 rounded-lg bg-surface border border-surface-border">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center', session.isCurrent ? 'bg-success-50' : 'bg-surface-border')}>
                    <Monitor className={clsx('w-4 h-4', session.isCurrent ? 'text-success-600' : 'text-text-secondary')} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-text truncate">{session.device}</p>
                      {session.isCurrent && <span className="text-[10px] font-medium text-success-600 bg-success-50 px-1.5 py-0.5 rounded-full">Current</span>}
                    </div>
                    <p className="text-xs text-text-muted truncate">{session.browser} · {session.location} · {session.ip}</p>
                    <p className="text-xs text-text-muted">Active: {session.lastActive}</p>
                  </div>
                </div>
                {!session.isCurrent && (
                  <button
                    onClick={() => revokeSession(session.id)}
                    disabled={sessionLoading === session.id}
                    className="p-1.5 rounded-md hover:bg-danger-50 text-text-secondary hover:text-danger-600 transition-colors flex-shrink-0"
                    title="Revoke session"
                  >
                    {sessionLoading === session.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </SectionCard>
    </motion.div>
  );
}
