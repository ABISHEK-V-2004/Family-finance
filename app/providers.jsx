"use client";

import { AuthProvider } from "../context/AuthContext";
import { HouseholdProvider } from "../context/HouseholdContext";

export default function Providers({ children }) {
  return (
    <AuthProvider>
      <HouseholdProvider>{children}</HouseholdProvider>
    </AuthProvider>
  );
}
