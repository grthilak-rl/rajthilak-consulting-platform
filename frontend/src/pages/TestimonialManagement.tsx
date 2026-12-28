import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ApiError,
  createTestimonialInvite,
  deleteTestimonial,
  fetchCaseStudiesAdmin,
  fetchTestimonialsAdmin,
  setToken,
  updateTestimonial,
} from "../api/client";
import { TestimonialAvatar } from "../components/Testimonials";
import type { AdminTestimonial, CaseStudy, TestimonialStatus } from "../types";
import "./AdminDashboard.css";
import "./PortfolioManagement.css";
import "./TestimonialManagement.css";

const FILTERS = ["all", "pending", "approved", "rejected"] as const;
const STATUS_LABELS: Record<TestimonialStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};
const EXCERPT_LENGTH = 120;

const inviteUrl = (token: string) => `${window.location.origin}/testimonial/submit/${token}`;

function VerifiedBadge() {
  return (
    <span className="verified-badge" title="Submitted by the client through a personal invite link">
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M5 8.2l2 2 4-4.4" stroke="var(--color-surface)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Verified client
    </span>
  );
}

function InviteLink({ invite, onDelete }: { invite: AdminTestimonial; onDelete: () => void }) {
  const [copied, setCopied] = useState(false);
  const url = inviteUrl(invite.token ?? "");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The link stays selectable in its box.
      alert("Could not copy. Select the link and copy it by hand.");
    }
  }

  return (
    <li className="tm-invite">
      <input type="text" readOnly value={url} aria-label="Invite link" onFocus={(e) => e.target.select()} />
      <span className="tm-invite-date">{new Date(invite.created_at).toLocaleDateString()}</span>
      <button type="button" className="tm-action tm-action-primary" onClick={copy}>{copied ? "Copied" : "Copy"}</button>
      <button type="button" className="tm-action tm-action-danger" onClick={onDelete}>Delete</button>
    </li>
  );
}

