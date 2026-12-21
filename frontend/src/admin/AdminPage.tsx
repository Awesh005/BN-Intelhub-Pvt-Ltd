import { useCallback, useEffect, useState, type ElementType } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  BookOpen,
  Mail,
  PhoneCall,
  Rocket,
  GraduationCap,
  Briefcase,
  MessageSquare,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  ShieldCheck,
  Wand2,
  Settings,
  Ticket,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import AdminLogin from './AdminLogin';
import EnquiryTable from './EnquiryTable';
import ProgramsManager from './ProgramsManager';
import SettingsPanel from './SettingsPanel';
import BookSlotPanel from './BookSlotPanel';
import NotificationBell from './NotificationBell';
import { useCms } from '../cms/CmsContext';
import { invalidateProgramsCache } from '../lib/usePrograms';
import {
  clearAdminSession,
  createProgram,
  deleteEnquiry,
  deleteProgram,
  exportEnquiriesCsv,
  fetchEnquiries,
  fetchPrograms,
  fetchStats,
  getStoredToken,
  getStoredUser,
  logoutAdmin,
  updateEnquiry,
  updateProgram,
  type AdminUser,
  type EnquiryRecord,
  type EnquiryStats,
  type EnquiryStatus,
  type EnquiryType,
  type ProgramRecord,
} from '../lib/adminApi';

type TabId = 'overview' | 'programs' | 'book-slot' | 'messages' | 'settings';

const FORM_META: Record<EnquiryType, { label: string; title: string; subtitle: string; icon: ElementType }> = {
  contacts: {
    label: 'Contact Forms',
    title: 'Contact Form Submissions',
    subtitle: 'Messages and enquiries submitted from the Contact section.',
    icon: Mail,
  },
  hero: {
    label: 'Hero Callback',
    title: 'Hero Callback Requests',
    subtitle: 'Quick counselling / callback leads from the homepage hero form.',
    icon: PhoneCall,
  },
  bootcamps: {
    label: 'Bootcamp Forms',
    title: 'Bootcamp Applications',
    subtitle: 'Submissions from the Bootcamp Enquiry Modal.',
    icon: Rocket,
  },
  internships: {
    label: 'Internship Forms',
    title: 'Internship Applications',
    subtitle: 'Student applications from the Internship Enquiry Modal.',
    icon: GraduationCap,
  },
  services: {
    label: 'Service Enquiries',
    title: 'Service Enquiries',
    subtitle: 'Business / client enquiries with optional logo upload.',
    icon: Briefcase,
  },
  'chatbot-leads': {
    label: 'Chatbot Leads',
    title: 'Chatbot Leads',
    subtitle: 'Quick-apply leads captured inside the website chatbot.',
    icon: MessageSquare,
  },
};

const FORM_KEYS: EnquiryType[] = [
  'contacts',
  'hero',
  'bootcamps',
  'internships',
  'services',
  'chatbot-leads',
];

