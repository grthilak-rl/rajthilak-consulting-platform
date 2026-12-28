import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { fetchCaseStudy, fetchCaseStudies, fetchTestimonials } from '../api/client';
import type { CaseStudy, Testimonial } from '../types';
import Skeleton from '../components/Skeleton';
import TechTags from '../components/TechTags';
import Testimonials from '../components/Testimonials';
import './CaseStudyDetail.css';

/** Wrap plain-text architecture content in <pre> if it isn't already HTML-wrapped */
const wrapArchitecture = (html: string): string => {
  const trimmed = html.trim();
  // Has its own <pre> anywhere, or starts with block-level HTML — return as-is
  if (/<pre\b/i.test(trimmed) || /^<(div|p|ul|ol|table)\b/i.test(trimmed)) return html;
  // Contains box-drawing characters or looks like fixed-width diagram — wrap in <pre>
  if (/[┌┐└┘├┤┬┴┼─│═║╔╗╚╝╠╣╦╩╬▶▸►▷→←↑↓]/.test(trimmed)) {
    return `<pre>${trimmed}</pre>`;
  }
  return html;
};

const getIconEmoji = (icon: string) => {
  switch (icon) {
    case 'activity': return '📈';
    case 'bar-chart': return '📊';
    case 'cloud': return '☁️';
    case 'microphone': return '🎤';
    default: return '📁';
  }
};