export default function TestimonialManagement() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AdminTestimonial[]>([]);
  const [projects, setProjects] = useState<CaseStudy[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  function isAuthError(err: unknown): boolean {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      setToken(null);
      navigate("/admin/login");
      return true;
    }
    return false;
  }

  useEffect(() => {
    Promise.all([fetchTestimonialsAdmin(), fetchCaseStudiesAdmin()])
      .then(([testimonials, caseStudies]) => {
        setItems(testimonials);
        setProjects(caseStudies);
      })
      .catch((err: unknown) => {
        if (!isAuthError(err)) setLoadError((err as Error).message);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(action: () => Promise<void>) {
    setActionError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      if (!isAuthError(err)) setActionError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const invite = () => run(async () => {
    const created = await createTestimonialInvite();
    setItems((prev) => [created, ...prev]);
  });

  const update = (id: string, changes: Parameters<typeof updateTestimonial>[1]) => run(async () => {
    const updated = await updateTestimonial(id, changes);
    setItems((prev) => prev.map((t) => (t.id === id ? updated : t)));
  });

  const remove = (id: string, question: string) => {
    if (!confirm(question)) return;
    run(async () => {
      await deleteTestimonial(id);
      setItems((prev) => prev.filter((t) => t.id !== id));
    });
  };

  function toggleText(id: string) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const unusedInvites = items.filter((t) => t.testimonial_text === null);
  const submitted = items.filter((t) => t.testimonial_text !== null);
  const shown = submitted.filter((t) => filter === "all" || t.status === filter);
  const count = (f: (typeof FILTERS)[number]) =>
    f === "all" ? submitted.length : submitted.filter((t) => t.status === f).length;

  return (
    <div className="portfolio-mgmt testimonial-mgmt">
      <div className="portfolio-mgmt-inner">
        <div className="admin-dash-header">
          <h1>Testimonials</h1>
          <div className="admin-dash-actions">
            <button type="button" className="btn-new-cs" onClick={invite} disabled={busy || loading || !!loadError}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Generate Invite Link
            </button>
          </div>
        </div>

        {actionError && <p className="tm-action-error" role="alert">{actionError}</p>}

        {loading ? (
          <div className="admin-table-wrap">
            {[0, 1, 2].map((i) => (
              <div className="admin-skeleton-row" key={i}>
                <div className="skel-block" style={{ width: "25%" }} />
                <div className="skel-block" style={{ width: "40%" }} />
                <div className="skel-block" style={{ width: "15%" }} />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="admin-error">
            <p>{loadError}</p>
            <button onClick={() => window.location.reload()}>Retry</button>
          </div>
        ) : (
          <>
            {unusedInvites.length > 0 && (
              <section className="tm-invites">
                <h2>Unused invite links</h2>
                <p>Send each link to one client. It stops working once they submit.</p>
                <ul>
                  {unusedInvites.map((t) => (
                    <InviteLink
                      key={t.id}
                      invite={t}
                      onDelete={() => remove(t.id, "Delete this invite link? It will stop working.")}
                    />
                  ))}
                </ul>
              </section>
            )}

            <div className="admin-toolbar">
              <div className="admin-filters">
                <div className="admin-filter-group">
                  <span className="admin-filter-label">Status</span>
                  {FILTERS.map((f) => (
                    <button
                      key={f}
                      className={`filter-pill${filter === f ? " active" : ""}`}
                      aria-pressed={filter === f}
                      onClick={() => setFilter(f)}
                    >
                      {f === "all" ? "All" : STATUS_LABELS[f]} ({count(f)})
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {shown.length === 0 ? (
              <div className="admin-table-wrap">
                <div className="admin-empty">
                  <h3>{submitted.length === 0 ? "No testimonials yet" : "No matching testimonials"}</h3>
                  <p>{submitted.length === 0 ? "Generate an invite link and send it to a client." : "Try another status."}</p>
                </div>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Company</th>
                      <th>Testimonial</th>
                      <th>Status</th>
                      <th>Linked project</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((t) => {
                      const text = t.testimonial_text ?? "";
                      const long = text.length > EXCERPT_LENGTH;
                      const open = openIds.has(t.id);
                      return (
                        <tr key={t.id}>
                          <td data-label="Name">
                            <div className="tm-person">
                              <TestimonialAvatar name={t.name ?? ""} photo={t.photo} />
                              <div>
                                <div className="cs-title">{t.name}</div>
                                <div className="cs-role">{t.role}</div>
                                {t.linkedin_url && (
                                  <a href={t.linkedin_url} target="_blank" rel="noopener noreferrer" className="tm-linkedin">LinkedIn</a>
                                )}
                              </div>
                            </div>
                          </td>
                          <td data-label="Company"><span className="cs-industry">{t.company}</span></td>
                          <td data-label="Text" className="tm-excerpt">
                            <div>
                              {long && !open ? `${text.slice(0, EXCERPT_LENGTH).trimEnd()}…` : text}
                              {long && (
                                <button type="button" className="tm-more" aria-expanded={open} onClick={() => toggleText(t.id)}>
                                  {open ? "Show less" : "Read more"}
                                </button>
                              )}
                            </div>
                          </td>
                          <td data-label="Status">
                            <div className="tm-status">
                              <span className={`status-badge status-${t.status}`}>{STATUS_LABELS[t.status]}</span>
                              {t.status === "approved" && t.verified && <VerifiedBadge />}
                            </div>
                          </td>
                          <td data-label="Linked project">
                            <select
                              className="tm-project-select"
                              aria-label={`Project linked to ${t.name}'s testimonial`}
                              value={t.project_id ?? ""}
                              disabled={busy}
                              onChange={(e) => update(t.id, { project_id: e.target.value || null })}
                            >
                              <option value="">None (optional)</option>
                              {projects.map((p) => (
                                <option key={p.id} value={p.id}>{p.title}{p.is_active ? "" : " (hidden)"}</option>
                              ))}
                            </select>
                          </td>
                          <td data-label="Actions">
                            <div className="tm-actions">
                              {t.status !== "approved" && (
                                <button type="button" className="tm-action tm-action-primary" disabled={busy} onClick={() => update(t.id, { status: "approved" })}>Approve</button>
                              )}
                              {t.status !== "rejected" && (
                                <button type="button" className="tm-action" disabled={busy} onClick={() => update(t.id, { status: "rejected" })}>Reject</button>
                              )}
                              <button type="button" className="tm-action tm-action-danger" disabled={busy} onClick={() => remove(t.id, `Delete the testimonial from ${t.name}? This cannot be undone.`)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
