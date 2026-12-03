import { useState, type FormEvent } from "react";
import type { ApplicationInput } from "../api";
import { STATUSES, STATUS_LABELS, type Application, type Status } from "../types";
import Stars from "./Stars";

interface Props {
  initial: Application | null;
  onSave: (data: ApplicationInput) => Promise<void>;
  onCancel: () => void;
}

function toLocalInput(iso: string) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

const today = () => new Date().toISOString().slice(0, 10);

export default function ApplicationForm({ initial, onSave, onCancel }: Props) {
  const [company, setCompany] = useState(initial?.company ?? "");
  const [role, setRole] = useState(initial?.role ?? "");
  const [status, setStatus] = useState<Status>(initial?.status ?? "APPLIED");
  const [appliedOn, setAppliedOn] = useState(initial ? initial.appliedOn.slice(0, 10) : today());
  const [followUpOn, setFollowUpOn] = useState(initial?.followUpOn?.slice(0, 10) ?? "");
  const [jobUrl, setJobUrl] = useState(initial?.jobUrl ?? "");
  const [interviewAt, setInterviewAt] = useState(initial?.interviewAt ? toLocalInput(initial.interviewAt) : "");
  const [priority, setPriority] = useState(initial?.priority ?? 0);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onSave({
        company,
        role,
        status,
        appliedOn,
        followUpOn: followUpOn || null,
        jobUrl: jobUrl.trim() || null,
        interviewAt: interviewAt ? new Date(interviewAt).toISOString() : null,
        priority,
        notes: notes.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label>
          Company
          <input required value={company} onChange={(e) => setCompany(e.target.value)} />
        </label>
        <label>
          Role
          <input required value={role} onChange={(e) => setRole(e.target.value)} />
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Applied on
          <input type="date" required value={appliedOn} onChange={(e) => setAppliedOn(e.target.value)} />
        </label>
        <label>
          Follow-up reminder
          <input type="date" value={followUpOn} onChange={(e) => setFollowUpOn(e.target.value)} />
        </label>
        <label>
          Interview date and time
          <input type="datetime-local" value={interviewAt} onChange={(e) => setInterviewAt(e.target.value)} />
        </label>
        <label>
          Job posting link
          <input type="url" placeholder="https://..." value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} />
        </label>
      </div>

      <div className="field">
        <span>Priority</span>
        <Stars value={priority} onChange={setPriority} />
      </div>

      <label>
        Notes
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button type="button" className="ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" disabled={busy}>
          {busy ? "Saving..." : "Save application"}
        </button>
      </div>
    </form>
  );
}
