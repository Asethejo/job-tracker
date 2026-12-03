import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { useToast } from "../toast";
import type { Application, Contact } from "../types";

export default function ContactsPage() {
  const toast = useToast();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [applicationId, setApplicationId] = useState("");

  const load = useCallback(async () => {
    const [c, a] = await Promise.all([api.listContacts(), api.list({})]);
    setContacts(c);
    setApps(a);
  }, []);

  useEffect(() => {
    load().catch(() => toast("Could not load contacts", "error"));
  }, [load, toast]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await api.createContact({
        name: name.trim(),
        email: email.trim() || null,
        title: title.trim() || null,
        applicationId: applicationId || null,
      });
      setName("");
      setEmail("");
      setTitle("");
      setApplicationId("");
      toast("Contact saved");
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save contact", "error");
    }
  }

  async function remove(id: string) {
    try {
      await api.removeContact(id);
      toast("Contact removed");
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not remove contact", "error");
    }
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <p className="kicker">People</p>
          <h1>Contacts</h1>
          <p className="muted">Recruiters and hiring managers, linked to the roles they're connected to.</p>
        </div>
      </div>

      <form className="card contact-form" onSubmit={add}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Title (e.g. Recruiter)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <select value={applicationId} onChange={(e) => setApplicationId(e.target.value)}>
          <option value="">No application</option>
          {apps.map((a) => (
            <option key={a.id} value={a.id}>
              {a.company} — {a.role}
            </option>
          ))}
        </select>
        <button type="submit" disabled={!name.trim()}>
          Add contact
        </button>
      </form>

      {contacts.length === 0 ? (
        <div className="card empty">
          <h3>No contacts yet</h3>
          <p className="muted">Save the people you talk to so you always know who to follow up with.</p>
        </div>
      ) : (
        <div className="contacts-grid">
          {contacts.map((c) => (
            <div key={c.id} className="card contact-card">
              <div className="avatar">{c.name.charAt(0).toUpperCase()}</div>
              <div className="contact-info">
                <strong>{c.name}</strong>
                {c.title && <div className="muted small">{c.title}</div>}
                {c.email && (
                  <a className="small" href={`mailto:${c.email}`}>
                    {c.email}
                  </a>
                )}
                {c.application && (
                  <span className="tag">
                    {c.application.company} · {c.application.role}
                  </span>
                )}
              </div>
              <button className="ghost icon" onClick={() => remove(c.id)} aria-label="Delete contact">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
