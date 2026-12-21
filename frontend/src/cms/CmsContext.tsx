import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getApiBase, getStoredToken, getStoredUser } from '../lib/adminApi';

const CMS_CACHE_KEY = 'bn_cms_content_cache';
const CMS_MODE_KEY = 'bn_cms_edit_mode';

const TEXT_SELECTOR =
  'h1, h2, h3, h4, h5, h6, p, li, span, a, button, label, dt, dd, blockquote, td, th, strong, small';

interface PendingItem {
  value: string;
  page: string;
  type: 'text' | 'image';
}

interface ImageEditTarget {
  key: string;
  page: string;
  currentSrc: string;
  element: HTMLImageElement;
}

interface CmsContextValue {
  isEditMode: boolean;
  canEdit: boolean;
  savedContent: Record<string, string>;
  pendingCount: number;
  saving: boolean;
  toast: string | null;
  imageTarget: ImageEditTarget | null;
  enterCmsMode: (path?: string) => void;
  exitCmsMode: (returnToAdmin?: boolean) => void;
  saveAll: () => Promise<void>;
  discardAll: () => void;
  closeImageModal: () => void;
  applyImageChange: (newUrl: string) => void;
  currentPageKey: string;
}

const CmsContext = createContext<CmsContextValue | null>(null);

