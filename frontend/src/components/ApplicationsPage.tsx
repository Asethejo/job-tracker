import { useEffect, useState } from "react";
import { api, type ApplicationInput } from "../api";
import { daysSince, formatDate } from "../format";
import { useToast } from "../toast";
import { STATUSES, STATUS_LABELS, type Application, type Status } from "../types";
import ApplicationDetailModal from "./ApplicationDetail";
import ApplicationForm from "./ApplicationForm";
import Board from "./Board";
import Modal from "./Modal";
import Stars from "./Stars";

const OPEN: Status[] = ["APPLIED", "INTERVIEWING"];

export default function ApplicationsPage() {
  const toast = useToast();
  const [apps, setApps] = useState<Application[]>([]);
  const [status, setStatus] = useState<Status | "">("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Application | "new" | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [view, setView] = useState<"board" | "table">("board");

  // Debounced fetch so typing in search doesn't send a request on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      api
        .list({ status, search })
        .then((list) => {
          setApps(list);
          setError(null);
        })
        .catch((e: Error) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [status, search, reloadKey]);

  const refresh = () => setReloadKey((k) => k + 1);

  async function save(data: ApplicationInput) {
    if (editing && editing !== "new") {
      await api.update(editing.id, data);
      toast("Application updated");
    } else {
      await api.create(data);
      toast("Application added");
    }
    setEditing(null);
    refresh();
  }

  async function moveApp(id: string, next: Status) {
    try {
      await api.update(id, { status: next });
      toast(`Moved to ${STATUS_LABELS[next]}`);
      refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not move application", "error");
    }
  }

  const hasFilters = status !== "" || search !== "";

  return (
    <section>
      <div className="page-head">
        <div>
          <p className="kicker">Pipeline</p>
          <h1>Applications</h1>
        </div>
        <div className="seg">
          <button className={view === "board" ? "on" : "ghost"} onClick={() => setView("board")}>
            Board
          </button>
          <button className={view === "table" ? "on" : "ghost"} onClick={() => setView("table")}>
            Table
          </button>
        </div>
        <button onClick={() => setEditing("new")}>+ Add application</button>
      </div>

      <div className="filters">
        <input placeholder="Search company or role" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value as Status | "")}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      {view === "board" ? (
        loading ? (
          <p className="muted">Loading...</p>
        ) : (
          <Board apps={apps} onOpen={setDetailId} onMove={moveApp} />
        )
      ) : loading ? (
        <p className="muted">Loading...</p>
      ) : apps.length === 0 ? (
        <div className="card empty">
          <h3>{hasFilters ? "No matches" : "No applications yet"}</h3>
          <p className="muted">
            {hasFilters ? "Try a different search or status." : "Add your first application to start tracking your pipeline."}
          </p>
          {!hasFilters && <button onClick={() => setEditing("new")}>+ Add application</button>}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Applied</th>
                <th>Follow-up</th>
                <th>Last update</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => {
                const open = OPEN.includes(a.status);
                const overdue = open && a.followUpOn !== null && new Date(a.followUpOn) < new Date();
                const idle = daysSince(a.updatedAt);
                return (
                  <tr key={a.id} className="clickable" onClick={() => setDetailId(a.id)}>
                    <td>
                      <strong>{a.company}</strong>
                    </td>
                    <td>
                      {a.role}
                      {a.jobUrl && <span className="muted"> ↗</span>}
                    </td>
                    <td>
                      <span className={`badge badge-${a.status.toLowerCase()}`}>{STATUS_LABELS[a.status]}</span>
                    </td>
                    <td>
                      <Stars value={a.priority} />
                    </td>
                    <td>{formatDate(a.appliedOn)}</td>
                    <td className={overdue ? "overdue" : ""}>{a.followUpOn ? formatDate(a.followUpOn) : "—"}</td>
                    <td className={open && idle >= 7 ? "warn-text" : "muted"}>
                      {idle === 0 ? "Today" : `${idle}d ago`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {detailId && (
        <ApplicationDetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
          onEdit={(app) => {
            setDetailId(null);
            setEditing(app);
          }}
          onChanged={refresh}
          onDeleted={() => {
            setDetailId(null);
            toast("Application deleted");
            refresh();
          }}
        />
      )}

      {editing && (
        <Modal
          title={editing === "new" ? "New application" : "Edit application"}
          onClose={() => setEditing(null)}
          wide
        >
          <ApplicationForm
            initial={editing === "new" ? null : editing}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </section>
  );
}
