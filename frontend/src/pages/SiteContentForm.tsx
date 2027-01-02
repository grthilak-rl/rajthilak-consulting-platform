import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  ApiError,
  createSiteContent,
  updateSiteContent,
  fetchSiteContentAdmin,
  setToken,
  uploadFile,
} from "../api/client";
import type { SiteContentFormData } from "../types";
import "./SiteContentForm.css";

interface AboutHeroMeta {
  overline: string;
  heading: string;
  stats: { value: number; suffix: string; label: string }[];
  avatar: { initials: string; name: string; title: string; education: string; photoUrl: string; photoZoom: number; photoOffsetY: number; github: string; linkedin: string; email: string };
}

const DEFAULT_HERO_META: AboutHeroMeta = {
  overline: "About Me",
  heading: 'Building <span class="highlight">Scalable Systems</span> That Ship',
  stats: [
    { value: 10, suffix: "+", label: "Years Experience" },
    { value: 20, suffix: "+", label: "Projects Delivered" },
    { value: 4, suffix: "", label: "Industries" },
  ],
  avatar: { initials: "RT", name: "Raj Thilak", title: "Engineering Consultant & Architect", education: "", photoUrl: "", photoZoom: 100, photoOffsetY: 50, github: "https://github.com/rajthilak", linkedin: "https://linkedin.com/in/rajthilak", email: "raj@example.com" },
};

interface PhilosophyCard {
  title: string;
  description: string;
}

interface PhilosophyMeta {
  overline: string;
  heading: string;
  cards: PhilosophyCard[];
}

const DEFAULT_PHILOSOPHY_META: PhilosophyMeta = {
  overline: "Engineering Philosophy",
  heading: "How I Approach Engineering",
  cards: [
    { title: "Ship Early, Iterate Fast", description: "" },
    { title: "Boring Tech Over Hype", description: "" },
    { title: "Design for Observability", description: "" },
    { title: "Write Code People Can Read", description: "" },
  ],
};

interface HeroDescMeta {
  clients_label: string;
  clients: string[];
}

const DEFAULT_HERO_DESC_META: HeroDescMeta = {
  clients_label: "Trusted by teams at",
  clients: ["TechCorp", "StartupXYZ", "HealthSys Inc.", "TelecomOne"],
};

interface ServiceCard {
  title: string;
  description: string;
  icon: string;
  tags: string[];
  tagsRaw?: string;
}

interface ServicesMeta {
  overline: string;
  heading: string;
  cards: ServiceCard[];
}

const DEFAULT_SERVICES_META: ServicesMeta = {
  overline: "What I Do",
  heading: "Engagement Models",
  cards: [
    { title: "Full-Time Consulting", description: "", icon: "briefcase", tags: ["Team Integration", "Architecture", "Mentoring"] },
    { title: "Contract Engagements", description: "", icon: "edit", tags: ["Fixed Scope", "Clear Milestones", "Deliverables"] },
    { title: "One-Off Projects", description: "", icon: "clock", tags: ["Architecture Review", "PoC Builds", "Tech Advisory"] },
  ],
};

interface TechStackCategory {
  name: string;
  techs: string[];
  techsRaw?: string;
}

interface TechStackFormMeta {
  overline: string;
  heading: string;
  categories: TechStackCategory[];
}

const DEFAULT_TECH_STACK_META: TechStackFormMeta = {
  overline: "Technical Stack",
  heading: "What I Work With",
  categories: [
    { name: "Backend & APIs", techs: ["Python", "FastAPI", "Java", "Spring Boot"] },
    { name: "Frontend", techs: ["React", "TypeScript", "Next.js", "Vue.js"] },
    { name: "Database", techs: ["PostgreSQL", "Redis", "MongoDB"] },
    { name: "Messaging", techs: ["Kafka"] },
    { name: "Cloud & DevOps", techs: ["AWS", "Docker", "Kubernetes", "Terraform"] },
    { name: "AI & ML", techs: ["OpenAI", "LangChain", "Pinecone", "Hugging Face"] },
    { name: "Tools & Practices", techs: ["Git", "pytest", "Jest", "OpenAPI"] },
  ],
};

