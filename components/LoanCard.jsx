"use client";

import { useState } from "react";
import { loanApi } from "../utils/endpoints";
import { formatCurrency, formatDate, formatDateTime } from "../utils/format";

const TYPE_BADGES = {
  "Bike Loan": "B",
  "Car Loan": "C",
  "Home Loan": "H",
  "Personal Loan": "P",
  "Education Loan": "E",
};

function badgeFor(loanType) {
  return TYPE_BADGES[loanType] || loanType?.charAt(0)?.toUpperCase() || "L";
}

function dueChip(loan) {
  if (loan.status === "CLOSED") {
    return <span className="chip chip-ok">Paid off</span>;
  }
  if (!loan.nextDueDate) return null;

  const daysAway = Math.ceil((new Date(loan.nextDueDate) - new Date()) / (1000 * 60 * 60 * 24));
  const label = `Due ${formatDate(loan.nextDueDate)}`;

  if (daysAway < 0) return <span className="chip chip-due">Overdue · {label}</span>;
  if (daysAway <= 3) return <span className="chip chip-due-soon">{label}</span>;
  return <span className="chip">{label}</span>;
}

export default function LoanCard({ loan, onPaid }) {
  const [payAmount, setPayAmount] = useState(loan.installmentAmount ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { ok: bool, text: string }
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const isClosed = loan.status === "CLOSED";
  const percent = Math.max(0, Math.min(100, Number(loan.percentPaidOff) || 0));

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - percent / 100);

  const onPay = async (e) => {
    e.preventDefault();
    setFeedback(null);
    const amount = Number(payAmount);
    if (!amount || amount <= 0) return;

    setSubmitting(true);
    try {
      const res = await loanApi.pay(loan.id, amount);
      const updated = res.data;
      const principalPaid = Number(loan.outstandingPrincipal) - Number(updated.outstandingPrincipal);
      const interestPaid = amount - principalPaid;
      setFeedback({
        ok: true,
        text: `${formatCurrency(interestPaid)} interest + ${formatCurrency(principalPaid)} principal. ${
          updated.status === "CLOSED" ? "Loan fully paid off! 🎉" : `${updated.remainingInstallments} payments left.`
        }`,
      });
      setPayAmount(updated.installmentAmount ?? "");
      onPaid();
      if (showHistory) loadHistory();
    } catch (err) {
      setFeedback({ ok: false, text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const loadHistory = () => {
    setHistoryLoading(true);
    loanApi
      .payments(loan.id)
      .then((res) => setHistory(res.data || []))
      .finally(() => setHistoryLoading(false));
  };

  const toggleHistory = () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next && history === null) loadHistory();
  };

  const freqLabel = loan.repaymentFrequency === "WEEKLY" ? "week" : "month";

  return (
    <div className={`loan-card ${isClosed ? "closed" : ""}`}>
      <div className="loan-card-top">
        <div className="loan-type-row">
          <div className="loan-type-badge">{badgeFor(loan.loanType)}</div>
          <div>
            <p className="loan-title">{loan.loanType}</p>
            <p className="loan-meta">
              {loan.familyMemberName || "Unassigned"} · {loan.installmentsPaid}/{loan.totalInstallments} paid
            </p>
          </div>
        </div>

        <div className="radial-progress">
          <svg width="64" height="64" viewBox="0 0 64 64">
            <circle className="track" cx="32" cy="32" r={radius} />
            <circle
              className="fill"
              cx="32"
              cy="32"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="pct">{percent}%</div>
        </div>
      </div>

      <div className="loan-balance-row">
        <p className="label">{isClosed ? "Settled" : "Outstanding balance"}</p>
        <p className="balance">{formatCurrency(loan.outstandingPrincipal)}</p>
        <p className="principal">
          of {formatCurrency(loan.principalAmount)} borrowed · {loan.interestRatePercent}% p.a.
        </p>
      </div>

      {!isClosed && (
        <div className="loan-chips">
          <span className="chip">{formatCurrency(loan.installmentAmount)} / {freqLabel}</span>
          {dueChip(loan)}
          {Number(loan.interestDueThisInstallment) > 0 && (
            <span className="chip chip-due">{formatCurrency(loan.interestDueThisInstallment)} interest this payment</span>
          )}
        </div>
      )}
      {loan.description && (
        <div className="loan-chips">
          <span className="chip">{loan.description}</span>
        </div>
      )}

      {!isClosed ? (
        <form className="loan-pay-row" onSubmit={onPay}>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Payment amount (₹)"
            value={payAmount}
            onChange={(e) => setPayAmount(e.target.value)}
            required
          />
          <button className="btn btn-brass" type="submit" disabled={submitting} style={{ padding: "9px 16px" }}>
            {submitting ? "…" : "Pay"}
          </button>
        </form>
      ) : (
        <span className="loan-closed-banner">✓ Fully paid off</span>
      )}

      {feedback && <div className={`loan-pay-feedback ${feedback.ok ? "" : "err"}`}>{feedback.text}</div>}

      <button className="loan-history-toggle" onClick={toggleHistory}>
        {showHistory ? "Hide payment history" : "View payment history"}
      </button>

      {showHistory && (
        <div className="loan-history">
          {historyLoading && <span className="muted-cell">Loading…</span>}
          {!historyLoading && history?.length === 0 && <span className="muted-cell">No payments yet</span>}
          {!historyLoading &&
            history?.map((p) => (
              <div className="loan-history-row" key={p.id}>
                <span>
                  {formatDateTime(p.paidAt)}
                  <span className="split">
                    {" "}
                    · {formatCurrency(p.principalPortion)} principal / {formatCurrency(p.interestPortion)} interest
                  </span>
                </span>
                <span className="amt">{formatCurrency(p.amount)}</span>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
