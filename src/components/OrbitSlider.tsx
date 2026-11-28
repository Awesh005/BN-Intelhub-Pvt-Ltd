import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';

const destination = 'https://bnorbit.tech/';

export default function OrbitSlider() {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; startX: number; startY: number; active: boolean } | null>(null);
  const completedRef = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [origin, setOrigin] = useState<{ x: number; y: number; radius: number } | null>(null);

  useEffect(() => {
    const reset = () => {
      window.clearTimeout(timerRef.current);
      completedRef.current = false;
      dragRef.current = null;
      setDragging(false);
      setProgress(0);
      setOrigin(null);
    };
    window.addEventListener('pageshow', reset);
    return () => {
      window.removeEventListener('pageshow', reset);
      window.clearTimeout(timerRef.current);
    };
  }, []);

  const complete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setDragging(false);
    setProgress(1);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.location.assign(destination);
      return;
    }
    const rect = trackRef.current?.getBoundingClientRect();
    const x = rect ? rect.right - 28 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) * 2;
    setOrigin({ x, y, radius });
    timerRef.current = window.setTimeout(() => window.location.assign(destination), 850);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (completedRef.current || (event.pointerType === 'mouse' && event.button !== 0)) return;
    dragRef.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, active: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!drag || drag.id !== event.pointerId || !rect || completedRef.current) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.active) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        dragRef.current = null;
        return;
      }
      if (dx < 5 || Math.abs(dx) <= Math.abs(dy)) return;
      drag.active = true;
      setDragging(true);
    }
    const next = Math.max(0, Math.min(1, dx / Math.max(1, rect.width - 56)));
    setProgress(next);
    if (next >= 0.8) {
      dragRef.current = null;
      complete();
    }
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
    if (!completedRef.current) setProgress(0);
  };

  return (
    <div className="mt-4 w-full max-w-sm">
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        className="relative h-14 cursor-grab select-none overflow-hidden rounded-full border border-white/40 bg-slate-950 shadow-[0_0_22px_rgba(255,255,255,0.1)] active:cursor-grabbing"
        style={{ touchAction: 'pan-y' }}
        aria-hidden="true"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-white/25 to-white/5 blur-md" style={{ width: `calc(28px + (100% - 56px) * ${progress})`, transition: dragging ? 'none' : 'width 300ms ease' }} />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center pl-12 pr-2 text-center text-sm font-semibold tracking-wide text-white/90">Slide to see our development services</span>
        <div className="pointer-events-none absolute left-1 top-1 flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-950 shadow-[0_0_22px_rgba(255,255,255,0.65)]" style={{ left: `calc(4px + (100% - 56px) * ${progress})`, transition: dragging ? 'none' : 'left 300ms ease' }}>
          <ArrowUpRight size={21} />
        </div>
      </div>
      <a href={destination} onClick={(event) => { event.preventDefault(); complete(); }} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-white/80 underline decoration-white/40 underline-offset-4 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
        Open BN Orbit <ArrowUpRight size={15} aria-hidden="true" />
      </a>
      {origin && createPortal(
        <motion.div aria-hidden="true" className="pointer-events-none fixed z-[2147483647] rounded-full" style={{ left: origin.x, top: origin.y, width: origin.radius * 2, height: origin.radius * 2, marginLeft: -origin.radius, marginTop: -origin.radius, background: 'radial-gradient(circle, white 0%, white 50%, rgba(255,255,255,0.85) 68%, transparent 100%)' }} initial={{ scale: 0.015, opacity: 0.45 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.65, ease: 'easeInOut' }} />,
        document.body,
      )}
    </div>
  );
}
