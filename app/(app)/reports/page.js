"use client";
import { useEffect, useState } from "react";
import { reportApi } from "../../../utils/endpoints";
import { useHousehold } from "../../../context/HouseholdContext";
import EmptyState from "../../../components/EmptyState";
import Stamp from "../../../components/Stamp";
import { formatCurrency, formatDateTime } from "../../../utils/format";

export default function Reports() {
  const { familyId } = useHousehold();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    reportApi
      .monthlyReport(familyId)
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [familyId]);

  const entries = data?.entries || [];

  return (
    <>
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Household {familyId}</p>
          <h1 className="page-title">Monthly report</h1>
          <p className="page-sub">
            {data?.month ? `Entries recorded during ${data.month}.` : "This month's income and expense breakdown."}
          </p>
        </div>
      </div>

      {loading && <div className="loading-line" style={{ marginBottom: 24 }} />}
      {error && <div className="form-error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <p className="stat-label">Income this month</p>
              <p className="stat-figure positive">{formatCurrency(data?.totalIncome || 0)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Expense this month</p>
              <p className="stat-figure negative">{formatCurrency(data?.totalExpense || 0)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Net for the month</p>
              <p className="stat-figure">{formatCurrency(data?.netBalance || 0)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Entries</p>
              <p className="stat-figure">{entries.length}</p>
            </div>
          </div>

          <div className="card card-pad">
            <div className="card-header">
              <h2>Entries this month</h2>
            </div>

            {entries.length === 0 && (
              <EmptyState
                title="No entries this month yet"
                hint="Record income or expenses from the Transactions page - they'll show up here once Kafka delivers the event."
              />
            )}

            {entries.length > 0 && (
              <table className="ledger">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Category</th>
                    <th>Recorded</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry, idx) => {
                    const isIncome = entry.type === "INCOME";
                    return (
                      <tr key={entry.id ?? idx}>
                        <td>
                          <Stamp tone={isIncome ? "income" : "expense"}>{entry.type}</Stamp>
                        </td>
                        <td className="muted-cell">{entry.category || "—"}</td>
                        <td className="muted-cell">{formatDateTime(entry.recordedAt)}</td>
                        <td
                          className="num"
                          style={{ textAlign: "right", color: isIncome ? "var(--emerald)" : "var(--clay)" }}
                        >
                          {isIncome ? "+" : "−"}
                          {formatCurrency(entry.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
