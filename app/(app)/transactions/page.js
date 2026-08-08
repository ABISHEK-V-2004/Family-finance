"use client";
import { useEffect, useState } from "react";
import { transactionApi } from "../../../utils/endpoints";
import { useHousehold } from "../../../context/HouseholdContext";
import { useFamilyMembers } from "../../../utils/useFamilyMembers";
import EmptyState from "../../../components/EmptyState";
import Stamp from "../../../components/Stamp";
import { formatCurrency, formatDateTime } from "../../../utils/format";

const emptyForm = { amount: "", category: "", description: "", familyMemberId: "" };

export default function Transactions() {
  const { familyId } = useHousehold();
  const { members } = useFamilyMembers(familyId);
  const [tab, setTab] = useState("income");
  const [income, setIncome] = useState([]);
  const [expense, setExpense] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    Promise.all([transactionApi.listIncome(), transactionApi.listExpense()])
      .then(([incomeRes, expenseRes]) => {
        setIncome(incomeRes.data || []);
        setExpense(expenseRes.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);

    const selectedMember = members.find((m) => String(m.id) === String(form.familyMemberId));
    const payload = {
      amount: Number(form.amount),
      category: form.category || undefined,
      description: form.description || undefined,
      familyId,
      familyMemberId: selectedMember?.id,
      familyMemberName: selectedMember?.fullName,
    };
    try {
      if (tab === "income") {
        await transactionApi.addIncome(payload);
      } else {
        await transactionApi.addExpense(payload);
      }
      setForm(emptyForm);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const rows = (tab === "income" ? income : expense).filter((t) => t.familyId === familyId);
  const isIncome = tab === "income";

  return (
    <>
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Household {familyId}</p>
          <h1 className="page-title">Transactions</h1>
          <p className="page-sub">Every income and expense entry, recorded as it happens - and whose it is.</p>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === "income" ? "active" : ""}`} onClick={() => setTab("income")}>
          Income
        </button>
        <button className={`tab ${tab === "expense" ? "active" : ""}`} onClick={() => setTab("expense")}>
          Expense
        </button>
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <div className="card-header">
            <h2>{isIncome ? "Income entries" : "Expense entries"}</h2>
            <p style={{ margin: 0 }}>{rows.length} recorded</p>
          </div>

          {loading && <div className="loading-line" />}
          {error && <div className="form-error">{error}</div>}

          {!loading && !error && rows.length === 0 && (
            <EmptyState
              title={`No ${tab} recorded yet`}
              hint="Use the form on the right to add the first entry."
            />
          )}

          {!loading && rows.length > 0 && (
            <table className="ledger">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Who</th>
                  <th>Recorded</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice()
                  .reverse()
                  .map((t) => (
                    <tr key={t.id}>
                      <td>
                        <Stamp tone={isIncome ? "income" : "expense"}>{t.category || tab}</Stamp>
                        {t.description && (
                          <div className="muted-cell" style={{ marginTop: 4 }}>
                            {t.description}
                          </div>
                        )}
                      </td>
                      <td className="muted-cell">{t.familyMemberName || "—"}</td>
                      <td className="muted-cell">{formatDateTime(t.createdAt)}</td>
                      <td className="num" style={{ textAlign: "right", color: isIncome ? "var(--emerald)" : "var(--clay)" }}>
                        {isIncome ? "+" : "−"}
                        {formatCurrency(t.amount)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <h2>Record {isIncome ? "income" : "expense"}</h2>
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
              <label htmlFor="familyMember">Whose {isIncome ? "income" : "expense"}?</label>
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
              {members.length === 0 && (
                <span className="hint">No family members added yet - add some on the Family page first.</span>
              )}
            </div>

            <div className="field">
              <label htmlFor="category">Category</label>
              <input
                id="category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder={isIncome ? "Salary, Freelance…" : "Groceries, Utilities…"}
              />
            </div>

            <div className="field">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional note"
              />
            </div>

            <button className="btn btn-brass" type="submit" disabled={submitting} style={{ width: "100%" }}>
              {submitting ? "Saving…" : `Record ${isIncome ? "income" : "expense"}`}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
