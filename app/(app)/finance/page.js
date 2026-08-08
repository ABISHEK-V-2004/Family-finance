"use client";
import { useEffect, useState } from "react";
import { financeApi, loanApi } from "../../../utils/endpoints";
import { useHousehold } from "../../../context/HouseholdContext";
import { useFamilyMembers } from "../../../utils/useFamilyMembers";
import EmptyState from "../../../components/EmptyState";
import Stamp from "../../../components/Stamp";
import LoanCard from "../../../components/LoanCard";
import { formatCurrency, formatDateTime } from "../../../utils/format";
import { calculateInstallment, totalInstallments } from "../../../utils/emi";

const LOAN_TYPES = ["Bike Loan", "Car Loan", "Home Loan", "Personal Loan", "Education Loan", "Other"];

const TABS = [
  { key: "loan", label: "Loans" },
  { key: "saving", label: "Savings" },
  { key: "pawn-gold", label: "Pawn gold" },
];

const emptyLoanForm = {
  loanType: "Bike Loan",
  principalAmount: "",
  interestRatePercent: "",
  repaymentFrequency: "MONTHLY",
  tenureYears: "",
  tenureMonthsPart: "",
  familyMemberId: "",
  description: "",
};

const emptyItemForm = { amount: "", description: "", familyMemberId: "" };

