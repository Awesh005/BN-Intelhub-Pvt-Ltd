import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Upload, CheckCircle2, Clock, Copy, Check, QrCode, ShieldCheck, Trash2, ArrowUpRight } from 'lucide-react';
import { getApiBase, safeParseJson, type SlotBookingConfig } from '../lib/adminApi';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calcTimeLeft(targetIso: string): TimeLeft | null {
  if (!targetIso) return null;
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return null;
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1_000),
    expired: false,
  };
}

export default function BookSlotWidget() {
  const [config, setConfig] = useState<SlotBookingConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    college_or_company: '',
    course_name: '',
    website: '',
  });
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${getApiBase()}/slot-booking/config`, { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.data) return;
        const cfg = json.data as SlotBookingConfig;
        setConfig(cfg);
        if (cfg.courses.length > 0) {
          setForm((prev) => ({ ...prev, course_name: prev.course_name || cfg.courses[0].title }));
        }
      })
      .catch(() => {
        // Hide widget gracefully if API is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!config?.countdown_end) {
      setTimeLeft(null);
      return;
    }
    const tick = () => setTimeLeft(calcTimeLeft(config.countdown_end));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [config?.countdown_end]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setScreenshot(file);
    setScreenshotPreview(file ? URL.createObjectURL(file) : null);
    setError(null);
  };

  const clearScreenshot = () => {
    setScreenshot(null);
    setScreenshotPreview(null);
  };

  const handleCopyUpi = () => {
    if (!config?.upi_id) return;
    navigator.clipboard.writeText(config.upi_id).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!screenshot) {
      setError('Please attach your payment screenshot before submitting.');
      return;
    }

    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('email', form.email.trim());
    fd.append('mobile', form.mobile.trim());
    fd.append('college_or_company', form.college_or_company.trim());
    fd.append('course_name', form.course_name);
    fd.append('website', form.website);
    fd.append('screenshot', screenshot);

    setSubmitting(true);
    try {
      const res = await fetch(`${getApiBase()}/slot-bookings`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: fd,
      });
      const rawText = await res.text();
      const json = safeParseJson<{ message?: string }>(rawText);
      if (!res.ok) {
        throw new Error(json?.message || 'Submission failed. Please check your details.');
      }
      setSuccessMessage(
        json?.message || 'We have received your registration form. Soon we will share the confirmation mail.'
      );
      setForm({
        name: '',
        email: '',
        mobile: '',
        college_or_company: '',
        course_name: config?.courses[0]?.title || '',
        website: '',
      });
      clearScreenshot();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!config || !config.enabled) return null;

  const formId = 'bn-book-slot-form';

  return (
    <>
      {/* Right-Edge Floating Tab with Flowing Orange + White Shine Wave */}
      <button
        type="button"
        data-cms-ui="true"
        onClick={() => {
          setSuccessMessage(null);
          setError(null);
          setIsOpen(true);
        }}
        className="bn-slot-tab fixed right-0 top-1/2 -translate-y-1/2 z-[9990] overflow-hidden flex items-center gap-2 rounded-l-xl bg-gradient-to-b from-orange-500 to-orange-600 hover:from-orange-500 hover:to-orange-500 text-white px-2.5 py-4 shadow-lg shadow-orange-600/40 border-y border-l border-orange-200/50 transition-all duration-200 hover:pr-3.5 cursor-pointer"
        style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
      >
        <span className="relative z-10 w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        <span className="relative z-10 text-[11px] sm:text-xs font-bold tracking-widest uppercase whitespace-nowrap drop-shadow-xs">
          {config.button_label || 'Book Your Slot'}
        </span>
      </button>

      {/* Editorial 2-Column Registration Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="book-slot-backdrop"
            data-cms-ui="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[100000] flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6 bg-slate-950/60 backdrop-blur-[3px]"
          >
            <motion.div
              key="book-slot-modal"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[90vh] bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Clean Top Header Bar */}
              <div className="shrink-0 px-5 sm:px-7 py-4 border-b border-slate-200 bg-white flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                      {config.button_label || 'Book Your Slot'}
                    </h2>
                    <span className="inline-flex items-center rounded-md bg-orange-50 border border-orange-200 px-2 py-0.5 text-xs font-semibold text-orange-700">
                      ₹{config.amount} Registration
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Fill your details, scan the QR to pay ₹{config.amount}, and attach the receipt.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close modal"
                  className="shrink-0 w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto overscroll-contain">
                {successMessage ? (
                  <div className="px-6 py-14 sm:py-20 text-center max-w-md mx-auto">
                    <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-4">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">Registration Received</h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{successMessage}</p>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="mt-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 text-sm font-semibold transition cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form
                    id={formId}
                    onSubmit={handleSubmit}
                    className="grid grid-cols-1 md:grid-cols-[1.15fr_0.85fr]"
                  >
                    {/* Honeypot */}
                    <input
                      type="text"
                      name="website"
                      value={form.website}
                      onChange={(e) => setForm({ ...form, website: e.target.value })}
                      className="hidden"
                      tabIndex={-1}
                      autoComplete="off"
                    />

                    {/* LEFT COLUMN: Student Details */}
                    <div className="p-5 sm:p-7 space-y-4">
                      {error && (
                        <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 font-medium">
                          {error}
                        </div>
                      )}

                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                          Your Details
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Full Name <span className="text-orange-600">*</span>
                            </label>
                            <input
                              required
                              value={form.name}
                              onChange={(e) => setForm({ ...form, name: e.target.value })}
                              placeholder="Enter your full name"
                              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Mobile Number <span className="text-orange-600">*</span>
                            </label>
                            <input
                              required
                              type="tel"
                              value={form.mobile}
                              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                              placeholder="+91 98765 43210"
                              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Email Address <span className="text-orange-600">*</span>
                            </label>
                            <input
                              required
                              type="email"
                              value={form.email}
                              onChange={(e) => setForm({ ...form, email: e.target.value })}
                              placeholder="you@example.com"
                              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              College / Company <span className="text-slate-400 font-normal">(Optional)</span>
                            </label>
                            <input
                              value={form.college_or_company}
                              onChange={(e) => setForm({ ...form, college_or_company: e.target.value })}
                              placeholder="Your college or workplace"
                              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition"
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Select Course / Program <span className="text-orange-600">*</span>
                        </label>
                        <select
                          required
                          value={form.course_name}
                          onChange={(e) => setForm({ ...form, course_name: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition"
                        >
                          <option value="" disabled>
                            -- Choose a live course --
                          </option>
                          {config.courses.map((c) => (
                            <option key={c.id} value={c.title}>
                              {c.title} {c.duration ? `(${c.duration})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Countdown Strip */}
                      {timeLeft && (
                        <div className="rounded-xl bg-orange-600 text-white px-4 py-3 shadow-md shadow-orange-600/25 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold min-w-0">
                            <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0" />
                            <Clock className="w-4 h-4 text-white shrink-0" />
                            <span className="truncate">
                              {timeLeft.expired ? 'Registration closed' : 'Seats closing in'}
                            </span>
                          </div>
                          {!timeLeft.expired && (
                            <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm font-extrabold shrink-0 tabular-nums">
                              {[
                                { k: 'd', v: timeLeft.days },
                                { k: 'h', v: timeLeft.hours },
                                { k: 'm', v: timeLeft.minutes },
                                { k: 's', v: timeLeft.seconds },
                              ].map((u) => (
                                <span
                                  key={u.k}
                                  className="rounded-lg bg-white text-slate-900 px-2 py-1 shadow-xs"
                                >
                                  {String(u.v).padStart(2, '0')}
                                  <span className="text-orange-600 font-bold ml-0.5 text-[11px]">{u.k}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Trust note + Desktop Submit */}
                      <div className="hidden md:block pt-2 space-y-3">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 text-white font-semibold py-3 text-sm transition cursor-pointer"
                        >
                          {submitting
                            ? 'Submitting Registration...'
                            : `Submit Registration · ₹${config.amount}`}
                        </button>
                        <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          Confirmation mail is sent manually after verifying your receipt.
                        </p>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: Payment QR & Screenshot Upload */}
                    <div className="bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 px-4 sm:px-6 md:p-7 py-5 flex flex-col gap-4 min-w-0">
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
                          Step 2 · Payment
                        </h3>
                        <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                          ₹{config.amount}
                        </span>
                      </div>

                      {/* QR Frame */}
                      <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-col items-center text-center">
                        {config.qr_url ? (
                          <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-lg border border-slate-100 bg-white p-1.5 flex items-center justify-center overflow-hidden">
                            <img
                              src={config.qr_url}
                              alt="Scan QR to pay"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="w-36 h-36 rounded-lg border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 p-3">
                            <QrCode className="w-7 h-7 mb-1.5" />
                            <span className="text-[11px]">QR not uploaded yet</span>
                          </div>
                        )}

                        {config.upi_id && (
                          <>
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              className="mt-3 max-w-full inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-slate-400 px-3 py-1.5 text-xs font-mono text-slate-700 transition cursor-pointer"
                            >
                              <span className="truncate">{config.upi_id}</span>
                              {copiedUpi ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                            </button>

                            <a
                              href={`upi://pay?pa=${encodeURIComponent(config.upi_id)}&pn=${encodeURIComponent('BN Intelhub')}&am=${encodeURIComponent(String(config.amount))}&cu=INR&tn=${encodeURIComponent(form.course_name ? `Slot Registration - ${form.course_name}` : 'Slot Registration')}`}
                              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white font-semibold py-2.5 px-4 text-xs sm:text-sm shadow-sm shadow-orange-600/20 transition"
                            >
                              Pay Now · ₹{config.amount}
                              <ArrowUpRight className="w-4 h-4 shrink-0" />
                            </a>
                            <p className="mt-1.5 text-[10px] text-slate-400">
                              Opens PhonePe, GPay, Paytm or any UPI app on mobile
                            </p>
                          </>
                        )}
                      </div>

                      {/* Payment Screenshot Upload */}
                      <div className="flex-1 flex flex-col">
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Payment Screenshot <span className="text-orange-600">*</span>
                        </label>
                        {screenshotPreview ? (
                          <div className="relative rounded-xl border border-emerald-200 bg-emerald-50/40 p-2.5 flex items-center gap-3">
                            <img
                              src={screenshotPreview}
                              alt="Receipt preview"
                              className="w-14 h-14 rounded-lg object-cover border border-white shadow-xs shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-800 truncate">
                                {screenshot?.name}
                              </p>
                              <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                                Attached successfully
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={clearScreenshot}
                              aria-label="Remove screenshot"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 hover:border-slate-900 bg-white px-4 py-5 text-center cursor-pointer transition">
                            <Upload className="w-5 h-5 text-slate-500 mb-1.5" />
                            <span className="text-xs font-semibold text-slate-800">
                              Upload payment receipt
                            </span>
                            <span className="text-[11px] text-slate-400 mt-0.5">
                              PNG, JPG or WEBP · Max 5 MB
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </form>
                )}
              </div>

              {/* Sticky Mobile Submit Bar */}
              {!successMessage && (
                <div className="md:hidden shrink-0 border-t border-slate-200 bg-white px-5 py-3.5 space-y-1.5">
                  <button
                    type="submit"
                    form={formId}
                    disabled={submitting}
                    className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60 text-white font-semibold py-3 text-sm transition cursor-pointer"
                  >
                    {submitting
                      ? 'Submitting Registration...'
                      : `Submit Registration · ₹${config.amount}`}
                  </button>
                  <p className="text-center text-[11px] text-slate-500">
                    Receipt is verified manually before confirmation mail.
                  </p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
