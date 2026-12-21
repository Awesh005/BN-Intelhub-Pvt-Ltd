import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Save,
  Upload,
  CheckCircle2,
  XCircle,
  Trash2,
  Eye,
  X,
  Send,
  Clock,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import {
  deleteSlotBooking,
  fetchAdminSlotBookings,
  fetchAdminSlotConfig,
  fetchPrograms,
  saveAdminSlotConfig,
  updateSlotBookingStatus,
  type ProgramRecord,
  type SlotBookingRecord,
} from '../lib/adminApi';
import LoadingProgress from './LoadingProgress';

interface BookSlotPanelProps {
  onToast: (msg: string) => void;
  onAuthError: (err: unknown) => void;
}

const STATUS_BADGE: Record<SlotBookingRecord['status'], string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export default function BookSlotPanel({ onToast, onAuthError }: BookSlotPanelProps) {
  const [subTab, setSubTab] = useState<'bookings' | 'settings'>('bookings');

  // Settings state
  const [enabled, setEnabled] = useState(true);
  const [buttonLabel, setButtonLabel] = useState('Book Your Slot');
  const [amount, setAmount] = useState('299');
  const [countdownEnd, setCountdownEnd] = useState('');
  const [upiId, setUpiId] = useState('');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);
  const [allPrograms, setAllPrograms] = useState<ProgramRecord[]>([]);
  const [savingConfig, setSavingConfig] = useState(false);

  // Bookings state
  const [bookings, setBookings] = useState<SlotBookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SlotBookingRecord | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, list, progs] = await Promise.all([
        fetchAdminSlotConfig(),
        fetchAdminSlotBookings(),
        fetchPrograms(),
      ]);
      setEnabled(cfg.enabled);
      setButtonLabel(cfg.button_label || 'Book Your Slot');
      setAmount(String(cfg.amount || 299));
      setCountdownEnd(cfg.countdown_end || '');
      setUpiId(cfg.upi_id || '');
      setQrUrl(cfg.qr_url);
      setSelectedCourseIds(cfg.course_ids || []);
      setBookings(list);
      setAllPrograms(progs.filter((p) => p.is_active));
    } catch (err) {
      onAuthError(err);
    } finally {
      setLoading(false);
    }
  }, [onAuthError]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleQrChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setQrFile(file);
    if (file) {
      setQrPreview(URL.createObjectURL(file));
    }
  };

  const toggleCourse = (id: number) => {
    setSelectedCourseIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const fd = new FormData();
      fd.append('enabled', enabled ? '1' : '0');
      fd.append('button_label', buttonLabel.trim() || 'Book Your Slot');
      fd.append('amount', amount || '299');
      fd.append('countdown_end', countdownEnd);
      fd.append('upi_id', upiId.trim());
      fd.append('course_ids', JSON.stringify(selectedCourseIds));
      if (qrFile) fd.append('qr_image', qrFile);

      const res = await saveAdminSlotConfig(fd);
      setQrUrl(res.data.qr_url);
      setQrFile(null);
      setQrPreview(null);
      onToast(res.message);
    } catch (err) {
      onAuthError(err);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAction = async (
    booking: SlotBookingRecord,
    status: 'confirmed' | 'rejected',
    sendMail: boolean
  ) => {
    setActionBusy(true);
    try {
      const res = await updateSlotBookingStatus(booking.id, {
        status,
        admin_notes: adminNote,
        send_mail: sendMail,
      });
      onToast(res.message);
      setBookings((prev) => prev.map((b) => (b.id === booking.id ? res.data : b)));
      setSelected(res.data);
    } catch (err) {
      onAuthError(err);
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this slot booking?')) return;
    try {
      await deleteSlotBooking(id);
      setBookings((prev) => prev.filter((b) => b.id !== id));
      if (selected?.id === id) setSelected(null);
      onToast('Booking deleted');
    } catch (err) {
      onAuthError(err);
    }
  };

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Book Slot Manager</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage countdown timer, QR code, live courses, and review ₹{amount} payment screenshots.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-white border border-slate-200 rounded-xl p-1 flex gap-1">
            {[
              { id: 'bookings' as const, label: `Bookings (${bookings.length})` },
              { id: 'settings' as const, label: 'Timer, QR & Courses' },
            ].map((t) => {
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="book-slot-subtab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-slate-900"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {subTab === 'bookings' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {pendingCount > 0 && (
            <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-xs font-medium text-amber-800">
              {pendingCount} registration(s) pending payment review.
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Fee</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7}>
                      <LoadingProgress label="Loading slot bookings..." />
                    </td>
                  </tr>
                ) : bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      No slot bookings yet.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => {
                        setSelected(b);
                        setAdminNote(b.admin_notes || '');
                      }}
                      className="hover:bg-orange-50/40 transition cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{b.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{b.name}</p>
                        <p className="text-xs text-slate-500">{b.email} • {b.mobile}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium">{b.course_name}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">₹{b.amount}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_BADGE[b.status]}`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(b.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected(b);
                              setAdminNote(b.admin_notes || '');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-orange-50 text-orange-700 hover:bg-orange-100 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Review
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDelete(b.id);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Timer, Button & QR */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-600" /> Widget &amp; Countdown Timer
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                />
                Show on Website
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Floating Button Label
                </label>
                <input
                  value={buttonLabel}
                  onChange={(e) => setButtonLabel(e.target.value)}
                  placeholder="Book Your Slot"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Registration Amount (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Countdown End Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={countdownEnd}
                onChange={(e) => setCountdownEnd(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                UPI ID (Optional)
              </label>
              <input
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="bnintelhub@upi"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Payment QR Code Image
              </label>
              <div className="flex items-center gap-4">
                <div className="w-28 h-28 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {qrPreview || qrUrl ? (
                    <img
                      src={qrPreview || qrUrl || ''}
                      alt="QR Preview"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <QrCode className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <label className="flex-1 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 hover:border-orange-500 p-4 text-center cursor-pointer transition">
                  <Upload className="w-5 h-5 text-orange-500 mb-1" />
                  <span className="text-xs font-semibold text-slate-700">
                    {qrFile ? qrFile.name : 'Upload QR Code (PNG/JPG)'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleQrChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savingConfig ? 'Saving Settings...' : 'Save Book Slot Settings'}
            </button>
          </div>

          {/* Live Courses Selection */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col">
            <h3 className="font-bold text-slate-900 mb-1">Live Courses for Slot Booking</h3>
            <p className="text-xs text-slate-500 mb-4">
              Select which courses/programs appear in the visitor&apos;s dropdown ({selectedCourseIds.length}{' '}
              selected).
            </p>
            <div className="flex-1 max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
              {allPrograms.map((p) => {
                const checked = selectedCourseIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm cursor-pointer transition ${
                      checked
                        ? 'bg-orange-50 border-orange-300 text-orange-900'
                        : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCourse(p.id)}
                        className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                      />
                      <span className="truncate font-medium">{p.title}</span>
                    </span>
                    <span className="text-[11px] uppercase tracking-wider text-slate-400 shrink-0">
                      {p.category}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      )}

      {/* Review Screenshot & Confirm Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            key="slot-review-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <div>
                  <h3 className="font-bold text-slate-900">Review Booking #{selected.id}</h3>
                  <p className="text-xs text-slate-500">{selected.course_name} • ₹{selected.amount}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2.5 text-sm">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-400">Name</p>
                    <p className="font-semibold text-slate-900">{selected.name}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-semibold uppercase text-slate-400">Contact</p>
                    <p className="text-slate-800">{selected.email}</p>
                    <p className="text-slate-800">{selected.mobile}</p>
                  </div>
                  {selected.college_or_company && (
                    <div className="rounded-xl bg-slate-50 p-3">
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        College / Company
                      </p>
                      <p className="text-slate-800">{selected.college_or_company}</p>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                      Note (included in confirmation email)
                    </label>
                    <textarea
                      rows={3}
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="e.g. Total course fee & batch start date..."
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <p className="text-xs font-semibold uppercase text-slate-500 mb-2">
                    Payment Screenshot
                  </p>
                  <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-2 flex items-center justify-center min-h-[220px]">
                    {selected.screenshot_url ? (
                      <a href={selected.screenshot_url} target="_blank" rel="noreferrer">
                        <img
                          src={selected.screenshot_url}
                          alt="Payment Screenshot"
                          className="max-h-72 rounded-lg object-contain"
                        />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">No screenshot</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleAction(selected, 'rejected', false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleAction(selected, 'confirmed', false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-3.5 py-2 text-sm font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Confirm Only
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleAction(selected, 'confirmed', true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    <Send className="w-4 h-4" /> Confirm &amp; Send Mail
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
