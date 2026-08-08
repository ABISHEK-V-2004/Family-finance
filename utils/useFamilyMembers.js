"use client";

import { useEffect, useState } from "react";
import { familyApi } from "./endpoints";

export function useFamilyMembers(familyId) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    familyApi
      .list()
      .then((res) => {
        if (!cancelled) {
          const all = res.data || [];
          setMembers(all.filter((m) => m.familyId === familyId));
        }
      })
      .catch(() => {
        if (!cancelled) setMembers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [familyId]);

  return { members, loading };
}
