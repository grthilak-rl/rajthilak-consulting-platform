import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Testimonial } from '../types';
import './Testimonials.css';

const PAGE_SIZE = 6;
/** Longer text is cut off, with a button to read the rest. */
const LONG_TEXT = 220;

export function TestimonialAvatar({ name, photo }: { name: string; photo: string | null }) {
  if (photo) return <img className="tm-avatar" src={photo} alt="" loading="lazy" />;
  const parts = name.trim().split(/\s+/);
  const initials = [parts[0], parts.length > 1 ? parts[parts.length - 1] : ''].map((p) => p?.charAt(0) ?? '').join('');
  return <span className="tm-avatar" aria-hidden="true">{initials.toUpperCase()}</span>;
}

function TestimonialCard({ item, showProject }: { item: Testimonial; showProject: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const long = item.testimonial_text.length > LONG_TEXT;
  return (
    <figure className="tm-card">
      <blockquote className={long && !expanded ? 'tm-text tm-text-short' : 'tm-text'}>{item.testimonial_text}</blockquote>
      {long && (
        <button type="button" className="tm-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
      <figcaption className="tm-author">
        <TestimonialAvatar name={item.name} photo={item.photo} />
        <div className="tm-author-text">
          <div className="tm-name">{item.name}</div>
          <div className="tm-role">{item.role}, {item.company}</div>
        </div>
      </figcaption>
      {showProject && item.project && (item.project.live_url ? (
        <a
          href={item.project.live_url}
          target="_blank"
          rel="noopener noreferrer"
          className="tm-project"
          aria-label={`Project: ${item.project.title} (opens the live site in a new tab)`}
        >
          Project: <span>{item.project.title}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="7" y1="17" x2="17" y2="7" />
            <polyline points="7 7 17 7 17 17" />
          </svg>
        </a>
      ) : (
        <Link to={`/portfolio/${item.project.slug}`} className="tm-project">
          Project: <span>{item.project.title}</span>
        </Link>
      ))}
    </figure>
  );
}

/** Shows six testimonials at a time, with arrows to browse when there are more. */
export default function Testimonials({ items, showProject = true }: { items: Testimonial[]; showProject?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const pages: Testimonial[][] = [];
  for (let i = 0; i < items.length; i += PAGE_SIZE) pages.push(items.slice(i, i + PAGE_SIZE));
  const hasArrows = pages.length > 1;

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !hasArrows) return;
    const update = () => {
      setAtStart(track.scrollLeft < 2);
      setAtEnd(track.scrollLeft + track.clientWidth > track.scrollWidth - 2);
    };
    update();
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      track.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [hasArrows, items]);

  const scroll = (direction: 1 | -1) => {
    const track = trackRef.current;
    // Scroll snapping settles on the nearest card or page.
    track?.scrollBy({ left: direction * track.clientWidth });
  };

  return (
    <div className="tm">
      {hasArrows && (
        <div className="tm-arrows">
          <button type="button" onClick={() => scroll(-1)} disabled={atStart} aria-label="Previous testimonials">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button type="button" onClick={() => scroll(1)} disabled={atEnd} aria-label="Next testimonials">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      )}
      <div className="tm-track" ref={trackRef}>
        {pages.map((page, i) => (
          <div key={i} className="tm-page">
            {page.map((item) => <TestimonialCard key={item.id} item={item} showProject={showProject} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
