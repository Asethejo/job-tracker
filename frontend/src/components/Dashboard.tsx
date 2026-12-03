import { useCallback, useEffect, useState } from "react";
import { api, downloadCalendar } from "../api";
import { addDays, daysSince, formatDate } from "../format";
import { useToast } from "../toast";
import { STATUSES, STATUS_LABELS, type Application, type Stats } from "../types";

function Kpi({ label, value, hint, accent }: { label: string; value: number | string; hint?: string; accent?: boolean }) {
  return (
    <div className={`card kpi ${accent ? "kpi-accent" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}

export default function Dashboard() {
  const toast = useToast();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.stats().then(setStats).catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function logFollowUp(app: Application) {
    try {
      await api.addActivity(app.id, { type: "FOLLOW_UP", summary: "Sent a follow-up" });
      await api.update(app.id, { followUpOn: addDays(7) });
      toast(`Logged follow-up for ${app.company}. Next reminder in 7 days.`);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong", "error");
    }
  }

  async function exportCalendar() {
    try {
      await downloadCalendar();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not export", "error");
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="muted">Loading your dashboard...</p>;

  const maxWeek = Math.max(1, ...stats.weekly.map((w) => w.count));
  const maxStatus = Math.max(1, ...STATUSES.map((s) => stats.byStatus[s]));

  return (
    <section>
      <div className="page-head">
        <div>
          <p className="kicker">Overview</p>
          <h1>Your job search</h1>
        </div>
        <button className="ghost" onClick={exportCalendar}>
          Export follow-ups to calendar
        </button>
      </div>

      <div className="kpis">
        <Kpi label="Applications" value={stats.total} />
        <Kpi label="Response rate" value={`${stats.responseRate}%`} hint="Moved past 'Applied'" />
        <Kpi label="Interview rate" value={`${stats.interviewRate}%`} hint="Interviewing or offer" />
        <Kpi label="Offers" value={stats.offers} accent />
      </div>

      <div className="dash-grid">
        <div className="card">
          <h3>Needs action</h3>
          {stats.followUps.length === 0 && stats.stale.length === 0 && (
            <p className="muted">Nothing needs attention right now. Nice work.</p>
          )}

          {stats.followUps.length > 0 && (
            <>
              <p className="sub">Follow-ups due</p>
              <ul className="plain">
                {stats.followUps.map((a) => (
                  <li key={a.id} className="row-item">
                    <div>
                      <strong>{a.company}</strong> <span className="muted">· {a.role}</span>
                      <div className="muted small">Due {a.followUpOn && formatDate(a.followUpOn)}</div>
                    </div>
                    <button className="small" onClick={() => logFollowUp(a)}>
                      Log follow-up
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {stats.stale.length > 0 && (
            <>
              <p className="sub">Quiet for a week or more</p>
              <ul className="plain">
                {stats.stale.map((a) => (
                  <li key={a.id} className="row-item">
                    <div>
                      <strong>{a.company}</strong> <span className="muted">· {a.role}</span>
                    </div>
                    <span className="tag warn">{daysSince(a.updatedAt)}d idle</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="card">
          <h3>Upcoming interviews</h3>
          {stats.upcomingInterviews.length === 0 ? (
            <p className="muted">No interviews scheduled yet.</p>
          ) : (
            <ul className="plain">
              {stats.upcomingInterviews.map((a) => (
                <li key={a.id} className="row-item">
                  <div>
                    <strong>{a.company}</strong> <span className="muted">· {a.role}</span>
                    <div className="muted small">
                      {a.interviewAt &&
                        new Date(a.interviewAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3>Applications per week</h3>
          <div className="week-chart">
            {stats.weekly.map((w) => (
              <div key={w.weekStart} className="week-col">
                <span className="week-count">{w.count}</span>
                <div className="week-bar" style={{ height: `${(w.count / maxWeek) * 100}%` }} />
                <small>{new Date(w.weekStart).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3>Pipeline</h3>
          {STATUSES.map((s) => (
            <div key={s} className="bar-row">
              <span className="bar-label">{STATUS_LABELS[s]}</span>
              <div className="bar-track">
                <div className={`bar bar-${s.toLowerCase()}`} style={{ width: `${(stats.byStatus[s] / maxStatus) * 100}%` }} />
              </div>
              <span className="bar-count">{stats.byStatus[s]}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
