import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Eye, Search, Trash2, X, RefreshCw, ExternalLink } from 'lucide-react';
import type { EnquiryRecord, EnquiryStatus, EnquiryType } from '../lib/adminApi';
import LoadingProgress from './LoadingProgress';

interface EnquiryTableProps {
  type: EnquiryType;
  title: string;
  subtitle: string;
  records: EnquiryRecord[];
  loading: boolean;
  onRefresh: () => void;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  searchValue: string;
  statusFilter: string;
  onUpdate: (id: number, status: EnquiryStatus, adminNotes: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onExport: () => void;
}

const STATUS_STYLES: Record<EnquiryStatus, string> = {
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  contacted: 'bg-amber-50 text-amber-700 border-amber-200',
  in_progress: 'bg-purple-50 text-purple-700 border-purple-200',
  converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
};

const STATUS_OPTIONS: EnquiryStatus[] = ['new', 'contacted', 'in_progress', 'converted', 'closed'];

function displayName(r: EnquiryRecord): string {
  return r.full_name || r.name || '—';
}

function displayPhone(r: EnquiryRecord): string {
  return r.phone || r.mobile || r.contact_number || '—';
}

function displayProgramOrTopic(type: EnquiryType, r: EnquiryRecord): string {
  switch (type) {
    case 'contacts':
      return r.interest || 'General';
    case 'hero':
      return r.job_title || r.graduation_year || 'Callback';
    case 'bootcamps':
      return r.bootcamp || '—';
    case 'internships':
      return r.internship_program || '—';
    case 'services':
      return r.service || '—';
    case 'chatbot-leads':
      return r.interest || 'Internship';
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

const FIELD_LABELS: Record<string, string> = {
  full_name: 'Full Name',
  name: 'Name',
  company_name: 'Company Name',
  email: 'Email',
  phone: 'Phone',
  mobile: 'Mobile',
  contact_number: 'Contact Number',
  interest: 'Interest',
  message: 'Message',
  graduation_year: 'Graduation Year',
  job_title: 'Job Title',
  occupation: 'Occupation',
  bootcamp: 'Bootcamp',
  call_time: 'Preferred Call Time',
  dob: 'Date of Birth',
  education: 'Education',
  college_name: 'College Name',
  field_of_study: 'Field of Study',
  city: 'City',
  notes: 'Additional Notes',
  course_pursuing: 'Course Pursuing',
  semester_year: 'Semester / Year',
  internship_program: 'Internship Program',
  skills: 'Skills',
  skill_level: 'Skill Level',
  address: 'Address',
  service: 'Requested Service',
  ip_address: 'IP Address',
};

export default function EnquiryTable({
  type,
  title,
  subtitle,
  records,
  loading,
  onRefresh,
  onSearchChange,
  onStatusFilterChange,
  searchValue,
  statusFilter,
  onUpdate,
  onDelete,
  onExport,
}: EnquiryTableProps) {
  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('new');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const openDetails = (record: EnquiryRecord) => {
    setSelected(record);
    setEditStatus(record.status);
    setEditNotes(record.admin_notes ?? '');
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await onUpdate(selected.id, editStatus, editNotes);
      setSelected({ ...selected, status: editStatus, admin_notes: editNotes });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this submission permanently?')) return;
    await onDelete(id);
    if (selected?.id === id) setSelected(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, email, or company..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 outline-none focus:border-orange-500"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">Name</th>
                {type === 'services' && <th className="px-4 py-3 font-semibold">Company</th>}
                <th className="px-4 py-3 font-semibold">Email</th>
                {type !== 'chatbot-leads' && <th className="px-4 py-3 font-semibold">Phone</th>}
                <th className="px-4 py-3 font-semibold">Program / Topic</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Submitted</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && records.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    <LoadingProgress label="Loading submissions..." />
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                    No submissions found.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => openDetails(r)}
                    className="hover:bg-orange-50/40 transition cursor-pointer"
                  >
                    <td className="px-4 py-3 text-slate-400 font-mono text-xs">{r.id}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {displayName(r)}
                    </td>
                    {type === 'services' && (
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {r.company_name || '—'}
                      </td>
                    )}
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{r.email}</td>
                    {type !== 'chatbot-leads' && (
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {displayPhone(r)}
                      </td>
                    )}
                    <td className="px-4 py-3 text-slate-700 max-w-[200px] truncate">
                      {displayProgramOrTopic(type, r)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[r.status] || STATUS_STYLES.new}`}
                      >
                        {r.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(r.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetails(r);
                          }}
                          title="View Details"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(r.id);
                          }}
                          title="Delete"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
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

      {/* Details Slide-over Drawer */}
      <AnimatePresence>
        {selected && (
          <motion.div
            key="enquiry-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]"
          >
            <motion.div
              key="enquiry-drawer-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <div>
                  <h3 className="font-bold text-slate-900">Submission #{selected.id}</h3>
                  <p className="text-xs text-slate-500">{formatDate(selected.created_at)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                <div className="space-y-3">
                  {Object.entries(FIELD_LABELS).map(([key, label]) => {
                    const val = selected[key as keyof EnquiryRecord];
                    if (val === undefined || val === null || val === '') return null;
                    const formatted = Array.isArray(val) ? val.join(', ') : String(val);
                    return (
                      <div key={key} className="rounded-xl bg-slate-50 border border-slate-100 p-3 transition-colors hover:border-slate-200">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {label}
                        </p>
                        <p className="text-sm text-slate-800 mt-0.5 whitespace-pre-wrap break-words">
                          {formatted}
                        </p>
                      </div>
                    );
                  })}

                  {selected.logo_url && (
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                        Uploaded Logo
                      </p>
                      <a
                        href={selected.logo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600 hover:underline"
                      >
                        View Logo <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-200 pt-5 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Update Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-orange-500 transition-colors"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                      Admin Notes
                    </label>
                    <textarea
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Add follow-up notes, call outcome, batch details..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-orange-500 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
                <button
                  type="button"
                  onClick={() => handleDelete(selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 px-5 py-2 text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
