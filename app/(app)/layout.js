"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { useHousehold } from "../../context/HouseholdContext";
import Sidebar from "../../components/Sidebar";

export default function AppLayout({ children }) {
  const { user, ready } = useAuth();
  const { familyId, setFamilyId } = useHousehold();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  if (!ready || !user) return null;

  return (
    <div className="app-shell">
      <Sidebar familyId={familyId} onFamilyIdChange={setFamilyId} />
      <main className="main">{children}</main>
    </div>
  );
}
