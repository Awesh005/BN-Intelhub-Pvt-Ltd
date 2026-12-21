import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getApiBase, loginAdmin, type AdminUser } from '../lib/adminApi';

interface AdminLoginProps {
  onSuccess: (user: AdminUser) => void;
}

export default function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('admin@bnintelhub.com');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await loginAdmin(email.trim(), password);
      onSuccess(user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to login.';
      setError(
        message.includes('Failed to fetch')
          ? `Laravel API (${getApiBase()}) reachable nahi hai. Backend me "php artisan serve" start karke dobara try karo.`
          : message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 flex items-center justify-center p-4 overflow-hidden">
      {/* Responsive background images */}
      <img
        src="/Midnight%20Blue%20Glass%20Ribbons.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none hidden sm:block absolute inset-0 w-full h-full object-cover object-center"
      />
      <img
        src="/Navy%20and%20tangerine%20glass%20ribbons.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none block sm:hidden absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Subtle dark overlay for crisp text readability */}
      <div className="pointer-events-none absolute inset-0 bg-slate-950/35 backdrop-blur-[1px]" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.08, type: 'spring', stiffness: 260, damping: 20 }}
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-600/30 mb-4"
          >
            <ShieldCheck className="w-7 h-7" />
          </motion.div>
          <h1 className="text-2xl font-bold text-white tracking-tight">BN Intelhub Admin</h1>
          <p className="text-sm text-slate-400 mt-1">
            Sign in to manage programs, CMS &amp; all form submissions
          </p>
        </div>

        <div className="bg-white/94 backdrop-blur-xl rounded-2xl shadow-2xl p-6 sm:p-8 border border-white/30">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.25 }}
                className="mb-5 overflow-hidden"
              >
                <div className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@bnintelhub.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20 transition-all duration-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20 transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition-colors duration-200 shadow-sm shadow-orange-600/25 cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </motion.button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            Default Laravel login: <code className="text-slate-600">admin@bnintelhub.com</code> /{' '}
            <code className="text-slate-600">ChangeMe@123</code>
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-slate-400 hover:text-white transition-colors duration-200">
            &larr; Back to BN Intelhub Website
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
