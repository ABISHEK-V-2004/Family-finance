"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-visual">
        <p className="mark">The Household Ledger</p>
        <p className="tag">Every rupee, entered and accounted for.</p>
        <div className="lines">
          <div className="line">
            <span className="lg">01</span> One shared account of record for the whole family
          </div>
          <div className="line">
            <span className="lg">02</span> Income, expenses, loans and savings — one ledger
          </div>
          <div className="line">
            <span className="lg">03</span> A single admin, everyone else keeps their own entries
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h1>Welcome back</h1>
          <p className="sub">Sign in to open your household's ledger.</p>

          {error && <div className="form-error">{error}</div>}

          <form onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={onChange}
                placeholder="you@family.com"
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={onChange}
                placeholder="••••••••"
              />
            </div>

            <button className="btn btn-brass" type="submit" disabled={loading} style={{ width: "100%" }}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            New to the ledger? <Link href="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