export default function CaseStudyDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [caseStudy, setCaseStudy] = useState<CaseStudy | null>(null);
  const [relatedStudies, setRelatedStudies] = useState<CaseStudy[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!slug) return;
      setLoading(true);
      setError(false);
      try {
        const [study, allStudies] = await Promise.all([
          fetchCaseStudy(slug),
          fetchCaseStudies().catch(() => []),
        ]);
        setCaseStudy(study);
        setRelatedStudies(allStudies.filter(s => s.slug !== slug).slice(0, 2));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [slug]);

  const projectId = caseStudy?.id;
  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setTestimonials([]);
    fetchTestimonials(projectId)
      .then((items) => { if (!cancelled) setTestimonials(items); })
      .catch(() => {}); // The page works without them.
    return () => { cancelled = true; };
  }, [projectId]);

  if (loading) {
    return (
      <Layout sectionScroll={false}>
        {/* Breadcrumb skeleton */}
        <div className="detail-breadcrumb">
          <Skeleton width={60} height={13} style={{ display: 'inline-block' }} />
          <span className="breadcrumb-sep">/</span>
          <Skeleton width={120} height={13} style={{ display: 'inline-block' }} />
        </div>

        {/* Hero skeleton */}
        <section className="detail-hero">
          <div className="detail-hero-inner detail-hero-text-only">
            <div className="detail-hero-text">
              <Skeleton width={100} height={26} borderRadius="var(--radius-pill)" />
              <Skeleton width="80%" height={40} style={{ marginTop: 20 }} />
              <Skeleton width="35%" height={17} style={{ marginTop: 12 }} />
              <Skeleton width="100%" height={14} style={{ marginTop: 20 }} />
              <Skeleton width="100%" height={14} style={{ marginTop: 8 }} />
              <Skeleton width="70%" height={14} style={{ marginTop: 8 }} />
              <div style={{ display: 'flex', gap: 8, marginTop: 32 }}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} width={80} height={30} borderRadius="var(--radius-sm)" />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Metrics skeleton */}
        <section className="detail-metrics">
          <div className="detail-metrics-inner">
            <Skeleton width={140} height={24} style={{ margin: '0 auto 40px' }} />
            <div className="detail-metrics-grid">
              {[0, 1, 2].map((i) => (
                <div key={i} className="detail-metric-card" style={{ pointerEvents: 'none' }}>
                  <Skeleton width={80} height={40} style={{ margin: '0 auto' }} />
                  <Skeleton width={120} height={14} style={{ margin: '8px auto 0' }} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Related projects skeleton */}
        <section className="detail-related">
          <div className="detail-related-inner">
            <Skeleton width={160} height={24} style={{ marginBottom: 32 }} />
            <div className="detail-related-grid">
              {[0, 1].map((i) => (
                <div key={i} className="related-card" style={{ pointerEvents: 'none' }}>
                  <div className="related-card-visual" style={{ background: 'var(--color-gray-100)' }}>
                    <Skeleton width={40} height={40} variant="circle" style={{ margin: 'auto' }} />
                  </div>
                  <div className="related-card-body">
                    <Skeleton width={80} height={11} />
                    <Skeleton width="60%" height={18} style={{ marginTop: 8 }} />
                    <Skeleton width="45%" height={13} style={{ marginTop: 4 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Layout>
    );
  }

  if (error || !caseStudy) {
    return (
      <Layout sectionScroll={false}>
        <div className="detail-error">
          <h2>Project not found</h2>
          <p>The project you're looking for doesn't exist or has been removed.</p>
          <Link to="/portfolio" className="back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"/>
              <polyline points="12 19 5 12 12 5"/>
            </svg>
            Back to Portfolio
          </Link>
        </div>
      </Layout>
    );
  }

  const heroImage = caseStudy.gallery?.[0];

  return (
    <Layout sectionScroll={false}>
      {/* Breadcrumb */}
      <div className="detail-breadcrumb">
        <Link to="/portfolio">Portfolio</Link>
        <span className="breadcrumb-sep">/</span>
        <span>{caseStudy.title}</span>
      </div>

      {/* Hero */}
      <section className="detail-hero">
        <div className={`detail-hero-inner ${heroImage ? '' : 'detail-hero-text-only'}`}>
          <div className="detail-hero-text">
            <div className="detail-industry-badge">{caseStudy.industry}</div>
            <h1>{caseStudy.title}</h1>
            <div className="detail-role">{caseStudy.role}</div>
            {caseStudy.live_url && (
              <a href={caseStudy.live_url} target="_blank" rel="noopener noreferrer" className="detail-live-link">
                View Live Project
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="7" y1="17" x2="17" y2="7"/>
                  <polyline points="7 7 17 7 17 17"/>
                </svg>
              </a>
            )}
            <p className="detail-description">{caseStudy.description}</p>

            <div className="detail-tech-list">
              <TechTags technologies={caseStudy.technologies} />
            </div>
          </div>

          {heroImage && (
            <div className="detail-hero-visual">
              <img src={heroImage.url} alt={heroImage.caption || `${caseStudy.title} preview`} />
            </div>
          )}
        </div>
      </section>

      {/* Gallery */}
      {caseStudy.gallery && caseStudy.gallery.length > 0 && (
        <section className="detail-content-section detail-gallery-section">
          <div className="detail-content-inner detail-content-wide">
            <div className="detail-section-label">Gallery</div>
            <h2>Screenshots &amp; Diagrams</h2>
            <div className="detail-gallery-grid">
              {caseStudy.gallery.map((item, i) => (
                <figure key={i} className={`gallery-figure gallery-${item.type}`}>
                  <img src={item.url} alt={item.caption} loading="lazy" />
                  {item.caption && <figcaption>{item.caption}</figcaption>}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Problem */}
      {caseStudy.problem && (
        <section className="detail-content-section">
          <div className="detail-content-inner">
            <div className="detail-section-label">The Problem</div>
            <h2>What Was Broken</h2>
            <div className="detail-prose" dangerouslySetInnerHTML={{ __html: caseStudy.problem }} />
          </div>
        </section>
      )}

      {/* Solution */}
      {caseStudy.solution && (
        <section className="detail-content-section">
          <div className="detail-content-inner">
            <div className="detail-section-label">The Solution</div>
            <h2>What Was Built</h2>
            <div className="detail-prose" dangerouslySetInnerHTML={{ __html: caseStudy.solution }} />
          </div>
        </section>
      )}

      {/* Key Features */}
      {caseStudy.key_features && caseStudy.key_features.length > 0 && (
        <section className="detail-content-section">
          <div className="detail-content-inner">
            <div className="detail-section-label">Key Features</div>
            <h2>What Was Delivered</h2>
            <ul className="detail-features-list">
              {caseStudy.key_features.map((feature, i) => (
                <li key={i}>{feature}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* My Role */}
      {caseStudy.role_description && (
        <section className="detail-content-section">
          <div className="detail-content-inner">
            <div className="detail-section-label">My Role</div>
            <h2>Ownership &amp; Responsibilities</h2>
            <div className="detail-prose" dangerouslySetInnerHTML={{ __html: caseStudy.role_description }} />
          </div>
        </section>
      )}

      {/* Architecture */}
      {caseStudy.architecture && (
        <section className="detail-content-section">
          <div className="detail-content-inner">
            <div className="detail-section-label">Architecture</div>
            <h2>System Design</h2>
            <div className="detail-prose" dangerouslySetInnerHTML={{ __html: wrapArchitecture(caseStudy.architecture) }} />
          </div>
        </section>
      )}

      {/* Challenges & Trade-offs */}
      {caseStudy.challenges && (
        <section className="detail-content-section">
          <div className="detail-content-inner">
            <div className="detail-section-label">Challenges &amp; Trade-offs</div>
            <h2>Problems I Solved</h2>
            <div className="detail-prose" dangerouslySetInnerHTML={{ __html: caseStudy.challenges }} />
          </div>
        </section>
      )}

      {/* Metrics */}
      {caseStudy.metrics && caseStudy.metrics.length > 0 && (
        <section className="detail-metrics">
          <div className="detail-metrics-inner">
            <h2>Key Results</h2>
            <div className="detail-metrics-grid stagger-children visible">
              {caseStudy.metrics.map((metric, i) => {
                const len = metric.value.length;
                const fontSize = len <= 5 ? '2.5rem' : len <= 10 ? '1.75rem' : len <= 20 ? '1.25rem' : '1rem';
                return (
                  <div key={i} className="detail-metric-card">
                    <div className="detail-metric-value" style={{ fontSize }}>{metric.value}</div>
                    <div className="detail-metric-label">{metric.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Impact */}
      {caseStudy.impact && (
        <section className="detail-content-section">
          <div className="detail-content-inner">
            <div className="detail-section-label">Impact</div>
            <h2>Why This Mattered</h2>
            <div className="detail-prose" dangerouslySetInnerHTML={{ __html: caseStudy.impact }} />
          </div>
        </section>
      )}

      {/* Testimonials for this project */}
      {testimonials.length > 0 && (
        <section className="detail-content-section">
          <div className="detail-content-inner detail-content-wide">
            <div className="detail-section-label">Testimonials</div>
            <h2>What the Client Says</h2>
            <Testimonials items={testimonials} showProject={false} />
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="detail-cta">
        <div className="detail-cta-inner">
          <h2>Interested in a similar project?</h2>
          <p>Let's discuss how I can help you build something great.</p>
          <Link to="/submit" className="cta-button">
            Submit a Requirement
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"/>
              <polyline points="12 5 19 12 12 19"/>
            </svg>
          </Link>
        </div>
      </section>

      {/* Related Projects */}
      {relatedStudies.length > 0 && (
        <section className="detail-related">
          <div className="detail-related-inner">
            <h2>Other Projects</h2>
            <div className="detail-related-grid stagger-children visible">
              {relatedStudies.map((study) => (
                <Link key={study.slug} to={`/portfolio/${study.slug}`} className="related-card">
                  <div className={`related-card-visual visual-${study.visual.color}`}>
                    <span className="related-icon">{getIconEmoji(study.visual.icon)}</span>
                  </div>
                  <div className="related-card-body">
                    <span className="related-industry">{study.industry}</span>
                    <h3>{study.title}</h3>
                    <div className="related-role">{study.role}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}