function normalizePageKey(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return 'home';
  return clean.replace(/^\//, '').toLowerCase();
}

function readCachedContent(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CMS_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeCachedContent(data: Record<string, string>): void {
  try {
    localStorage.setItem(CMS_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function isEditableLeafElement(el: HTMLElement): boolean {
  if (el.closest('[data-cms-ui]')) return false;
  if (el.closest('svg')) return false;
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return false;
  if (el.children.length > 0) {
    // Allow elements whose only children are <br>
    const nonBr = Array.from(el.children).filter((c) => c.tagName !== 'BR');
    if (nonBr.length > 0) return false;
  }
  const text = (el.textContent || '').trim();
  return text.length > 0;
}

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [savedContent, setSavedContent] = useState<Record<string, string>>(() => readCachedContent());
  const [pending, setPending] = useState<Record<string, PendingItem>>({});
  const [isEditMode, setIsEditMode] = useState<boolean>(() => {
    const user = getStoredUser();
    return Boolean(user) && localStorage.getItem(CMS_MODE_KEY) === 'true';
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [imageTarget, setImageTarget] = useState<ImageEditTarget | null>(null);

  const originalTextsRef = useRef<Record<string, string>>({});
  const savedRef = useRef(savedContent);
  const pendingRef = useRef(pending);
  savedRef.current = savedContent;
  pendingRef.current = pending;

  const canEdit = Boolean(getStoredUser());
  const currentPageKey = normalizePageKey(location.pathname);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }, []);

  // Load saved CMS content from Laravel API on mount
  useEffect(() => {
    let cancelled = false;
    fetch(`${getApiBase()}/cms/content`, { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.data) return;
        const merged = { ...readCachedContent(), ...(json.data as Record<string, string>) };
        setSavedContent(merged);
        writeCachedContent(merged);
      })
      .catch(() => {
        // Keep local cache fallback when backend is offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Toggle body class for subtle edit-mode CSS outlines
  useEffect(() => {
    const onAdmin = location.pathname.startsWith('/admin');
    if (isEditMode && !onAdmin) {
      document.body.classList.add('cms-edit-active');
    } else {
      document.body.classList.remove('cms-edit-active');
    }
    return () => {
      document.body.classList.remove('cms-edit-active');
    };
  }, [isEditMode, location.pathname]);

  // Tag elements & apply saved/pending overrides across Home, About, Courses, Bootcamp, Internships, Services, Footer
  const scanAndApply = useCallback(() => {
    if (location.pathname.startsWith('/admin')) return;

    const scopes: Array<{ root: Element | null; prefix: string }> = [
      { root: document.querySelector('main'), prefix: currentPageKey },
      { root: document.querySelector('footer'), prefix: 'footer' },
    ];

    for (const scope of scopes) {
      if (!scope.root) continue;

      const textNodes = scope.root.querySelectorAll<HTMLElement>(TEXT_SELECTOR);
      const tagCounters: Record<string, number> = {};

      textNodes.forEach((el) => {
        if (!isEditableLeafElement(el)) return;
        const tag = el.tagName.toLowerCase();
        const idx = tagCounters[tag] ?? 0;
        tagCounters[tag] = idx + 1;

        const key = el.getAttribute('data-cms-assigned-key') || `${scope.prefix}::${tag}::${idx}`;
        el.setAttribute('data-cms-key', key);
        el.setAttribute('data-cms-assigned-key', key);

        if (!(key in originalTextsRef.current)) {
          originalTextsRef.current[key] = el.textContent ?? '';
        }

        const pendingVal = pendingRef.current[key]?.value;
        const savedVal = savedRef.current[key];
        const nextVal = pendingVal !== undefined ? pendingVal : savedVal;

        if (document.activeElement !== el && nextVal !== undefined && el.textContent !== nextVal) {
          el.textContent = nextVal;
        }

        if (pendingVal !== undefined) {
          el.setAttribute('data-cms-dirty', 'true');
        } else {
          el.removeAttribute('data-cms-dirty');
        }
      });

      const imgNodes = scope.root.querySelectorAll<HTMLImageElement>('img');
      imgNodes.forEach((img, idx) => {
        if (img.closest('[data-cms-ui]')) return;
        const key = img.getAttribute('data-cms-assigned-key') || `${scope.prefix}::img::${idx}`;
        img.setAttribute('data-cms-key', key);
        img.setAttribute('data-cms-assigned-key', key);

        if (!(key in originalTextsRef.current)) {
          originalTextsRef.current[key] = img.getAttribute('src') ?? '';
        }

        const pendingVal = pendingRef.current[key]?.value;
        const savedVal = savedRef.current[key];
        const nextSrc = pendingVal !== undefined ? pendingVal : savedVal;
        if (nextSrc && img.getAttribute('src') !== nextSrc) {
          img.setAttribute('src', nextSrc);
        }

        if (pendingVal !== undefined) {
          img.setAttribute('data-cms-dirty', 'true');
        } else {
          img.removeAttribute('data-cms-dirty');
        }
      });
    }
  }, [currentPageKey, location.pathname]);

  // Run scan on route/content/mode changes + observe lazy-loaded sections
  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    scanAndApply();
    const t1 = setTimeout(scanAndApply, 180);
    const t2 = setTimeout(scanAndApply, 650);

    let rafId = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(scanAndApply);
    });

    const mainEl = document.querySelector('main');
    if (mainEl) {
      observer.observe(mainEl, { childList: true, subtree: true });
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [scanAndApply, savedContent, pending, isEditMode, location.pathname]);

  // Intercept clicks in Edit Mode to turn any text or image editable directly on the page
  useEffect(() => {
    if (!isEditMode || location.pathname.startsWith('/admin')) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('[data-cms-ui]')) return;

      const img = target.closest('img[data-cms-key]') as HTMLImageElement | null;
      if (img) {
        e.preventDefault();
        e.stopPropagation();
        const key = img.getAttribute('data-cms-key')!;
        setImageTarget({
          key,
          page: key.startsWith('footer::') ? 'footer' : currentPageKey,
          currentSrc: img.getAttribute('src') || '',
          element: img,
        });
        return;
      }

      const el = target.closest('[data-cms-key]') as HTMLElement | null;
      if (!el) return;

      // Prevent navigation on links/buttons while editing text
      e.preventDefault();
      e.stopPropagation();

      if (el.getAttribute('contenteditable') === 'true') return;

      const key = el.getAttribute('data-cms-key')!;
      const page = key.startsWith('footer::') ? 'footer' : currentPageKey;
      const before = el.textContent ?? '';

      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'false');
      el.focus();

      const commit = () => {
        el.removeAttribute('contenteditable');
        el.removeEventListener('blur', commit);
        el.removeEventListener('keydown', onKey);
        const after = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
        el.textContent = after;
        if (after !== before.trim()) {
          setPending((prev) => ({
            ...prev,
            [key]: { value: after, page, type: 'text' },
          }));
          el.setAttribute('data-cms-dirty', 'true');
        }
      };

      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === 'Escape') {
          el.textContent = before;
          el.blur();
        } else if (ev.key === 'Enter' && !ev.shiftKey && el.tagName !== 'P') {
          ev.preventDefault();
          el.blur();
        }
      };

      el.addEventListener('blur', commit);
      el.addEventListener('keydown', onKey);
    };

    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('click', handleClick, true);
    };
  }, [isEditMode, currentPageKey, location.pathname]);

  const enterCmsMode = useCallback(
    (path = '/') => {
      localStorage.setItem(CMS_MODE_KEY, 'true');
      setIsEditMode(true);
      navigate(path);
      showToast('CMS Edit Mode ON — click any text or image to edit');
    },
    [navigate, showToast]
  );

  const exitCmsMode = useCallback(
    (returnToAdmin = true) => {
      localStorage.removeItem(CMS_MODE_KEY);
      setIsEditMode(false);
      setImageTarget(null);
      if (returnToAdmin) {
        navigate('/admin');
      }
    },
    [navigate]
  );

  const saveAll = useCallback(async () => {
    const entries = Object.entries(pendingRef.current) as Array<[string, PendingItem]>;
    if (entries.length === 0) {
      showToast('No unsaved changes');
      return;
    }

    setSaving(true);
    try {
      const items = entries.map(([key, item]) => ({
        key,
        value: item.value,
        page: item.page,
        type: item.type,
      }));

      const token = getStoredToken();
      if (!token) {
        throw new Error('Admin login required. Please sign in at /admin.');
      }

      const res = await fetch(`${getApiBase()}/admin/cms/content`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || 'Failed to save to Laravel backend');
      }

      const nextSaved = { ...savedRef.current };
      for (const item of items) {
        nextSaved[item.key] = item.value;
      }
      setSavedContent(nextSaved);
      writeCachedContent(nextSaved);
      setPending({});

      document.querySelectorAll('[data-cms-dirty="true"]').forEach((el) => {
        el.removeAttribute('data-cms-dirty');
      });

      showToast(`Saved ${items.length} change(s) to Laravel database!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }, [showToast]);

  const discardAll = useCallback(() => {
    const keys = Object.keys(pendingRef.current);
    if (keys.length === 0) return;

    document.querySelectorAll<HTMLElement>('[data-cms-key]').forEach((el) => {
      const key = el.getAttribute('data-cms-key');
      if (!key || !pendingRef.current[key]) return;
      const fallback = savedRef.current[key] ?? originalTextsRef.current[key];
      if (fallback === undefined) return;
      if (el.tagName === 'IMG') {
        el.setAttribute('src', fallback);
      } else {
        el.textContent = fallback;
      }
      el.removeAttribute('data-cms-dirty');
    });

    setPending({});
    showToast('Unsaved changes discarded');
  }, [showToast]);

  const applyImageChange = useCallback(
    (newUrl: string) => {
      if (!imageTarget) return;
      const trimmed = newUrl.trim();
      if (!trimmed) return;
      imageTarget.element.setAttribute('src', trimmed);
      imageTarget.element.setAttribute('data-cms-dirty', 'true');
      setPending((prev) => ({
        ...prev,
        [imageTarget.key]: { value: trimmed, page: imageTarget.page, type: 'image' },
      }));
      setImageTarget(null);
      showToast('Image updated — click Save All to persist');
    },
    [imageTarget, showToast]
  );

  return (
    <CmsContext.Provider
      value={{
        isEditMode,
        canEdit,
        savedContent,
        pendingCount: Object.keys(pending).length,
        saving,
        toast,
        imageTarget,
        enterCmsMode,
        exitCmsMode,
        saveAll,
        discardAll,
        closeImageModal: () => setImageTarget(null),
        applyImageChange,
        currentPageKey,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
}

export function useCms(): CmsContextValue {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error('useCms must be used within CmsProvider');
  }
  return ctx;
}
