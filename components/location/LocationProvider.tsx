"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Location } from "./LocationPicker";
import { readStoredLocation, storeLocation } from "./location-storage";

interface LocationContextValue {
  location: Location | null;
  setLocation: (next: Location) => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

/**
 * Holds the one location shared by every page. It sits in the root layout so
 * it survives navigation between tools instead of resetting on each page.
 */
export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocationState] = useState<Location | null>(null);

  // The saved location lives in localStorage, read after mount like the locale.
  useEffect(() => {
    const stored = readStoredLocation();
    if (stored !== null) setLocationState(stored);
  }, []);

  const setLocation = useCallback((next: Location) => {
    setLocationState(next);
    storeLocation(next);
  }, []);

  const value = useMemo(
    () => ({ location, setLocation }),
    [location, setLocation],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation(): LocationContextValue {
  const value = useContext(LocationContext);
  if (value === null) {
    throw new Error("useLocation doit être utilisé dans un LocationProvider.");
  }
  return value;
}
