import { useEffect, useState } from 'react';

interface LoadingProgressProps {
  label: string;
}

export default function LoadingProgress({ label }: LoadingProgressProps) {
  const [percent, setPercent] = useState(12);

  useEffect(() => {
    const timer = setInterval(() => {
      setPercent((prev) => {
        if (prev >= 94) return prev;
        const step = prev < 50 ? 11 : prev < 78 ? 6 : 2;
        return Math.min(94, prev + step);
      });
    }, 140);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="py-10 px-6 flex flex-col items-center justify-center gap-3 max-w-sm mx-auto">
      <div className="w-full flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-600">{label}</span>
        <span className="font-mono text-orange-600">{percent}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200/70">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-600 transition-all duration-150 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
