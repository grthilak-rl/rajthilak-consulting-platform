import { useState } from 'react';
import type { CaseStudy } from '../types';
import './CardMedia.css';

/** Project logo, else the first gallery image, else nothing.
    An image that fails to load is skipped the same way. */
export default function CardMedia({ project }: { project: CaseStudy }) {
  const [failed, setFailed] = useState<string[]>([]);
  const options = [
    { kind: 'logo', url: project.logo_url },
    { kind: 'cover', url: project.gallery?.[0]?.url },
  ];
  const media = options.find(({ url }) => url && !failed.includes(url));
  if (!media?.url) return null;
  const { kind, url } = media;

  // Decorative: the project title is right below.
  return (
    <div className={`card-media card-media-${kind}`}>
      <img key={url} src={url} alt="" onError={() => setFailed((prev) => [...prev, url])} />
    </div>
  );
}
