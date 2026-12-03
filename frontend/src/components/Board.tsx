import { useState } from "react";
import { formatDate } from "../format";
import { STATUSES, STATUS_LABELS, type Application, type Status } from "../types";
import Stars from "./Stars";

interface Props {
  apps: Application[];
  onOpen: (id: string) => void;
  onMove: (id: string, status: Status) => void;
}

// Drag a card between columns to change its status
export default function Board({ apps, onOpen, onMove }: Props) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<Status | null>(null);

  return (
    <div className="board">
      {STATUSES.map((s) => {
        const column = apps.filter((a) => a.status === s);
        return (
          <div
            key={s}
            className={`board-col ${over === s ? "drop" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(s);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              const app = apps.find((a) => a.id === dragId);
              if (app && app.status !== s) onMove(app.id, s);
              setDragId(null);
              setOver(null);
            }}
          >
            <div className="board-head">
              <span className={`badge badge-${s.toLowerCase()}`}>{STATUS_LABELS[s]}</span>
              <span className="muted small">{column.length}</span>
            </div>

            {column.map((a) => (
              <div
                key={a.id}
                className="board-card"
                draggable
                onDragStart={() => setDragId(a.id)}
                onDragEnd={() => {
                  setDragId(null);
                  setOver(null);
                }}
                onClick={() => onOpen(a.id)}
              >
                <strong>{a.company}</strong>
                <div className="muted small">{a.role}</div>
                <div className="board-meta">
                  <Stars value={a.priority} />
                  {a.interviewAt ? (
                    <span className="tag">Interview {formatDate(a.interviewAt)}</span>
                  ) : a.followUpOn ? (
                    <span className="tag">Follow-up {formatDate(a.followUpOn)}</span>
                  ) : null}
                </div>
              </div>
            ))}

            {column.length === 0 && <p className="muted small empty-col">Drop here</p>}
          </div>
        );
      })}
    </div>
  );
}
