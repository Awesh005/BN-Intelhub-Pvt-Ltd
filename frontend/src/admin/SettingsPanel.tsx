import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { KeyRound, Mail, Send, Eye, EyeOff, Save, CheckCircle2 } from 'lucide-react';
import {
  changeAdminPassword,
  fetchSmtpSettings,
  saveSmtpSettings,
  sendTestSmtpEmail,
  type SmtpSettings,
} from '../lib/adminApi';
import LoadingProgress from './LoadingProgress';

interface SettingsPanelProps {
  onToast: (msg: string) => void;
  onAuthError: (err: unknown) => void;
}

export default function SettingsPanel({ onToast, onAuthError }: SettingsPanelProps) {
  // Password reset state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // SMTP state
  const [smtp, setSmtp] = useState<SmtpSettings>({
    host: '',
    port: '587',
    encryption: 'tls',
    username: '',
    password: '',
    has_password: false,
    from_address: '',
    from_name: 'BN Intelhub',
  });
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [loadingSmtp, setLoadingSmtp] = useState(true);
  const [savingSmtp, setSavingSmtp] = useState(false);

  // Test email state
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    let active = true;
    fetchSmtpSettings()
      .then((data) => {
        if (!active) return;
        setSmtp({
          host: data.host || '',
          port: data.port || '587',
          encryption: data.encryption || 'tls',
          username: data.username || '',
          password: '',
          has_password: Boolean(data.has_password),
          from_address: data.from_address || '',
          from_name: data.from_name || 'BN Intelhub',
        });
      })
      .catch((err) => {
        if (active) onAuthError(err);
      })
      .finally(() => {
        if (active) setLoadingSmtp(false);
      });
    return () => {
      active = false;
    };
  }, [onAuthError]);

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      onToast('New password and confirm password do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const msg = await changeAdminPassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirmation: confirmPassword,
      });
      onToast(msg);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      onAuthError(err);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSmtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSmtp(true);
    try {
      const res = await saveSmtpSettings(smtp);
      setSmtp((prev) => ({ ...prev, password: '', has_password: res.has_password }));
      onToast(res.message);
    } catch (err) {
      onAuthError(err);
    } finally {
      setSavingSmtp(false);
    }
  };

  const handleSendTest = async (e: FormEvent) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    setSendingTest(true);
    try {
      const msg = await sendTestSmtpEmail(testEmail.trim());
      onToast(msg);
    } catch (err) {
      onAuthError(err);
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Reset your admin password and configure SMTP email settings.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Password Reset Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">Reset Admin Password</h3>
              <p className="text-xs text-slate-500">Minimum 8 characters required</p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-11 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((p) => !p)}
                  aria-label="Toggle current password"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-11 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((p) => !p)}
                  aria-label="Toggle new password"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Confirm New Password
              </label>
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
              />
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={savingPassword}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savingPassword ? 'Updating...' : 'Update Password'}
            </motion.button>
          </form>
        </motion.div>

        {/* SMTP Setup Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05 }}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">SMTP Email Setup</h3>
                <p className="text-xs text-slate-500">Stored encrypted in MySQL database</p>
              </div>
            </div>
            {smtp.has_password && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="w-3 h-3" /> Configured
              </span>
            )}
          </div>

          {loadingSmtp ? (
            <LoadingProgress label="Loading SMTP settings..." />
          ) : (
            <>
              <form onSubmit={handleSmtpSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      SMTP Host
                    </label>
                    <input
                      required
                      value={smtp.host}
                      onChange={(e) => setSmtp({ ...smtp, host: e.target.value })}
                      placeholder="smtp.gmail.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Port
                    </label>
                    <input
                      required
                      type="number"
                      value={smtp.port}
                      onChange={(e) => setSmtp({ ...smtp, port: e.target.value })}
                      placeholder="587"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Encryption
                    </label>
                    <select
                      value={smtp.encryption}
                      onChange={(e) =>
                        setSmtp({ ...smtp, encryption: e.target.value as SmtpSettings['encryption'] })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                    >
                      <option value="tls">TLS (Recommended - 587)</option>
                      <option value="ssl">SSL (465)</option>
                      <option value="none">None</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      SMTP Username
                    </label>
                    <input
                      value={smtp.username}
                      onChange={(e) => setSmtp({ ...smtp, username: e.target.value })}
                      placeholder="you@gmail.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    SMTP Password / App Password
                  </label>
                  <div className="relative">
                    <input
                      type={showSmtpPass ? 'text' : 'password'}
                      value={smtp.password || ''}
                      onChange={(e) => setSmtp({ ...smtp, password: e.target.value })}
                      placeholder={smtp.has_password ? 'Saved — leave blank to keep existing' : 'Enter SMTP password'}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-11 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSmtpPass((p) => !p)}
                      aria-label="Toggle SMTP password"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      From Email
                    </label>
                    <input
                      required
                      type="email"
                      value={smtp.from_address}
                      onChange={(e) => setSmtp({ ...smtp, from_address: e.target.value })}
                      placeholder="noreply@bnintelhub.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      From Name
                    </label>
                    <input
                      required
                      value={smtp.from_name}
                      onChange={(e) => setSmtp({ ...smtp, from_name: e.target.value })}
                      placeholder="BN Intelhub"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                    />
                  </div>
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  disabled={savingSmtp}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {savingSmtp ? 'Saving...' : 'Save SMTP Settings'}
                </motion.button>
              </form>

              <form onSubmit={handleSendTest} className="pt-5 border-t border-slate-100 space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Send Test Email
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    required
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Enter email to test SMTP"
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-orange-500 focus:bg-white transition"
                  />
                  <button
                    type="submit"
                    disabled={sendingTest}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {sendingTest ? 'Sending...' : 'Send Test'}
                  </button>
                </div>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
