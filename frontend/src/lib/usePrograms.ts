import { useEffect, useState } from 'react';
import { getApiBase, type ProgramRecord } from './adminApi';

const cache: Partial<Record<ProgramRecord['category'], ProgramRecord[]>> = {};

export function invalidateProgramsCache(): void {
  delete cache.course;
  delete cache.bootcamp;
  delete cache.internship;
  delete cache.service;
}

export function usePrograms(category: ProgramRecord['category']) {
  const [items, setItems] = useState<ProgramRecord[]>(() => cache[category] ?? []);
  const [loading, setLoading] = useState<boolean>(() => !cache[category]);

  useEffect(() => {
    let active = true;
    const url = `${getApiBase()}/programs?category=${encodeURIComponent(category)}`;

    fetch(url, { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !Array.isArray(json?.data)) return;
        const list = json.data as ProgramRecord[];
        cache[category] = list;
        setItems(list);
      })
      .catch(() => {
        // Keep existing cached/empty list gracefully if API is temporarily down
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category]);

  return { items, loading };
}
