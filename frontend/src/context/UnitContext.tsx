import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

export interface UnitInfo {
  unitCode: string;
  orders: number;
}

interface UnitContextValue {
  unit: string; // 'ALL' or a unit code such as BR / C03
  units: UnitInfo[];
  setUnit: (unit: string) => void;
}

const UnitContext = createContext<UnitContextValue | null>(null);
const STORAGE_KEY = 'fm_unit';

export const UnitProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [unit, setUnitState] = useState<string>(() => localStorage.getItem(STORAGE_KEY) || 'ALL');
  const [units, setUnits] = useState<UnitInfo[]>([]);

  useEffect(() => {
    if (!user) return;
    api
      .get('/production/units')
      .then(({ data }) => {
        const list: UnitInfo[] = Array.isArray(data) ? data : [];
        setUnits(list);
        // A saved unit that no longer exists would show an empty app, so fall back to all units.
        setUnitState((current) => {
          if (current !== 'ALL' && !list.some((u) => u.unitCode === current)) {
            localStorage.setItem(STORAGE_KEY, 'ALL');
            return 'ALL';
          }
          return current;
        });
      })
      .catch(() => setUnits([]));
  }, [user]);

  const setUnit = useCallback((next: string) => {
    localStorage.setItem(STORAGE_KEY, next);
    setUnitState(next);
  }, []);

  return <UnitContext.Provider value={{ unit, units, setUnit }}>{children}</UnitContext.Provider>;
};

export function useUnit() {
  const ctx = useContext(UnitContext);
  if (!ctx) throw new Error('useUnit must be used inside UnitProvider');
  return ctx;
}
