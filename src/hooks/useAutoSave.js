import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';

export const getAutoSaveStorageKey = (key, activeUrl = supabase.supabaseUrl || 'default') => {
  let environmentSuffix = 'main';

  try {
    environmentSuffix = new URL(activeUrl).hostname.split('.')[0];
  } catch (error) {
    console.error('Error determining auto-save environment:', error);
  }

  return `${key}_${environmentSuffix}`;
};

/**
 * Hook para salvamento automático no localStorage, com segregação por ambiente (Supabase URL).
 */
export const useAutoSave = (key, initialData, shouldLoadFromStorage = true) => {
  const activeUrl = supabase.supabaseUrl || 'default';
  const envKey = useMemo(() => getAutoSaveStorageKey(key, activeUrl), [key, activeUrl]);

  const [data, setData] = useState(() => {
    if (typeof window === 'undefined' || !shouldLoadFromStorage) {
      return initialData;
    }
    
    try {
      const saved = localStorage.getItem(envKey);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error);
    }
    
    return initialData;
  });

  const setDataWithSave = useCallback((newData) => {
    setData(prev => {
      const result = typeof newData === 'function' ? newData(prev) : newData;
      
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(envKey, JSON.stringify(result));
        } catch (error) {
          console.error('Error saving to localStorage:', error);
        }
      }
      
      return result;
    });
  }, [envKey]);

  const clearSavedData = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(envKey);
    }
    setData(initialData);
  }, [envKey, initialData]);

  return [data, setDataWithSave, clearSavedData];
};
