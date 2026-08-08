"use client";

// Same-origin fetch wrapper - since the API routes live in this same
// Next.js app, there's no CORS to configure at all, unlike the old
// multi-service backend.

async function request(path, options = {}) {
  const token = typeof window !== "undefined" ? localStorage.getItem("ff_token") : null;
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const message = data?.message || `Request failed (${res.status})`;
    if (res.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("ff_token");
      localStorage.removeItem("ff_user");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    throw new Error(message);
  }

  return data; // { success, message, data, status }
}

export function get(path, params) {
  const entries = params ? Object.entries(params).filter(([, v]) => v !== undefined && v !== null) : [];
  const query = entries.length ? "?" + new URLSearchParams(entries).toString() : "";
  return request(path + query, { method: "GET" });
}

export function post(path, body) {
  return request(path, { method: "POST", body: JSON.stringify(body) });
}

export function put(path, body) {
  return request(path, { method: "PUT", body: JSON.stringify(body) });
}
