import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, X, Sparkles, ArrowRight, Clock, Laptop, Users, ShieldCheck } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import BootcampEnquiryModal from './BootcampEnquiryModal';

const STORAGE_KEY = 'bn_bootcamp_promo_seen';

export default function BootcampPromoPopup() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    // Check if the user has already seen or dismissed the popup in this session
    try {
      const alreadySeen = sessionStorage.getItem(STORAGE_KEY);
      if (alreadySeen) return;
    } catch {
      // In case sessionStorage is blocked/unavailable
    }

    // Show popup once after a short delay on initial visit
    const timer = window.setTimeout(() => {
      setIsOpen(true);
      try {
        sessionStorage.setItem(STORAGE_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, []); // Run only once on mount, NOT on every page navigation

  const handleClose = () => {
    setIsOpen(false);
    try {
      sessionStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Ignore
    }
  };

  const handleOpenForm = () => {
    handleClose();
    setIsFormOpen(true);
  };

  const handleExplore = () => {
    handleClose();
    navigate('/internships');
  };

  return (
    <>
      <BootcampEnquiryModal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} />
      {createPortal(
        <AnimatePresence>
          {isOpen && (
            <div className="fixed inset-0 z-[90000] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                transition={{ type: 'spring', duration: 0.4 }}
                className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-lg shadow-[0_20px_60px_-15px_rgba(0,0,0,0.2)] border border-slate-100 overflow-hidden relative"
                role="dialog"
                aria-modal="true"
                aria-labelledby="bootcamp-promo-title"
              >
                {/* Decorative subtle top banner accent */}
                <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-400" />

                {/* Close Button */}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close popup"
                  className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>

                <div className="p-6 sm:p-8">
                  {/* Badge */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-orange-50 border border-orange-200/80 text-orange-600 mb-3.5">
                    <Sparkles size={13} className="text-orange-500" />
                    <span>Next Batch Enrolling Now</span>
                  </div>

                  {/* Headline */}
                  <h2 id="bootcamp-promo-title" className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight">
                    Transform into a Confident{' '}
                    <span className="text-orange-600">Software Engineer</span>
                  </h2>

                  {/* Description */}
                  <p className="text-slate-600 text-sm sm:text-base mt-2.5 leading-relaxed">
                    A focused, practical industry program with live coding, real-world project delivery, and 1:1 mentor guidance.
                  </p>

                  {/* Highlights Grid */}
                  <div className="grid grid-cols-3 gap-2.5 my-5">
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                      <Clock size={16} className="mx-auto text-orange-500 mb-1" />
                      <p className="text-[11px] font-medium text-slate-500">Duration</p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900">5-6 Weeks</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                      <Laptop size={16} className="mx-auto text-orange-500 mb-1" />
                      <p className="text-[11px] font-medium text-slate-500">Mode</p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900">Live Coding</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                      <Users size={16} className="mx-auto text-orange-500 mb-1" />
                      <p className="text-[11px] font-medium text-slate-500">Mentorship</p>
                      <p className="text-xs sm:text-sm font-bold text-slate-900">1:1 Support</p>
                    </div>
                  </div>

                  {/* Key Features List */}
                  <div className="space-y-2.5 mb-6 text-sm text-slate-700">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Hands-on real projects built for your resume</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Daily interactive sessions with tech leads</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Interview preparation & placement assistance</span>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={handleOpenForm}
                      className="flex-1 py-3 px-5 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-semibold rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer text-sm sm:text-base"
                    >
                      <span>Start Registration</span>
                      <ArrowRight size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={handleExplore}
                      className="py-3 px-5 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-semibold rounded-xl transition-all flex items-center justify-center cursor-pointer text-sm sm:text-base"
                    >
                      Explore Curriculum
                    </button>
                  </div>

                  {/* Trust Footer */}
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <ShieldCheck size={14} className="text-emerald-600" />
                    <span>Recognised under <strong>Startup India</strong> & registered with <strong>MSME</strong></span>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