export default function Finance() {
  const { familyId } = useHousehold();
  const { members } = useFamilyMembers(familyId);
  const [tab, setTab] = useState("loan");

  return (
    <>
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Household {familyId}</p>
          <h1 className="page-title">Finance</h1>
          <p className="page-sub">Loans with real interest and repayment tracking, plus savings and pawned gold.</p>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={`tab ${tab === t.key ? "active" : ""}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "loan" && <LoansTab familyId={familyId} members={members} />}
      {tab !== "loan" && <FinanceItemTab type={tab} familyId={familyId} members={members} />}
    </>
  );
}

// ============================================================
// LOANS TAB
// ============================================================
function LoansTab({ familyId, members }) {
  const [loans, setLoans] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyLoanForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([loanApi.list(familyId), loanApi.summary(familyId)])
      .then(([listRes, summaryRes]) => {
        setLoans(listRes.data || []);
        setSummary(summaryRes.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [familyId]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);

    const selectedMember = members.find((m) => String(m.id) === String(form.familyMemberId));
    const tenureMonths = (Number(form.tenureYears) || 0) * 12 + (Number(form.tenureMonthsPart) || 0);
    const payload = {
      loanType: form.loanType,
      principalAmount: Number(form.principalAmount),
      interestRatePercent: Number(form.interestRatePercent),
      repaymentFrequency: form.repaymentFrequency,
      tenureMonths,
      description: form.description || undefined,
      familyId,
      familyMemberId: selectedMember?.id,
      familyMemberName: selectedMember?.fullName,
    };
    try {
      await loanApi.create(payload);
      setForm(emptyLoanForm);
      setShowForm(false);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const activeLoans = loans.filter((l) => l.status !== "CLOSED");
  const closedLoans = loans.filter((l) => l.status === "CLOSED");

  return (
    <>
      {summary && (
        <div className="stat-grid">
          <div className="stat-card">
            <p className="stat-label">Outstanding balance</p>
            <p className="stat-figure negative">{formatCurrency(summary.totalOutstanding)}</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Total borrowed</p>
            <p className="stat-figure">{formatCurrency(summary.totalPrincipalBorrowed)}</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Interest paid to date</p>
            <p className="stat-figure">{formatCurrency(summary.totalInterestPaid)}</p>
          </div>
          <div className="stat-card">
            <p className="stat-label">Active loans</p>
            <p className="stat-figure">{summary.activeLoanCount}</p>
          </div>
        </div>
      )}

      <div className="toolbar">
        <button className="btn btn-brass" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "+ Take out a loan"}
        </button>
      </div>

      {showForm && (
        <div className="card card-pad" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <h2>New loan</h2>
          </div>

          {formError && <div className="form-error">{formError}</div>}

          <form onSubmit={onSubmit}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="loanType">Loan type</label>
                <select
                  id="loanType"
                  value={form.loanType}
                  onChange={(e) => setForm({ ...form, loanType: e.target.value })}
                >
                  {LOAN_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="familyMember">Whose loan?</label>
                <select
                  id="familyMember"
                  value={form.familyMemberId}
                  onChange={(e) => setForm({ ...form, familyMemberId: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.relationship})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="principalAmount">Amount borrowed (₹)</label>
                <input
                  id="principalAmount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.principalAmount}
                  onChange={(e) => setForm({ ...form, principalAmount: e.target.value })}
                  placeholder="0.00"
                />
              </div>

              <div className="field">
                <label htmlFor="interestRatePercent">Interest rate (% per year)</label>
                <input
                  id="interestRatePercent"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.interestRatePercent}
                  onChange={(e) => setForm({ ...form, interestRatePercent: e.target.value })}
                  placeholder="e.g. 10.5"
                />
              </div>

              <div className="field">
                <label htmlFor="tenureYears">Tenure - years</label>
                <input
                  id="tenureYears"
                  type="number"
                  min="0"
                  step="1"
                  value={form.tenureYears}
                  onChange={(e) => setForm({ ...form, tenureYears: e.target.value })}
                  placeholder="0"
                />
              </div>

              <div className="field">
                <label htmlFor="tenureMonthsPart">Tenure - months</label>
                <input
                  id="tenureMonthsPart"
                  type="number"
                  min="0"
                  max="11"
                  step="1"
                  value={form.tenureMonthsPart}
                  onChange={(e) => setForm({ ...form, tenureMonthsPart: e.target.value })}
                  placeholder="0"
                />
              </div>

              <div className="field field-full">
                <label htmlFor="repaymentFrequency">Repayment schedule</label>
                <select
                  id="repaymentFrequency"
                  value={form.repaymentFrequency}
                  onChange={(e) => setForm({ ...form, repaymentFrequency: e.target.value })}
                >
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
              </div>

              {(() => {
                const tenureMonths = (Number(form.tenureYears) || 0) * 12 + (Number(form.tenureMonthsPart) || 0);
                const principal = Number(form.principalAmount) || 0;
                const rate = Number(form.interestRatePercent) || 0;
                const canPreview = tenureMonths > 0 && principal > 0;
                const installment = canPreview
                  ? calculateInstallment(principal, rate, tenureMonths, form.repaymentFrequency)
                  : 0;
                const n = canPreview ? totalInstallments(tenureMonths, form.repaymentFrequency) : 0;
                const freqLabel = form.repaymentFrequency === "WEEKLY" ? "week" : "month";

                return canPreview ? (
                  <div className="field-full">
                    <div className="hero-balance" style={{ padding: "18px 20px", marginBottom: 16 }}>
                      <p className="eyebrow">You'll pay</p>
                      <p className="figure" style={{ fontSize: 30 }}>
                        {formatCurrency(installment)} / {freqLabel}
                      </p>
                      <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "rgba(246,241,231,0.65)" }}>
                        {n} payments over {form.tenureYears || 0}y {form.tenureMonthsPart || 0}m · total repaid ≈{" "}
                        {formatCurrency(installment * n)}
                      </p>
                    </div>
                  </div>
                ) : null;
              })()}

              <div className="field field-full">
                <label htmlFor="description">Description</label>
                <input
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g. Royal Enfield from City Motors"
                />
              </div>
            </div>

            <button className="btn btn-brass" type="submit" disabled={submitting}>
              {submitting ? "Saving…" : "Record loan"}
            </button>
          </form>
        </div>
      )}

      {loading && <div className="loading-line" style={{ marginBottom: 20 }} />}
      {error && <div className="form-error">{error}</div>}

      {!loading && !error && loans.length === 0 && (
        <div className="card card-pad">
          <EmptyState title="No loans recorded yet" hint="Use the button above to record your first loan." />
        </div>
      )}

      {!loading && activeLoans.length > 0 && (
        <div className="loan-grid" style={{ marginBottom: closedLoans.length ? 28 : 0 }}>
          {activeLoans.map((loan) => (
            <LoanCard key={loan.id} loan={loan} onPaid={load} />
          ))}
        </div>
      )}

      {!loading && closedLoans.length > 0 && (
        <>
          <p className="page-eyebrow" style={{ marginBottom: 14 }}>
            Paid off
          </p>
          <div className="loan-grid">
            {closedLoans.map((loan) => (
              <LoanCard key={loan.id} loan={loan} onPaid={load} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

// ============================================================
// SAVINGS / PAWN-GOLD TAB (unchanged behaviour, generic FinanceItem)
// ============================================================
function FinanceItemTab({ type, familyId, members }) {
  const isSaving = type === "saving";
  const listFn = isSaving ? "listSavings" : "listPawnGold";
  const addFn = isSaving ? "addSaving" : "addPawnGold";
  const label = isSaving ? "Saving" : "Pawn gold";

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyItemForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    financeApi[listFn](familyId)
      .then((res) => setEntries(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [type, familyId]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);

    const selectedMember = members.find((m) => String(m.id) === String(form.familyMemberId));
    const payload = {
      amount: Number(form.amount),
      description: form.description || undefined,
      familyId,
      familyMemberId: selectedMember?.id,
      familyMemberName: selectedMember?.fullName,
    };
    try {
      await financeApi[addFn](payload);
      setForm(emptyItemForm);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid-2">
      <div className="card card-pad">
        <div className="card-header">
          <h2>{label} records</h2>
          <p style={{ margin: 0 }}>{entries.length} recorded</p>
        </div>

        {loading && <div className="loading-line" />}
        {error && <div className="form-error">{error}</div>}

        {!loading && !error && entries.length === 0 && (
          <EmptyState title={`No ${label.toLowerCase()} entries yet`} hint="Use the form on the right to add the first entry." />
        )}

        {!loading && entries.length > 0 && (
          <table className="ledger">
            <thead>
              <tr>
                <th>Who</th>
                <th>Description</th>
                <th>Recorded</th>
                <th style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {entries
                .slice()
                .reverse()
                .map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.familyMemberName || "—"}</td>
                    <td className="muted-cell">{entry.description || "—"}</td>
                    <td className="muted-cell">{formatDateTime(entry.createdAt)}</td>
                    <td className="num" style={{ textAlign: "right" }}>
                      {formatCurrency(entry.amount)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card card-pad">
        <div className="card-header">
          <h2>New {label.toLowerCase()}</h2>
        </div>

        {formError && <div className="form-error">{formError}</div>}

        <form onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="amount">Amount (₹)</label>
            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0.00"
            />
          </div>

          <div className="field">
            <label htmlFor="familyMember">Whose {label.toLowerCase()}?</label>
            <select
              id="familyMember"
              value={form.familyMemberId}
              onChange={(e) => setForm({ ...form, familyMemberId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.relationship})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder={isSaving ? "Fixed deposit - SBI" : "20g gold chain pledged at Muthoot Finance"}
            />
          </div>

          <button className="btn btn-brass" type="submit" disabled={submitting} style={{ width: "100%" }}>
            {submitting ? "Saving…" : `Record ${label.toLowerCase()}`}
          </button>
        </form>
      </div>
    </div>
  );
}
