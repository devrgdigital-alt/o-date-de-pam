import { useState, useEffect, useCallback } from 'react';

type Updater<T> = T | ((prev: T) => T);

const DEFAULT_MEDIA: Record<string, { mediaId: string; mimeType: string; name: string }> = {
  'title_bg_media.v1': { mediaId: '/capa.jpg.jpeg', mimeType: 'image/jpeg', name: 'capa.jpg.jpeg' },
  'intro_bg_media.v1': { mediaId: '/intro.jpg.webp', mimeType: 'image/webp', name: 'intro.jpg.webp' },
  'letter_bg_media.v1': { mediaId: '/carta.jpg.jpeg', mimeType: 'image/jpeg', name: 'carta.jpg.jpeg' },
};

export function useFlowState<T>(
  key: string,
  defaultValue: T,
  isValid: (raw: unknown) => raw is T,
): [T, (value: Updater<T>) => void, boolean] {
  const [state, setState] = useState<T>(() => {
    if (key in DEFAULT_MEDIA) return DEFAULT_MEDIA[key] as unknown as T;
    try {
      const saved = window.localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isValid(parsed)) return parsed;
      }
    } catch {}
    return defaultValue;
  });

  useEffect(() => {
    if (key in DEFAULT_MEDIA) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);

  const setValue = useCallback((value: Updater<T>) => {
    setState((prev) =>
      typeof value === 'function' ? (value as (p: T) => T)(prev) : value,
    );
  }, []);

  return [state, setValue, true];
}
