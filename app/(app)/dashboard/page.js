"use client";
import { useEffect, useState } from "react";
import { reportApi, loanApi } from "../../../utils/endpoints";
import { useHousehold } from "../../../context/HouseholdContext";
import { formatCurrency, formatDate } from "../../../utils/format";

export default function Dashboard() {
  const { familyId } = useHousehold();
  const [data, setData] = useState(null);
  const [loanSummary, setLoanSummary] = useState(null);
  const [loans, setLoans] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    Promise.all([reportApi.dashboard(familyId), loanApi.summary(familyId), loanApi.list(familyId)])
      .then(([reportRes, loanSummaryRes, loanListRes]) => {
        if (cancelled) return;
        setData(reportRes.data);
        setLoanSummary(loanSummaryRes.data);
        setLoans(loanListRes.data || []);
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

  const income = Number(data?.totalIncome || 0);
  const expense = Number(data?.totalExpense || 0);
  const saving = Number(data?.totalSaving || 0);
  const pawnGold = Number(data?.totalPawnGold || 0);
  const loanOutstanding = Number(loanSummary?.totalOutstanding || 0);
  // Composed here, client-side, from two services: income/expense/savings are
  // eventually-consistent via Kafka (fine for these), but loan balance is
  // fetched live from finance-service directly since "how much do I still
  // owe" needs to be exactly current, not a moment behind.
  const netWorth = income - expense + saving - loanOutstanding;
  const total = income + expense;
  const incomePct = total > 0 ? Math.round((income / total) * 100) : 0;

  const dueSoon = loans
    .filter((l) => l.status !== "CLOSED" && l.nextDueDate)
    .sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate))
    .slice(0, 3);

  return (
    <>
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Household {familyId}</p>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">The ledger's running total, drawn from every income, expense, loan, saving and pawn-gold entry recorded.</p>
        </div>
      </div>

      {loading && <div className="loading-line" style={{ marginBottom: 24 }} />}
      {error && <div className="form-error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="hero-balance">
            <p className="eyebrow">Net worth</p>
            <p className="figure">{formatCurrency(netWorth)}</p>

            <div className="split-bar">
              <div className="seg-income" style={{ width: `${incomePct}%` }} />
              <div className="seg-expense" style={{ width: `${100 - incomePct}%` }} />
            </div>

            <div className="row">
              <div className="row-item">
                <p className="k">Total income</p>
                <p className="v">{formatCurrency(income)}</p>
              </div>
              <div className="row-item">
                <p className="k">Total expense</p>
                <p className="v">{formatCurrency(expense)}</p>
              </div>
              <div className="row-item">
                <p className="k">Total savings</p>
                <p className="v">{formatCurrency(saving)}</p>
              </div>
              <div className="row-item">
                <p className="k">Outstanding loans</p>
                <p className="v">{formatCurrency(loanOutstanding)}</p>
              </div>
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat-card">
              <p className="stat-label">Income</p>
              <p className="stat-figure positive">{formatCurrency(income)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Expense</p>
              <p className="stat-figure negative">{formatCurrency(expense)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Savings</p>
              <p className="stat-figure positive">{formatCurrency(saving)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Loan balance</p>
              <p className="stat-figure negative">{formatCurrency(loanOutstanding)}</p>
            </div>
          </div>

          <div className="grid-2">
            <div className="card card-pad">
              <div className="card-header">
                <h2>Due soon</h2>
                <p style={{ margin: 0 }}>{dueSoon.length} of {loanSummary?.activeLoanCount ?? 0} active loans</p>
              </div>

              {dueSoon.length === 0 && (
                <div className="empty-state">
                  <div className="glyph">—</div>
                  <strong>Nothing due</strong>
                  <p>No active loans with a scheduled payment right now.</p>
                </div>
              )}

              {dueSoon.length > 0 && (
                <table className="ledger">
                  <thead>
                    <tr>
                      <th>Loan</th>
                      <th>Who</th>
                      <th>Due</th>
                      <th style={{ textAlign: "right" }}>Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dueSoon.map((loan) => (
                      <tr key={loan.id}>
                        <td>{loan.loanType}</td>
                        <td className="muted-cell">{loan.familyMemberName || "—"}</td>
                        <td className="muted-cell">{formatDate(loan.nextDueDate)}</td>
                        <td className="num" style={{ textAlign: "right" }}>
                          {formatCurrency(loan.outstandingPrincipal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="card card-pad">
              <div className="card-header">
                <h2>Loan overview</h2>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="hero-balance" style={{ padding: "18px 20px", marginBottom: 0 }}>
                  <p className="eyebrow">Total interest paid to date</p>
                  <p className="figure" style={{ fontSize: 28 }}>
                    {formatCurrency(loanSummary?.totalInterestPaid || 0)}
                  </p>
                </div>
                <div className="row" style={{ marginTop: 0 }}>
                  <div className="row-item">
                    <p className="k">Total borrowed</p>
                    <p className="v" style={{ color: "var(--ink-text)" }}>
                      {formatCurrency(loanSummary?.totalPrincipalBorrowed || 0)}
                    </p>
                  </div>
                  <div className="row-item">
                    <p className="k">Paid off loans</p>
                    <p className="v" style={{ color: "var(--ink-text)" }}>
                      {loanSummary?.closedLoanCount ?? 0}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {total === 0 && loanOutstanding === 0 && saving === 0 && pawnGold === 0 && (
            <div className="card card-pad" style={{ marginTop: 20 }}>
              <div className="empty-state">
                <div className="glyph">—</div>
                <strong>No entries yet for this household</strong>
                <p>Record an income, expense, loan or saving to see the ledger fill in here.</p>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
