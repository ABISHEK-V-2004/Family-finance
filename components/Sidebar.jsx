"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "../context/AuthContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", glyph: "01" },
  { to: "/family", label: "Family", glyph: "02" },
  { to: "/transactions", label: "Transactions", glyph: "03" },
  { to: "/finance", label: "Finance", glyph: "04" },
  { to: "/reports", label: "Reports", glyph: "05" },
];

export default function Sidebar({ familyId, onFamilyIdChange }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const initial = user?.name?.charAt(0)?.toUpperCase() || "?";

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="mark">L</span>
        <span className="word">The Household Ledger</span>
      </div>

      <ul className="nav-list">
        {NAV_ITEMS.map((item) => (
          <li className="nav-item" key={item.to}>
            <Link href={item.to} className={pathname === item.to ? "active" : undefined}>
              <span className="glyph">{item.glyph}</span>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>

      <div className="sidebar-footer">
        <div className="household-picker">
          <label htmlFor="household-id">Household</label>
          <input
            id="household-id"
            type="number"
            min="1"
            value={familyId}
            onChange={(e) => onFamilyIdChange(e.target.value)}
          />
        </div>

        <div className="user-card">
          <div className="avatar">{initial}</div>
          <div>
            <div className="name">{user?.name}</div>
            <div className="email">{user?.email}</div>
          </div>
        </div>

        <button className="logout-btn" onClick={logout}>
          Sign out
        </button>
      </div>
    </aside>
  );
}