interface PortfolioMeta {
  overline: string;
  heading: string;
  cta_heading: string;
  cta_description: string;
  cta_button: string;
}

const DEFAULT_PORTFOLIO_META: PortfolioMeta = {
  overline: "Projects & Portfolio",
  heading: 'Systems I Have <span class="highlight">Designed & Built</span>',
  cta_heading: "Have a project in mind?",
  cta_description: "Whether it is a cloud migration, an MVP build, or an AI integration -- let us talk about how I can help your team ship.",
  cta_button: "Submit a Requirement",
};

export default function SiteContentForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = id !== "new";

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [key, setKey] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [heroMeta, setHeroMeta] = useState<AboutHeroMeta>({ ...DEFAULT_HERO_META });
  const [philosMeta, setPhilosMeta] = useState<PhilosophyMeta>({ ...DEFAULT_PHILOSOPHY_META });
  const [servicesMeta, setServicesMeta] = useState<ServicesMeta>({ ...DEFAULT_SERVICES_META });
  const [heroDescLabel, setHeroDescLabel] = useState(DEFAULT_HERO_DESC_META.clients_label);
  const [heroDescClientsRaw, setHeroDescClientsRaw] = useState(DEFAULT_HERO_DESC_META.clients.join(", "));
  const [techStackMeta, setTechStackMeta] = useState<TechStackFormMeta>({ ...DEFAULT_TECH_STACK_META });
  const [portfolioMeta, setPortfolioMeta] = useState<PortfolioMeta>({ ...DEFAULT_PORTFOLIO_META });
  const [avatarUploading, setAvatarUploading] = useState(false);

  const isAboutHero = key === "about_hero";
  const isHeroDesc = key === "hero_description";
  const isPhilosophy = key === "about_philosophy";
  const isServices = key === "home_services";
  const isTechStack = key === "about_tech_stack";
  const isPortfolio = key === "portfolio_hero";
  const isHtmlContent = key === "about_story" || key === "about_why_platform";

  useEffect(() => {
    if (!isEditMode || !id) return;

    fetchSiteContentAdmin()
      .then((items) => {
        const item = items.find((i) => i.id === id);
        if (!item) {
          setError("Content not found");
          return;
        }
        setKey(item.key);
        setTitle(item.title || "");
        setContent(item.content);

        if (item.key === "about_hero" && item.metadata) {
          const m = item.metadata as unknown as AboutHeroMeta;
          setHeroMeta({
            overline: m.overline || DEFAULT_HERO_META.overline,
            heading: m.heading || DEFAULT_HERO_META.heading,
            stats: m.stats?.length ? m.stats : DEFAULT_HERO_META.stats,
            avatar: { ...DEFAULT_HERO_META.avatar, ...m.avatar },
          });
        }

        if (item.key === "hero_description" && item.metadata) {
          const m = item.metadata as unknown as HeroDescMeta;
          setHeroDescLabel(m.clients_label || DEFAULT_HERO_DESC_META.clients_label);
          const clients = m.clients?.length ? m.clients : DEFAULT_HERO_DESC_META.clients;
          setHeroDescClientsRaw(clients.join(", "));
        }

        if (item.key === "about_philosophy" && item.metadata) {
          const m = item.metadata as unknown as PhilosophyMeta;
          setPhilosMeta({
            overline: m.overline || DEFAULT_PHILOSOPHY_META.overline,
            heading: m.heading || DEFAULT_PHILOSOPHY_META.heading,
            cards: m.cards?.length ? m.cards : DEFAULT_PHILOSOPHY_META.cards,
          });
        }

        if (item.key === "home_services" && item.metadata) {
          const m = item.metadata as unknown as ServicesMeta;
          const cards = m.cards?.length ? m.cards : DEFAULT_SERVICES_META.cards;
          setServicesMeta({
            overline: m.overline || DEFAULT_SERVICES_META.overline,
            heading: m.heading || DEFAULT_SERVICES_META.heading,
            cards: cards.map((c) => ({ ...c, tagsRaw: c.tags.join(", ") })),
          });
        }

        if (item.key === "about_tech_stack" && item.metadata) {
          const m = item.metadata as unknown as TechStackFormMeta;
          setTechStackMeta({
            overline: m.overline || DEFAULT_TECH_STACK_META.overline,
            heading: m.heading || DEFAULT_TECH_STACK_META.heading,
            categories: m.categories?.length
              ? m.categories.map((c) => ({ ...c, techsRaw: c.techs.join(", ") }))
              : DEFAULT_TECH_STACK_META.categories,
          });
        }

        if (item.key === "portfolio_hero" && item.metadata) {
          const m = item.metadata as unknown as PortfolioMeta;
          setPortfolioMeta({
            overline: m.overline || DEFAULT_PORTFOLIO_META.overline,
            heading: m.heading || DEFAULT_PORTFOLIO_META.heading,
            cta_heading: m.cta_heading || DEFAULT_PORTFOLIO_META.cta_heading,
            cta_description: m.cta_description || DEFAULT_PORTFOLIO_META.cta_description,
            cta_button: m.cta_button || DEFAULT_PORTFOLIO_META.cta_button,
          });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setToken(null);
          navigate("/admin/login");
          return;
        }
        setError((err as Error).message);
      })
      .finally(() => setLoading(false));
  }, [id, isEditMode, navigate]);

  function updateStat(index: number, field: keyof AboutHeroMeta["stats"][0], value: string | number) {
    setHeroMeta((prev) => ({
      ...prev,
      stats: prev.stats.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    }));
  }

  async function handleAvatarPhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      const { url } = await uploadFile(file);
      setHeroMeta((prev) => ({
        ...prev,
        avatar: { ...prev.avatar, photoUrl: url },
      }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAvatarUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload: SiteContentFormData = {
      key,
      title: title || undefined,
      content,
      metadata: isAboutHero
        ? (heroMeta as unknown as Record<string, unknown>)
        : isHeroDesc
          ? ({ clients_label: heroDescLabel, clients: heroDescClientsRaw.split(",").map((c) => c.trim()).filter(Boolean) } as Record<string, unknown>)
          : isPhilosophy
            ? (philosMeta as unknown as Record<string, unknown>)
            : isServices
              ? ({
                  ...servicesMeta,
                  cards: servicesMeta.cards.map(({ tagsRaw, ...c }) => ({
                    ...c,
                    tags: (tagsRaw ?? c.tags.join(", ")).split(",").map((t) => t.trim()).filter(Boolean),
                  })),
                } as unknown as Record<string, unknown>)
              : isTechStack
                ? ({
                    overline: techStackMeta.overline,
                    heading: techStackMeta.heading,
                    categories: techStackMeta.categories.map(({ techsRaw, ...c }) => ({
                      ...c,
                      techs: (techsRaw ?? c.techs.join(", ")).split(",").map((t) => t.trim()).filter(Boolean),
                    })),
                  } as unknown as Record<string, unknown>)
                : isPortfolio
                  ? ({
                      overline: portfolioMeta.overline,
                      heading: portfolioMeta.heading,
                      cta_heading: portfolioMeta.cta_heading,
                      cta_description: portfolioMeta.cta_description,
                      cta_button: portfolioMeta.cta_button,
                    } as unknown as Record<string, unknown>)
                  : undefined,
    };

    try {
      if (isEditMode && id) {
        await updateSiteContent(id, payload);
      } else {
        await createSiteContent(payload);
      }
      navigate("/admin/site");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        setToken(null);
        navigate("/admin/login");
        return;
      }
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="cs-form-page">
        <div className="cs-form-inner">
          <div className="cs-form-skeleton">
            <div className="skel-block skel-title" />
            <div className="skel-card">
              <div className="skel-block" style={{ width: "80%" }} />
              <div className="skel-block" style={{ width: "60%" }} />
              <div className="skel-block" style={{ width: "70%" }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cs-form-page">
      <div className="cs-form-inner">
        {/* Header */}
        <div className="cs-form-header">
          <Link to="/admin/site" className="btn-back-dash" style={{ marginBottom: 16 }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to Site Content
          </Link>
          <h1>{isEditMode ? "Edit Content" : "New Content"}</h1>
        </div>

        {error && (
          <div className="alert-error">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4.5v4M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            {error}
          </div>
        )}

        <form className="cs-form" onSubmit={handleSubmit}>
          {/* Basic Info */}
          <div className="cs-form-section">
            <h2>Basic Information</h2>
            <div className="cs-form-grid">
              <div className="cs-form-field">
                <label htmlFor="sc-key">Key</label>
                <input
                  id="sc-key"
                  type="text"
                  value={key}
                  onChange={(e) => setKey(e.target.value)}
                  placeholder="about_hero"
                  required
                  disabled={isEditMode}
                />
                <span className="field-hint">Unique identifier (lowercase, underscores)</span>
              </div>
              <div className="cs-form-field">
                <label htmlFor="sc-title">{isHeroDesc ? "Tagline" : "Title"}</label>
                <input
                  id="sc-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isHeroDesc ? "Engineering Leader. Systems Architect." : "Display title"}
                />
                {isHeroDesc && (
                  <span className="field-hint">The multi-line heading on the homepage hero</span>
                )}
              </div>
              <div className="cs-form-field full-width">
                <label htmlFor="sc-content">Content</label>
                <textarea
                  id="sc-content"
                  rows={isHtmlContent ? 12 : 4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Main content text…"
                  required
                />
                {isAboutHero && (
                  <span className="field-hint">This is the lead paragraph displayed below the heading.</span>
                )}
                {isPhilosophy && (
                  <span className="field-hint">This is the subtitle displayed below the section heading.</span>
                )}
                {isServices && (
                  <span className="field-hint">This is the subtitle displayed below the section heading.</span>
                )}
                {isTechStack && (
                  <span className="field-hint">This is the subtitle displayed below the section heading.</span>
                )}
                {isPortfolio && (
                  <span className="field-hint">This is the subtitle displayed below the hero heading.</span>
                )}
                {isHtmlContent && (
                  <span className="field-hint">
                    HTML supported. Use &lt;p&gt; for paragraphs, &lt;strong&gt; for bold, &lt;hr&gt; for dividers.
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* About Hero — Structured Fields */}
          {isAboutHero && (
            <>
              <div className="cs-form-section">
                <h2>Hero Display</h2>
                <div className="cs-form-grid">
                  <div className="cs-form-field">
                    <label htmlFor="hero-overline">Overline</label>
                    <input
                      id="hero-overline"
                      type="text"
                      value={heroMeta.overline}
                      onChange={(e) => setHeroMeta((p) => ({ ...p, overline: e.target.value }))}
                      placeholder="About Me"
                    />
                  </div>
                  <div className="cs-form-field full-width">
                    <label htmlFor="hero-heading">Heading</label>
                    <input
                      id="hero-heading"
                      type="text"
                      value={heroMeta.heading}
                      onChange={(e) => setHeroMeta((p) => ({ ...p, heading: e.target.value }))}
                      placeholder='Building <span class="highlight">Scalable Systems</span> That Ship'
                    />
                    <span className="field-hint">
                      Use &lt;span class="highlight"&gt;…&lt;/span&gt; for accent-colored text.
                    </span>
                  </div>
                </div>
              </div>

              <div className="cs-form-section">
                <h2>Stats</h2>
                <div className="sc-stats-grid">
                  {heroMeta.stats.map((stat, i) => (
                    <div key={i} className="sc-stat-row">
                      <div className="cs-form-field">
                        <label>Value</label>
                        <input
                          type="number"
                          value={stat.value}
                          onChange={(e) => updateStat(i, "value", parseInt(e.target.value, 10) || 0)}
                        />
                      </div>
                      <div className="cs-form-field">
                        <label>Suffix</label>
                        <input
                          type="text"
                          value={stat.suffix}
                          onChange={(e) => updateStat(i, "suffix", e.target.value)}
                          placeholder="+"
                        />
                      </div>
                      <div className="cs-form-field" style={{ flex: 2 }}>
                        <label>Label</label>
                        <input
                          type="text"
                          value={stat.label}
                          onChange={(e) => updateStat(i, "label", e.target.value)}
                          placeholder="Years Experience"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cs-form-section">
                <h2>Avatar Card</h2>
                <div className="cs-form-grid">
                  <div className="cs-form-field">
                    <label htmlFor="avatar-initials">Initials</label>
                    <input
                      id="avatar-initials"
                      type="text"
                      value={heroMeta.avatar.initials}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, initials: e.target.value } }))
                      }
                      placeholder="RT"
                      maxLength={3}
                    />
                  </div>
                  <div className="cs-form-field">
                    <label htmlFor="avatar-name">Name</label>
                    <input
                      id="avatar-name"
                      type="text"
                      value={heroMeta.avatar.name}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, name: e.target.value } }))
                      }
                      placeholder="Raj Thilak"
                    />
                  </div>
                  <div className="cs-form-field full-width">
                    <label htmlFor="avatar-title">Title</label>
                    <input
                      id="avatar-title"
                      type="text"
                      value={heroMeta.avatar.title}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, title: e.target.value } }))
                      }
                      placeholder="Engineering Consultant & Architect"
                    />
                  </div>
                  <div className="cs-form-field full-width">
                    <label htmlFor="avatar-education">Education / Degree</label>
                    <input
                      id="avatar-education"
                      type="text"
                      value={heroMeta.avatar.education}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, education: e.target.value } }))
                      }
                      placeholder="B.Tech, Computer Science"
                    />
                    <span className="field-hint">Leave blank to hide on the About page.</span>
                  </div>
                  <div className="cs-form-field full-width">
                    <label>Profile Photo</label>
                    {heroMeta.avatar.photoUrl && (
                      <div className="avatar-photo-adjuster">
                        <div className="avatar-photo-preview-circle">
                          <img
                            src={heroMeta.avatar.photoUrl}
                            alt="Current avatar"
                            style={{
                              objectPosition: `center ${heroMeta.avatar.photoOffsetY}%`,
                              transform: `scale(${heroMeta.avatar.photoZoom / 100})`,
                            }}
                          />
                        </div>
                        <div className="avatar-photo-controls">
                          <div className="avatar-slider">
                            <label>Zoom: {heroMeta.avatar.photoZoom}%</label>
                            <input
                              type="range"
                              min={100}
                              max={200}
                              value={heroMeta.avatar.photoZoom}
                              onChange={(e) =>
                                setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, photoZoom: Number(e.target.value) } }))
                              }
                            />
                          </div>
                          <div className="avatar-slider">
                            <label>Vertical Position: {heroMeta.avatar.photoOffsetY}%</label>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={heroMeta.avatar.photoOffsetY}
                              onChange={(e) =>
                                setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, photoOffsetY: Number(e.target.value) } }))
                              }
                            />
                          </div>
                          <button
                            type="button"
                            className="btn-remove-card"
                            onClick={() =>
                              setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, photoUrl: "", photoZoom: 100, photoOffsetY: 50 } }))
                            }
                          >
                            Remove Photo
                          </button>
                        </div>
                      </div>
                    )}
                    <label className="avatar-upload-btn" aria-disabled={avatarUploading || saving}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarPhotoSelect}
                        disabled={avatarUploading || saving}
                        style={{ display: "none" }}
                      />
                      {avatarUploading ? (
                        <>
                          <span className="upload-spinner" />
                          Uploading…
                        </>
                      ) : (
                        <>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M8 2v8M4 6l4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                          {heroMeta.avatar.photoUrl ? "Change Photo" : "Choose Photo"}
                        </>
                      )}
                    </label>
                    <span className="field-hint">JPG, PNG, GIF, WebP, or SVG (max 10 MB). Replaces the initials circle on the About page.</span>
                  </div>
                  <div className="cs-form-field">
                    <label htmlFor="avatar-github">GitHub URL</label>
                    <input
                      id="avatar-github"
                      type="text"
                      value={heroMeta.avatar.github}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, github: e.target.value } }))
                      }
                      placeholder="https://github.com/username"
                    />
                  </div>
                  <div className="cs-form-field">
                    <label htmlFor="avatar-linkedin">LinkedIn URL</label>
                    <input
                      id="avatar-linkedin"
                      type="text"
                      value={heroMeta.avatar.linkedin}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, linkedin: e.target.value } }))
                      }
                      placeholder="https://linkedin.com/in/username"
                    />
                  </div>
                  <div className="cs-form-field full-width">
                    <label htmlFor="avatar-email">Email</label>
                    <input
                      id="avatar-email"
                      type="email"
                      value={heroMeta.avatar.email}
                      onChange={(e) =>
                        setHeroMeta((p) => ({ ...p, avatar: { ...p.avatar, email: e.target.value } }))
                      }
                      placeholder="you@example.com"
                    />
                    <span className="field-hint">Leave blank to hide the icon on the About page.</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Hero Description — Clients Fields */}
          {isHeroDesc && (
            <div className="cs-form-section">
              <h2>Trusted By Section</h2>
              <div className="cs-form-grid">
                <div className="cs-form-field">
                  <label htmlFor="clients-label">Label</label>
                  <input
                    id="clients-label"
                    type="text"
                    value={heroDescLabel}
                    onChange={(e) => setHeroDescLabel(e.target.value)}
                    placeholder="Trusted by teams at"
                  />
                </div>
                <div className="cs-form-field full-width">
                  <label htmlFor="clients-list">Client Names</label>
                  <input
                    id="clients-list"
                    type="text"
                    value={heroDescClientsRaw}
                    onChange={(e) => setHeroDescClientsRaw(e.target.value)}
                    placeholder="TechCorp, StartupXYZ, HealthSys Inc."
                  />
                  <span className="field-hint">Comma-separated list of client/company names.</span>
                </div>
              </div>
            </div>
          )}

          {/* Philosophy — Structured Fields */}
          {isPhilosophy && (
            <>
              <div className="cs-form-section">
                <h2>Section Display</h2>
                <div className="cs-form-grid">
                  <div className="cs-form-field">
                    <label htmlFor="phil-overline">Overline</label>
                    <input
                      id="phil-overline"
                      type="text"
                      value={philosMeta.overline}
                      onChange={(e) => setPhilosMeta((p) => ({ ...p, overline: e.target.value }))}
                      placeholder="Engineering Philosophy"
                    />
                  </div>
                  <div className="cs-form-field">
                    <label htmlFor="phil-heading">Heading</label>
                    <input
                      id="phil-heading"
                      type="text"
                      value={philosMeta.heading}
                      onChange={(e) => setPhilosMeta((p) => ({ ...p, heading: e.target.value }))}
                      placeholder="How I Approach Engineering"
                    />
                  </div>
                </div>
              </div>

              <div className="cs-form-section">
                <h2>Philosophy Cards</h2>
                <div className="sc-cards-grid">
                  {philosMeta.cards.map((card, i) => (
                    <div key={i} className="sc-card-editor">
                      <div className="sc-card-num">{String(i + 1).padStart(2, "0")}</div>
                      <div className="cs-form-field">
                        <label>Title</label>
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) =>
                            setPhilosMeta((p) => ({
                              ...p,
                              cards: p.cards.map((c, ci) =>
                                ci === i ? { ...c, title: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Card title"
                        />
                      </div>
                      <div className="cs-form-field">
                        <label>Description</label>
                        <textarea
                          rows={3}
                          value={card.description}
                          onChange={(e) =>
                            setPhilosMeta((p) => ({
                              ...p,
                              cards: p.cards.map((c, ci) =>
                                ci === i ? { ...c, description: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Card description…"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Services — Structured Fields */}
          {isServices && (
            <>
              <div className="cs-form-section">
                <h2>Section Display</h2>
                <div className="cs-form-grid">
                  <div className="cs-form-field">
                    <label htmlFor="svc-overline">Overline</label>
                    <input
                      id="svc-overline"
                      type="text"
                      value={servicesMeta.overline}
                      onChange={(e) => setServicesMeta((p) => ({ ...p, overline: e.target.value }))}
                      placeholder="What I Do"
                    />
                  </div>
                  <div className="cs-form-field">
                    <label htmlFor="svc-heading">Heading</label>
                    <input
                      id="svc-heading"
                      type="text"
                      value={servicesMeta.heading}
                      onChange={(e) => setServicesMeta((p) => ({ ...p, heading: e.target.value }))}
                      placeholder="Engagement Models"
                    />
                  </div>
                </div>
              </div>

              <div className="cs-form-section">
                <h2>Service Cards</h2>
                <div className="sc-cards-grid">
                  {servicesMeta.cards.map((card, i) => (
                    <div key={i} className="sc-card-editor">
                      <div className="cs-form-grid">
                        <div className="cs-form-field" style={{ flex: 2 }}>
                          <label>Title</label>
                          <input
                            type="text"
                            value={card.title}
                            onChange={(e) =>
                              setServicesMeta((p) => ({
                                ...p,
                                cards: p.cards.map((c, ci) =>
                                  ci === i ? { ...c, title: e.target.value } : c
                                ),
                              }))
                            }
                            placeholder="Service title"
                          />
                        </div>
                        <div className="cs-form-field">
                          <label>Icon</label>
                          <select
                            value={card.icon}
                            onChange={(e) =>
                              setServicesMeta((p) => ({
                                ...p,
                                cards: p.cards.map((c, ci) =>
                                  ci === i ? { ...c, icon: e.target.value } : c
                                ),
                              }))
                            }
                          >
                            <option value="briefcase">Briefcase</option>
                            <option value="edit">Edit / Pen</option>
                            <option value="clock">Clock</option>
                          </select>
                        </div>
                      </div>
                      <div className="cs-form-field">
                        <label>Description</label>
                        <textarea
                          rows={3}
                          value={card.description}
                          onChange={(e) =>
                            setServicesMeta((p) => ({
                              ...p,
                              cards: p.cards.map((c, ci) =>
                                ci === i ? { ...c, description: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Service description…"
                        />
                      </div>
                      <div className="cs-form-field">
                        <label>Tags</label>
                        <input
                          type="text"
                          value={card.tagsRaw ?? card.tags.join(", ")}
                          onChange={(e) =>
                            setServicesMeta((p) => ({
                              ...p,
                              cards: p.cards.map((c, ci) =>
                                ci === i ? { ...c, tagsRaw: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Tag 1, Tag 2, Tag 3"
                        />
                        <span className="field-hint">Comma-separated list of tags.</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Tech Stack — Structured Fields */}
          {isTechStack && (
            <>
              <div className="cs-form-section">
                <h2>Section Display</h2>
                <div className="cs-form-grid">
                  <div className="cs-form-field">
                    <label htmlFor="tech-overline">Overline</label>
                    <input
                      id="tech-overline"
                      type="text"
                      value={techStackMeta.overline}
                      onChange={(e) => setTechStackMeta((p) => ({ ...p, overline: e.target.value }))}
                      placeholder="Technical Stack"
                    />
                  </div>
                  <div className="cs-form-field">
                    <label htmlFor="tech-heading">Heading</label>
                    <input
                      id="tech-heading"
                      type="text"
                      value={techStackMeta.heading}
                      onChange={(e) => setTechStackMeta((p) => ({ ...p, heading: e.target.value }))}
                      placeholder="What I Work With"
                    />
                  </div>
                </div>
              </div>

              <div className="cs-form-section">
                <h2>
                  Technology Categories
                  <button
                    type="button"
                    className="btn-add-card"
                    onClick={() =>
                      setTechStackMeta((p) => ({
                        ...p,
                        categories: [...p.categories, { name: "", techs: [], techsRaw: "" }],
                      }))
                    }
                  >
                    + Add Category
                  </button>
                </h2>
                <div className="sc-cards-grid">
                  {techStackMeta.categories.map((cat, i) => (
                    <div key={i} className="sc-card-editor">
                      <div className="sc-card-num">{String(i + 1).padStart(2, "0")}</div>
                      <div className="cs-form-field">
                        <label>Category Name</label>
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) =>
                            setTechStackMeta((p) => ({
                              ...p,
                              categories: p.categories.map((c, ci) =>
                                ci === i ? { ...c, name: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Backend & APIs"
                        />
                      </div>
                      <div className="cs-form-field">
                        <label>Technologies</label>
                        <textarea
                          rows={3}
                          value={cat.techsRaw ?? cat.techs.join(", ")}
                          onChange={(e) =>
                            setTechStackMeta((p) => ({
                              ...p,
                              categories: p.categories.map((c, ci) =>
                                ci === i ? { ...c, techsRaw: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder="Python, FastAPI, Java, Spring Boot"
                        />
                        <span className="field-hint">
                          Comma-separated. Names must match case study technologies for auto-proficiency bars.
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-remove-card"
                        onClick={() =>
                          setTechStackMeta((p) => ({
                            ...p,
                            categories: p.categories.filter((_, ci) => ci !== i),
                          }))
                        }
                      >
                        Remove Category
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Portfolio — Structured Fields */}
          {isPortfolio && (
            <>
              <div className="cs-form-section">
                <h2>Hero Section</h2>
                <div className="cs-form-grid">
                  <div className="cs-form-field">
                    <label htmlFor="pf-overline">Overline</label>
                    <input
                      id="pf-overline"
                      type="text"
                      value={portfolioMeta.overline}
                      onChange={(e) => setPortfolioMeta((p) => ({ ...p, overline: e.target.value }))}
                      placeholder="Projects & Portfolio"
                    />
                  </div>
                  <div className="cs-form-field full-width">
                    <label htmlFor="pf-heading">Heading</label>
                    <input
                      id="pf-heading"
                      type="text"
                      value={portfolioMeta.heading}
                      onChange={(e) => setPortfolioMeta((p) => ({ ...p, heading: e.target.value }))}
                      placeholder='Systems I Have <span class="highlight">Designed & Built</span>'
                    />
                    <span className="field-hint">
                      Use &lt;span class="highlight"&gt;…&lt;/span&gt; for accent-colored text.
                    </span>
                  </div>
                </div>
              </div>

              <div className="cs-form-section">
                <h2>Call to Action</h2>
                <div className="cs-form-grid">
                  <div className="cs-form-field">
                    <label htmlFor="pf-cta-heading">Heading</label>
                    <input
                      id="pf-cta-heading"
                      type="text"
                      value={portfolioMeta.cta_heading}
                      onChange={(e) => setPortfolioMeta((p) => ({ ...p, cta_heading: e.target.value }))}
                      placeholder="Have a project in mind?"
                    />
                  </div>
                  <div className="cs-form-field full-width">
                    <label htmlFor="pf-cta-desc">Description</label>
                    <textarea
                      id="pf-cta-desc"
                      rows={3}
                      value={portfolioMeta.cta_description}
                      onChange={(e) => setPortfolioMeta((p) => ({ ...p, cta_description: e.target.value }))}
                      placeholder="Whether it is a cloud migration, an MVP build, or an AI integration..."
                    />
                  </div>
                  <div className="cs-form-field">
                    <label htmlFor="pf-cta-button">Button Text</label>
                    <input
                      id="pf-cta-button"
                      type="text"
                      value={portfolioMeta.cta_button}
                      onChange={(e) => setPortfolioMeta((p) => ({ ...p, cta_button: e.target.value }))}
                      placeholder="Submit a Requirement"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Actions */}
          <div className="cs-form-actions">
            <Link to="/admin/site" className="btn-cancel">Cancel</Link>
            <button type="submit" className="btn-save" disabled={saving}>
              {saving ? "Saving…" : isEditMode ? "Update Content" : "Create Content"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
