import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Save, RotateCcw, ArrowLeft, Pencil, Image as ImageIcon, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCms } from './CmsContext';

const QUICK_PAGES = [
  { label: 'Home', path: '/' },
  { label: 'About', path: '/about' },
  { label: 'Programs', path: '/courses' },
  { label: 'Bootcamp', path: '/bootcamp' },
  { label: 'Internships', path: '/internships' },
  { label: 'Services', path: '/services' },
];

export default function CmsToolbar() {
  const {
    isEditMode,
    pendingCount,
    saving,
    toast,
    imageTarget,
    saveAll,
    discardAll,
    exitCmsMode,
    closeImageModal,
    applyImageChange,
  } = useCms();
  const location = useLocation();
  const navigate = useNavigate();
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    setImageUrl(imageTarget?.currentSrc || '');
  }, [imageTarget]);

  if (location.pathname.startsWith('/admin')) return null;

  return (
    <>
      <AnimatePresence>
        {isEditMode && (
          <motion.div
            key="cms-floating-toolbar"
            data-cms-ui="true"
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100001] w-[calc(100%-1.5rem)] max-w-5xl"
          >
            <div className="rounded-2xl bg-slate-950/95 backdrop-blur-xl text-white border border-white/15 shadow-2xl px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              {/* Left: status */}
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-600/20 border border-orange-500/40 px-2.5 py-1 text-xs font-semibold text-orange-300">
                  <Pencil className="w-3 h-3" />
                  CMS Edit
                </span>
                {pendingCount > 0 ? (
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    {pendingCount} unsaved
                  </span>
                ) : (
                  <span className="hidden sm:inline text-xs text-slate-400">
                    Click any text or image
                  </span>
                )}
              </div>

              {/* Center: Quick Page Switcher */}
              <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                {QUICK_PAGES.map((p) => {
                  const active = location.pathname === p.path;
                  return (
                    <button
                      key={p.path}
                      type="button"
                      onClick={() => navigate(p.path)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-slate-950'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={discardAll}
                  disabled={pendingCount === 0 || saving}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Discard</span>
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => void saveAll()}
                  disabled={pendingCount === 0 || saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save All'}
                </motion.button>
                <button
                  type="button"
                  onClick={() => exitCmsMode(true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-xs font-medium text-white transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Admin
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image URL Editor Modal */}
      <AnimatePresence>
        {imageTarget && (
          <motion.div
            key="cms-img-modal"
            data-cms-ui="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeImageModal}
            className="fixed inset-0 z-[100002] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-orange-600" /> Replace Image URL
                </h3>
                <button
                  type="button"
                  onClick={closeImageModal}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {imageUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 h-40 flex items-center justify-center">
                  <img src={imageUrl} alt="Preview" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or /logo.png"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-orange-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeImageModal}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => applyImageChange(imageUrl)}
                  className="rounded-xl bg-orange-600 hover:bg-orange-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                >
                  Apply Image
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CMS Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="cms-toast"
            data-cms-ui="true"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[100003] rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-medium shadow-xl border border-white/10"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