export default function AdminPage() {
  const { enterCmsMode } = useCms();
  const [user, setUser] = useState<AdminUser | null>(() => {
    const stored = getStoredUser();
    const token = getStoredToken();
    if (!stored || !token) {
      clearAdminSession();
      return null;
    }
    return stored;
  });
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [messageType, setMessageType] = useState<EnquiryType>('contacts');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [stats, setStats] = useState<EnquiryStats | null>(null);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [programs, setPrograms] = useState<ProgramRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }, []);

  const handleAuthError = useCallback(
    (err: unknown) => {
      const msg = err instanceof Error ? err.message : 'API request failed';
      showToast(msg);
      if (msg.toLowerCase().includes('session expired')) {
        setUser(null);
      }
    },
    [showToast]
  );

  const loadStats = useCallback(async () => {
    try {
      const s = await fetchStats();
      setStats(s);
    } catch (err) {
      handleAuthError(err);
    }
  }, [handleAuthError]);

  const loadPrograms = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchPrograms();
      setPrograms(list);
    } catch (err) {
      handleAuthError(err);
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  const loadEnquiryList = useCallback(
    async (type: EnquiryType) => {
      setLoading(true);
      try {
        const res = await fetchEnquiries(type, { status: statusFilter, search });
        setEnquiries(res.data);
      } catch (err) {
        handleAuthError(err);
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, search, handleAuthError]
  );

  useEffect(() => {
    if (!user) return;
    if (activeTab === 'settings' || activeTab === 'book-slot') return;
    void loadStats();
    if (activeTab === 'overview' || activeTab === 'programs') {
      void loadPrograms();
    } else if (activeTab === 'messages') {
      void loadEnquiryList(messageType);
    }
  }, [user, activeTab, messageType, loadStats, loadPrograms, loadEnquiryList]);

  const handleLoginSuccess = (loggedUser: AdminUser) => {
    setUser(loggedUser);
    setActiveTab('overview');
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setUser(null);
  };

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    setSearch('');
    setStatusFilter('all');
    setSidebarOpen(false);
  };

  const handleOpenMessageType = (type: EnquiryType) => {
    setMessageType(type);
    setActiveTab('messages');
    setSearch('');
    setStatusFilter('all');
    setSidebarOpen(false);
  };

  const handleUpdateEnquiry = async (id: number, status: EnquiryStatus, adminNotes: string) => {
    try {
      await updateEnquiry(messageType, id, { status, admin_notes: adminNotes });
      showToast('Enquiry updated');
      await loadEnquiryList(messageType);
      await loadStats();
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleDeleteEnquiry = async (id: number) => {
    try {
      await deleteEnquiry(messageType, id);
      showToast('Enquiry deleted');
      await loadEnquiryList(messageType);
      await loadStats();
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleCreateProgram = async (payload: Partial<ProgramRecord>) => {
    try {
      await createProgram(payload);
      invalidateProgramsCache();
      showToast('Program created');
      await loadPrograms();
    } catch (err) {
      handleAuthError(err);
      throw err;
    }
  };

  const handleUpdateProgram = async (id: number, payload: Partial<ProgramRecord>) => {
    try {
      await updateProgram(id, payload);
      invalidateProgramsCache();
      showToast('Program updated');
      await loadPrograms();
    } catch (err) {
      handleAuthError(err);
      throw err;
    }
  };

  const handleDeleteProgram = async (id: number) => {
    try {
      await deleteProgram(id);
      invalidateProgramsCache();
      showToast('Program deleted');
      await loadPrograms();
    } catch (err) {
      handleAuthError(err);
    }
  };

  if (!user) {
    return <AdminLogin onSuccess={handleLoginSuccess} />;
  }

  const activeProgramsCount = programs.filter((p) => p.is_active).length;

  const navItems: Array<{ id: TabId; label: string; icon: ElementType; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'programs', label: 'Programs', icon: BookOpen, badge: programs.length || undefined },
    { id: 'book-slot', label: 'Book Slot', icon: Ticket },
    { id: 'messages', label: 'Messages', icon: Mail, badge: stats?.new || undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            key="mobile-sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-950 text-slate-200 flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5 text-white font-bold tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-orange-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span>BN Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer ${
                  active ? 'text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-orange-600 shadow-sm shadow-orange-600/30"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`relative z-10 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      active ? 'bg-white/20 text-white' : 'bg-white/10 text-orange-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2.5">
          <div className="px-2">
            <p className="text-xs font-semibold text-white truncate">{user.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => enterCmsMode('/')}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-500 py-2.5 text-xs font-semibold text-white shadow-sm shadow-orange-600/30 transition cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" /> CMS Live Editor
          </button>
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-white/10 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 transition"
          >
            View Website <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-white/5 hover:bg-red-500/20 hover:text-red-300 py-2 text-xs font-medium text-slate-300 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-slate-900">
              {activeTab === 'overview'
                ? 'Dashboard Overview'
                : activeTab === 'programs'
                  ? 'Programs'
                  : activeTab === 'book-slot'
                    ? 'Book Slot'
                    : activeTab === 'messages'
                      ? 'Messages'
                      : 'Settings'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <NotificationBell
              onSelect={(item) => {
                if (item.type === 'book-slot') {
                  handleSelectTab('book-slot');
                } else {
                  handleOpenMessageType(item.type);
                }
              }}
            />
            <button
              type="button"
              onClick={() => enterCmsMode('/')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" /> Launch CMS
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Form Submissions', value: stats?.total ?? 0, color: 'text-slate-900' },
                      { label: 'New / Unread Leads', value: stats?.new ?? 0, color: 'text-orange-600' },
                      { label: 'Active Programs', value: activeProgramsCount, color: 'text-emerald-600' },
                      { label: 'Total Programs', value: programs.length, color: 'text-slate-900' },
                    ].map((card, idx) => (
                      <motion.div
                        key={card.label}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{ y: -2 }}
                        className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {card.label}
                        </p>
                        <p className={`text-3xl font-bold mt-2 ${card.color}`}>{card.value}</p>
                      </motion.div>
                    ))}
                  </div>

                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                      All Forms Breakdown
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {FORM_KEYS.map((key, idx) => {
                        const meta = FORM_META[key];
                        const Icon = meta.icon;
                        const counts = stats?.by_type[key] ?? { total: 0, new: 0 };
                        return (
                          <motion.button
                            key={key}
                            type="button"
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 + idx * 0.04, duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                            whileHover={{ y: -3 }}
                            whileTap={{ scale: 0.99 }}
                            onClick={() => handleOpenMessageType(key)}
                            className="text-left rounded-2xl bg-white border border-slate-200 hover:border-orange-400 hover:shadow-md p-5 transition-colors cursor-pointer group"
                          >
                            <div className="flex items-start justify-between">
                              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition-colors duration-200">
                                <Icon className="w-5 h-5" />
                              </div>
                              {counts.new > 0 && (
                                <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                  {counts.new} new
                                </span>
                              )}
                            </div>
                            <h3 className="font-bold text-slate-900 mt-4">{meta.label}</h3>
                            <p className="text-xs text-slate-500 mt-1">{meta.subtitle}</p>
                            <p className="text-sm font-semibold text-slate-700 mt-4">
                              {counts.total} total submissions &rarr;
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'programs' && (
                <ProgramsManager
                  programs={programs}
                  loading={loading}
                  onCreate={handleCreateProgram}
                  onUpdate={handleUpdateProgram}
                  onDelete={handleDeleteProgram}
                />
              )}

              {activeTab === 'book-slot' && (
                <BookSlotPanel onToast={showToast} onAuthError={handleAuthError} />
              )}

              {activeTab === 'messages' && (
                <div className="space-y-5">
                  <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-sm flex flex-wrap gap-1.5">
                    {FORM_KEYS.map((key) => {
                      const meta = FORM_META[key];
                      const Icon = meta.icon;
                      const isActive = messageType === key;
                      const counts = stats?.by_type[key] ?? { total: 0, new: 0 };
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleOpenMessageType(key)}
                          className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                            isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="messages-subtab-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-slate-900 shadow-sm"
                            />
                          )}
                          <Icon className="relative z-10 w-4 h-4 shrink-0" />
                          <span className="relative z-10 whitespace-nowrap">{meta.label}</span>
                          <span
                            className={`relative z-10 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : counts.new > 0
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {counts.total}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={messageType}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <EnquiryTable
                        type={messageType}
                        title={FORM_META[messageType].title}
                        subtitle={FORM_META[messageType].subtitle}
                        records={enquiries}
                        loading={loading}
                        onRefresh={() => void loadEnquiryList(messageType)}
                        onSearchChange={setSearch}
                        onStatusFilterChange={setStatusFilter}
                        searchValue={search}
                        statusFilter={statusFilter}
                        onUpdate={handleUpdateEnquiry}
                        onDelete={handleDeleteEnquiry}
                        onExport={() => void exportEnquiriesCsv(messageType)}
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}

              {activeTab === 'settings' && (
                <SettingsPanel onToast={showToast} onAuthError={handleAuthError} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Animated Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="admin-toast"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-medium shadow-xl border border-white/10"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
