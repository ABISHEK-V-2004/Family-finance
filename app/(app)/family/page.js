"use client";
import { useEffect, useState } from "react";
import { familyApi } from "../../../utils/endpoints";
import { useHousehold } from "../../../context/HouseholdContext";
import EmptyState from "../../../components/EmptyState";
import { formatDate } from "../../../utils/format";

const RELATIONSHIPS = ["Father", "Mother", "Son", "Daughter", "Spouse", "Sibling", "Other"];

const emptyForm = { fullName: "", relationship: "Father", age: "" };

export default function FamilyMembers() {
  const { familyId } = useHousehold();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const load = () => {
    setLoading(true);
    familyApi
      .list()
      .then((res) => setMembers(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const startEdit = (member) => {
    setEditingId(member.id);
    setForm({
      fullName: member.fullName,
      relationship: member.relationship,
      age: member.age ?? "",
    });
    setFormError("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSubmitting(true);
    const payload = {
      fullName: form.fullName,
      relationship: form.relationship,
      age: form.age === "" ? null : Number(form.age),
      familyId,
    };
    try {
      if (editingId) {
        await familyApi.update(editingId, payload);
      } else {
        await familyApi.create(payload);
      }
      cancelEdit();
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const householdMembers = members.filter((m) => m.familyId === familyId);

  return (
    <>
      <div className="page-header">
        <div>
          <p className="page-eyebrow">Household {familyId}</p>
          <h1 className="page-title">Family</h1>
          <p className="page-sub">Everyone recorded as part of this household's ledger.</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <div className="card-header">
            <h2>Members</h2>
            <p style={{ margin: 0 }}>{householdMembers.length} recorded</p>
          </div>

          {loading && <div className="loading-line" />}
          {error && <div className="form-error">{error}</div>}

          {!loading && !error && householdMembers.length === 0 && (
            <EmptyState
              title="No members recorded yet"
              hint="Add the first family member using the form on the right."
            />
          )}

          {!loading && householdMembers.length > 0 && (
            <table className="ledger">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Relationship</th>
                  <th>Age</th>
                  <th>Added</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {householdMembers.map((m) => (
                  <tr key={m.id}>
                    <td>{m.fullName}</td>
                    <td className="muted-cell">{m.relationship}</td>
                    <td className="num">{m.age ?? "—"}</td>
                    <td className="muted-cell">{formatDate(m.createdAt)}</td>
                    <td>
                      <button className="btn btn-ghost" style={{ padding: "6px 12px" }} onClick={() => startEdit(m)}>
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <h2>{editingId ? "Edit member" : "Add a member"}</h2>
          </div>

          {formError && <div className="form-error">{formError}</div>}

          <form onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Arjun Kumar"
              />
            </div>

            <div className="field">
              <label htmlFor="relationship">Relationship</label>
              <select
                id="relationship"
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}
              >
                {RELATIONSHIPS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="age">Age</label>
              <input
                id="age"
                type="number"
                min="0"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="Optional"
              />
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-brass" type="submit" disabled={submitting}>
                {submitting ? "Saving…" : editingId ? "Save changes" : "Add member"}
              </button>
              {editingId && (
                <button type="button" className="btn btn-ghost" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
