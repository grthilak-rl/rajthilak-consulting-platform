import { Fragment, useId, useState } from 'react';
import type { TechnologyItem } from '../types';
import './TechTags.css';

/**
 * Technology tags. One with a description shows it as a tooltip on hover, and
 * below the tag when tapped or clicked. Render inside a wrapping flex container.
 */
export default function TechTags({ technologies }: { technologies: TechnologyItem[] }) {
  const [openName, setOpenName] = useState<string | null>(null);
  const baseId = useId();

  return (
    <>
      {technologies.map((tech, i) => {
        if (!tech.description) {
          return <span key={tech.name} className="tech-badge">{tech.name}</span>;
        }
        const open = openName === tech.name;
        const id = `${baseId}-${i}`;
        return (
          <Fragment key={tech.name}>
            <button
              type="button"
              className="tech-badge tech-badge-info"
              title={tech.description}
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              onClick={() => setOpenName(open ? null : tech.name)}
            >
              {tech.name}
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="16" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
            </button>
            {open && <p id={id} className="tech-description">{tech.description}</p>}
          </Fragment>
        );
      })}
    </>
  );
}
