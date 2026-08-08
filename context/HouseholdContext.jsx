"use client";

import { createContext, useCallback, useContext, useState } from "react";

const HouseholdContext = createContext(null);

export function HouseholdProvider({ children }) {
  const [familyId, setFamilyIdState] = useState(() => {
    if (typeof window === "undefined") return 1;
    const stored = localStorage.getItem("ff_family_id");
    return stored ? Number(stored) : 1;
  });

  const setFamilyId = useCallback((id) => {
    const num = Number(id) || 1;
    localStorage.setItem("ff_family_id", String(num));
    setFamilyIdState(num);
  }, []);

  return (
    <HouseholdContext.Provider value={{ familyId, setFamilyId }}>
      {children}
    </HouseholdContext.Provider>
  );
}

export function useHousehold() {
  const ctx = useContext(HouseholdContext);
  if (!ctx) throw new Error("useHousehold must be used within HouseholdProvider");
  return ctx;
}
