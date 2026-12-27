import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { fetchCaseStudies, fetchSiteContent } from '../api/client';
import type { CaseStudy } from '../types';
import Skeleton from '../components/Skeleton';
import useCountUp from '../hooks/useCountUp';
import './PortfolioPage.css';

const PORTFOLIO_DEFAULTS = {
  overline: "Projects & Portfolio",
  heading: 'Systems I Have <span class="highlight">Designed & Built</span>',
  subtitle: "From healthcare platforms processing thousands of patient records to AI assistants handling millions of conversations -- here is the work that defines my engineering practice.",
  cta_heading: "Have a project in mind?",
  cta_description: "Whether it is a cloud migration, an MVP build, or an AI integration -- let us talk about how I can help your team ship.",
  cta_button: "Submit a Requirement",
};

/** Order in which categories appear in the skills section */
const CATEGORY_ORDER = ["Language", "Framework", "Infrastructure", "Data & Messaging", "AI & ML", "Tools"];

export default function PortfolioPage() {
  const [selectedIndustry, setSelectedIndustry] = useState('All Projects');
  const [selectedTech, setSelectedTech] = useState<string[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleElements, setVisibleElements] = useState<Set<number>>(new Set());

  const [heroOverline, setHeroOverline] = useState(PORTFOLIO_DEFAULTS.overline);
  const [heroHeading, setHeroHeading] = useState(PORTFOLIO_DEFAULTS.heading);
  const [heroSubtitle, setHeroSubtitle] = useState(PORTFOLIO_DEFAULTS.subtitle);
  const [ctaHeading, setCtaHeading] = useState(PORTFOLIO_DEFAULTS.cta_heading);
  const [ctaDesc, setCtaDesc] = useState(PORTFOLIO_DEFAULTS.cta_description);
  const [ctaButton, setCtaButton] = useState(PORTFOLIO_DEFAULTS.cta_button);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [caseStudiesData, siteContentData] = await Promise.allSettled([
          fetchCaseStudies(),
          fetchSiteContent(),
        ]);

        if (caseStudiesData.status === "fulfilled") {
          setCaseStudies(caseStudiesData.value);
        } else {
          setCaseStudies([
            {
              id: 'ruth-ai', slug: 'ruth-ai', title: 'Ruth AI', role: 'AI/ML Engineer & Architect',
              description: 'An AI-powered conversational assistant built to automate customer support, handle complex queries with context awareness, and reduce response times through intelligent routing.',
              industry: 'AI / ML',
              technologies: [{ name: 'Python', category: 'Language' }, { name: 'LangChain', category: 'AI & ML' }, { name: 'OpenAI', category: 'AI & ML' }, { name: 'FastAPI', category: 'Framework' }, { name: 'React', category: 'Framework' }],
              featured: true, metrics: [{ value: '60%', label: 'Faster Response Time' }, { value: '85%', label: 'Query Resolution Rate' }, { value: '24/7', label: 'Availability' }],
              visual: { color: 'ai', icon: 'microphone' }, display_order: 0, is_active: true,
            },
            {
              id: 'hit-platform', slug: 'hit-platform', title: 'HIT Platform', role: 'Lead Backend Engineer',
              description: 'A healthcare information technology platform designed to streamline clinical workflows, improve patient data management, and enable seamless interoperability across hospital systems.',
              industry: 'Healthcare',
              technologies: [{ name: 'Python', category: 'Language' }, { name: 'FastAPI', category: 'Framework' }, { name: 'React', category: 'Framework' }, { name: 'PostgreSQL', category: 'Data & Messaging' }, { name: 'Docker', category: 'Infrastructure' }],
              featured: false, visual: { color: 'healthcare', icon: 'activity' }, display_order: 1, is_active: true,
            },
            {
              id: 'vas-platform', slug: 'vas-platform', title: 'VAS Platform', role: 'Full Stack Developer',
              description: 'A value-added services platform enabling telecom operators to deliver digital content, subscription management, and billing integration at scale for millions of subscribers.',
              industry: 'Telecom',
              technologies: [{ name: 'Java', category: 'Language' }, { name: 'Spring Boot', category: 'Framework' }, { name: 'Kafka', category: 'Data & Messaging' }, { name: 'Redis', category: 'Data & Messaging' }, { name: 'AWS', category: 'Infrastructure' }],
              featured: false, visual: { color: 'telecom', icon: 'bar-chart' }, display_order: 2, is_active: true,
            },
            {
              id: 'cloud-migration', slug: 'cloud-migration', title: 'Cloud Migration Strategy', role: 'Solutions Architect',
              description: 'Architecture review, migration planning, and hands-on support for containerizing on-premise services and migrating infrastructure to AWS for a mid-size enterprise.',
              industry: 'Cloud / DevOps',
              technologies: [{ name: 'AWS', category: 'Infrastructure' }, { name: 'Docker', category: 'Infrastructure' }, { name: 'Kubernetes', category: 'Infrastructure' }, { name: 'Terraform', category: 'Infrastructure' }],
              featured: false, visual: { color: 'fintech', icon: 'cloud' }, display_order: 3, is_active: true,
            },
          ]);
        }

        if (siteContentData.status === "fulfilled") {
          const items = siteContentData.value;
          const portfolio = items.find((i) => i.key === "portfolio_hero");
          if (portfolio) {
            setHeroSubtitle(portfolio.content || PORTFOLIO_DEFAULTS.subtitle);
            const m = portfolio.metadata as Record<string, unknown> | undefined;
            if (m) {
              setHeroOverline((m.overline as string) || PORTFOLIO_DEFAULTS.overline);
              setHeroHeading((m.heading as string) || PORTFOLIO_DEFAULTS.heading);
              setCtaHeading((m.cta_heading as string) || PORTFOLIO_DEFAULTS.cta_heading);
              setCtaDesc((m.cta_description as string) || PORTFOLIO_DEFAULTS.cta_description);
              setCtaButton((m.cta_button as string) || PORTFOLIO_DEFAULTS.cta_button);
            }
          }
        }
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = Number(entry.target.getAttribute('data-index'));
            setVisibleElements((prev) => new Set(prev).add(index));
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [caseStudies]);

  // Dynamically build filter options from actual data
  const industries = ['All Projects', ...Array.from(new Set(caseStudies.map(p => p.industry)))];
  const allTechNames = Array.from(new Set(caseStudies.flatMap(p => p.technologies.map(t => t.name))));
  const techFilters = allTechNames.slice(0, 4); // Show top 4 technologies

  const industryCount = useCountUp({ end: industries.length - 1, duration: 1000 });
  const projectCount = useCountUp({ end: caseStudies.length, duration: 1200 });
  const techCount = useCountUp({ end: allTechNames.length, duration: 1400 });

  const filteredProjects = caseStudies.filter((p) => {
    const industryMatch = selectedIndustry === 'All Projects' || p.industry === selectedIndustry;
    const techMatch = selectedTech.length === 0 || selectedTech.some((tech) => p.technologies.some(t => t.name === tech));
    return industryMatch && techMatch;
  });

  // Auto-generate skill groups from case study technologies
  const autoSkillGroups = useMemo(() => {
    const categoryMap = new Map<string, Set<string>>();
    for (const cs of caseStudies) {
      for (const tech of cs.technologies) {
        if (!categoryMap.has(tech.category)) categoryMap.set(tech.category, new Set());
        categoryMap.get(tech.category)!.add(tech.name);
      }
    }
    // Sort categories by predefined order, unknown categories at the end
    return Array.from(categoryMap.entries())
      .sort(([a], [b]) => {
        const ia = CATEGORY_ORDER.indexOf(a);
        const ib = CATEGORY_ORDER.indexOf(b);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      })
      .map(([name, techs]) => ({ name, techs: Array.from(techs) }));
  }, [caseStudies]);

  const featuredProject = caseStudies.find((p) => p.featured);
  const regularProjects = filteredProjects.filter((p) => !p.featured);

  const toggleTech = (tech: string) => {
    setSelectedTech((prev) =>
      prev.includes(tech) ? prev.filter((t) => t !== tech) : [...prev, tech]
    );
  };

  const getIconEmoji = (icon: string) => {
    switch (icon) {
      case 'activity':
        return '📈';
      case 'bar-chart':
        return '📊';
      case 'cloud':
        return '☁️';
      case 'microphone':
        return '🎤';
      default:
        return '📁';
    }
  };

  return (
    <Layout>
      <div className="section-group">
        {/* Hero Section */}
        <section className="portfolio-hero">
          <div className="portfolio-hero-overline animate-in">{heroOverline}</div>
          <h1 className="animate-in delay-1" dangerouslySetInnerHTML={{ __html: heroHeading }} />
          <p className="portfolio-hero-subtitle animate-in delay-2">
            {heroSubtitle}
          </p>

          <div className="portfolio-hero-stats animate-in delay-3">
            <div className="stat">
              <div className="stat-number" ref={industryCount.ref}>{industryCount.count}+</div>
              <div className="stat-label">Industries</div>
            </div>
            <div className="stat">
              <div className="stat-number" ref={projectCount.ref}>{projectCount.count}+</div>
              <div className="stat-label">Projects Delivered</div>
            </div>
            <div className="stat">
              <div className="stat-number" ref={techCount.ref}>{techCount.count}+</div>
              <div className="stat-label">Technologies</div>
            </div>
          </div>
        </section>

        {/* Filter Bar */}
        <div className="filter-section animate-in delay-4">
          <div className="filter-bar">
            <span className="filter-label">Filter by</span>
            {industries.map((industry) => (
              <button
                key={industry}
                className={`filter-pill ${selectedIndustry === industry ? 'active' : ''}`}
                onClick={() => setSelectedIndustry(industry)}
              >
                {industry}
              </button>
            ))}
            {techFilters.length > 0 && (
              <>
                <div className="filter-divider"></div>
                <span className="filter-label">Tech</span>
                {techFilters.map((tech) => (
                  <button
                    key={tech}
                    className={`filter-pill ${selectedTech.includes(tech) ? 'active' : ''}`}
                    onClick={() => toggleTech(tech)}
                  >
                    {tech}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Featured Project */}
      {loading && caseStudies.length === 0 ? (
        <section className="featured-section">
          <div className="section-reveal">
            <div className="section-label">Featured Project</div>
            <div className="featured-card" style={{ pointerEvents: 'none' }}>
              <div className="featured-visual" style={{ background: 'var(--color-gray-100)' }}>
                <Skeleton width={80} height={80} borderRadius={20} />
                <Skeleton width={120} height={14} style={{ marginTop: 24 }} />
              </div>
              <div className="featured-content">
                <Skeleton width={80} height={24} borderRadius="var(--radius-pill)" />
                <Skeleton width="70%" height={28} style={{ marginTop: 20 }} />
                <Skeleton width="40%" height={14} style={{ marginTop: 8 }} />
                <Skeleton width="100%" height={14} style={{ marginTop: 20 }} />
                <Skeleton width="100%" height={14} style={{ marginTop: 8 }} />
                <Skeleton width="75%" height={14} style={{ marginTop: 8 }} />
                <div style={{ display: 'flex', gap: 8, marginTop: 24 }}>
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} width={70} height={26} borderRadius="var(--radius-sm)" />
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 32, marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--color-border)' }}>
                  {[0, 1, 2].map((i) => (
                    <div key={i}>
                      <Skeleton width={60} height={24} />
                      <Skeleton width={100} height={12} style={{ marginTop: 4 }} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : featuredProject ? (
        <section className="featured-section reveal" data-index={0}>
          <div className={`section-reveal ${visibleElements.has(0) ? 'visible' : ''}`}>
            <div className="section-label">Featured Project</div>
            <Link to={`/portfolio/${featuredProject.slug}`} className="featured-card">
              <div className={`featured-visual visual-${featuredProject.visual.color}`}>
                <div className="featured-icon">{getIconEmoji(featuredProject.visual.icon)}</div>
                <div className="featured-visual-label">{featuredProject.slug} / v2.4</div>
              </div>
              <div className="featured-content">
                <div className="featured-badge">
                  ⭐ Featured
                </div>
                <h3 className="featured-title">{featuredProject.title}</h3>
                <div className="featured-role">{featuredProject.role}</div>
                <p className="featured-desc">{featuredProject.description}</p>
                <div className="featured-tech">
                  {featuredProject.technologies.map((tech) => (
                    <span key={tech.name} className="tech-badge">{tech.name}</span>
                  ))}
                </div>
                {featuredProject.metrics && (
                  <div className="featured-metrics">
                    {featuredProject.metrics.map((metric, i) => (
                      <div key={i}>
                        <div className="metric-value">{metric.value}</div>
                        <div className="metric-label">{metric.label}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          </div>
        </section>
      ) : null}

      {/* All Projects Grid */}
      <section className="projects-section reveal" data-index={1}>
        <div className={`section-reveal ${visibleElements.has(1) ? 'visible' : ''}`}>
          <div className="projects-header">
            <h2>All Projects</h2>
            <span className="projects-count">{regularProjects.length} projects</span>
          </div>

          {loading && caseStudies.length === 0 ? (
            <div className="projects-grid">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="project-card" style={{ pointerEvents: 'none' }}>
                  <div className="project-card-visual" style={{ background: 'var(--color-gray-100)' }}>
                    <Skeleton width={48} height={48} variant="circle" style={{ position: 'relative', zIndex: 1, margin: 'auto' }} />
                  </div>
                  <div className="project-card-body">
                    <Skeleton width="55%" height={18} />
                    <Skeleton width="35%" height={13} style={{ marginTop: 4 }} />
                    <Skeleton width="100%" height={14} style={{ marginTop: 12 }} />
                    <Skeleton width="100%" height={14} style={{ marginTop: 6 }} />
                    <Skeleton width="70%" height={14} style={{ marginTop: 6 }} />
                    <div style={{ display: 'flex', gap: 4, marginTop: 16 }}>
                      {[0, 1, 2].map((j) => (
                        <Skeleton key={j} width={60} height={22} borderRadius="var(--radius-sm)" />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="projects-grid stagger-children">
              {regularProjects.map((project) => (
                <Link key={project.id} to={`/portfolio/${project.slug}`} className="project-card">
                  <div className="project-card-visual">
                    <div className={`visual-bg visual-${project.visual.color}`}>
                      {getIconEmoji(project.visual.icon)}
                    </div>
                    <div className="visual-pattern"></div>
                    <span className="project-card-industry">{project.industry}</span>
                  </div>
                  <div className="project-card-body">
                    <h3 className="project-card-title">{project.title}</h3>
                    <div className="project-card-role">{project.role}</div>
                    <p className="project-card-desc">{project.description}</p>
                    <div className="project-card-footer">
                      {project.technologies.map((tech) => (
                        <span key={tech.name} className="tech-badge">{tech.name}</span>
                      ))}
                    </div>
                  </div>
                  <div className="project-card-arrow">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="7" y1="17" x2="17" y2="7"/>
                      <polyline points="7 7 17 7 17 17"/>
                    </svg>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Skills Overview */}
      <section className="skills-section reveal" data-index={2}>
        <div className={`section-reveal ${visibleElements.has(2) ? 'visible' : ''}`}>
          <div className="skills-card">
            <div className="skills-header">
              <h2>Technical Expertise</h2>
              <p>Technologies and tools I work with across the full stack</p>
            </div>
            <div className="skills-grid stagger-children">
              {autoSkillGroups.map((group) => (
                <div key={group.name} className="skill-group">
                  <h3>{group.name}</h3>
                  <div className="skill-group-items">
                    {group.techs.map((tech) => (
                      <div key={tech} className="skill-item">
                        <span className="skill-dot"></span>
                        <span className="skill-name">{tech}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section reveal" data-index={3}>
        <div className={`section-reveal ${visibleElements.has(3) ? 'visible' : ''}`}>
          <div className="cta-card">
            <div className="cta-content">
              <h2>{ctaHeading}</h2>
              <p>{ctaDesc}</p>
              <a href="/submit" className="cta-button">
                {ctaButton}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"/>
                  <polyline points="12 5 19 12 12 19"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
