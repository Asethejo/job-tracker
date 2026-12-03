import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { daysSince, formatDate } from "../format";
import { useToast } from "../toast";
import {
  ACTIVITY_LABELS,
  STATUSES,
  STATUS_LABELS,
  USER_ACTIVITY_TYPES,
  type Application,
  type ActivityType,
  type ApplicationDetail,
  type Status,
} from "../types";
import Modal from "./Modal";
import Stars from "./Stars";

interface Props {
  id: string;
  onClose: () => void;
  onEdit: (app: Application) => void;
  onChanged: () => void;
  onDeleted: () => void;
}

export default function ApplicationDetailModal({ id, onClose, onEdit, onChanged, onDeleted }: Props) {
  const toast = useToast();
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<ActivityType>("NOTE");
  const [summary, setSummary] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  const load = useCallback(() => {
    api.get(id).then(setApp).catch((e: Error) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const fail = (e: unknown) => toast(e instanceof Error ? e.message : "Something went wrong", "error");

  async function addActivity(e: FormEvent) {
    e.preventDefault();
    if (!summary.trim()) return;
    try {
      await api.addActivity(id, { type, summary: summary.trim() });
      setSummary("");
      toast("Activity logged");
      load();
      onChanged();
    } catch (err) {
      fail(err);
    }
  }

  async function removeActivity(activityId: string) {
    try {
      await api.removeActivity(id, activityId);
      load();
      onChanged();
    } catch (err) {
      fail(err);
    }
  }

  async function changeStatus(status: Status) {
    try {
      await api.update(id, { status });
      toast(`Moved to ${STATUS_LABELS[status]}`);
      load();
      onChanged();
    } catch (err) {
      fail(err);
    }
  }

  async function changePriority(priority: number) {
    try {
      await api.update(id, { priority });
      load();
      onChanged();
    } catch (err) {
      fail(err);
    }
  }

  async function addContact(e: FormEvent) {
    e.preventDefault();
    if (!contactName.trim()) return;
    try {
      await api.createContact({
        name: contactName.trim(),
        email: contactEmail.trim() || null,
        title: null,
        applicationId: id,
      });
      setContactName("");
      setContactEmail("");
      toast("Contact saved");
      load();
    } catch (err) {
      fail(err);
    }
  }

  async function removeContact(contactId: string) {
    try {
      await api.removeContact(contactId);
      load();
    } catch (err) {
      fail(err);
    }
  }

  async function remove() {
    if (!confirm(`Delete ${app?.company} — ${app?.role}? This can't be undone.`)) return;
    try {
      await api.remove(id);
      onDeleted();
    } catch (err) {
      fail(err);
    }
  }

  if (error) {
    return (
      <Modal title="Application" onClose={onClose}>
        <p className="error">{error}</p>
      </Modal>
    );
  }
  if (!app) {
    return (
      <Modal title="Application" onClose={onClose}>
        <p className="muted">Loading...</p>
      </Modal>
    );
  }

  const idle = daysSince(app.updatedAt);

  return (
    <Modal title={app.company} onClose={onClose} wide>
      <div className="detail-head">
        <div>
          <h2>{app.role}</h2>
          <p className="muted">
            Applied {formatDate(app.appliedOn)} · Last update {idle === 0 ? "today" : `${idle} days ago`}
          </p>
        </div>
        <Stars value={app.priority} onChange={changePriority} />
      </div>

      <div className="detail-row">
        <select value={app.status} onChange={(e) => changeStatus(e.target.value as Status)} aria-label="Status">
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        {app.followUpOn && <span className="tag">Follow-up {formatDate(app.followUpOn)}</span>}
        {app.jobUrl && (
          <a href={app.jobUrl} target="_blank" rel="noreferrer">
            View job posting ↗
          </a>
        )}
      </div>

      {app.notes && <p className="notes">{app.notes}</p>}

      <div className="detail-grid">
        <section>
          <h3>Activity</h3>
          <form className="inline-form" onSubmit={addActivity}>
            <select value={type} onChange={(e) => setType(e.target.value as ActivityType)} aria-label="Activity type">
              {USER_ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {ACTIVITY_LABELS[t]}
                </option>
              ))}
            </select>
            <input placeholder="What happened?" value={summary} onChange={(e) => setSummary(e.target.value)} />
            <button type="submit" disabled={!summary.trim()}>
              Add
            </button>
          </form>

          <ul className="timeline">
            {app.activities.length === 0 && <li className="muted">No activity yet.</li>}
            {app.activities.map((a) => (
              <li key={a.id} className="tl-item">
                <span className={`tl-dot tl-${a.type.toLowerCase()}`} />
                <div className="tl-body">
                  <div>
                    <strong>{ACTIVITY_LABELS[a.type]}</strong>{" "}
                    <span className="muted small">{formatDate(a.occurredAt)}</span>
                  </div>
                  <p>{a.summary}</p>
                </div>
                <button className="ghost icon" onClick={() => removeActivity(a.id)} aria-label="Delete activity">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3>Contacts</h3>
          <form className="inline-form stack" onSubmit={addContact}>
            <input placeholder="Name" value={contactName} onChange={(e) => setContactName(e.target.value)} />
            <input placeholder="Email (optional)" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
            <button type="submit" disabled={!contactName.trim()}>
              Add contact
            </button>
          </form>

          <ul className="plain">
            {app.contacts.length === 0 && <li className="muted">No contacts linked yet.</li>}
            {app.contacts.map((c) => (
              <li key={c.id} className="row-item">
                <div>
                  <strong>{c.name}</strong>
                  {c.email && <div className="muted small">{c.email}</div>}
                </div>
                <button className="ghost icon" onClick={() => removeContact(c.id)} aria-label="Remove contact">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="modal-foot">
        <button className="danger" onClick={remove}>
          Delete
        </button>
        <button className="ghost" onClick={() => onEdit(app)}>
          Edit details
        </button>
      </div>
    </Modal>
  );
}
