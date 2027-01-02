import { useState } from 'react';
import type { CaseStudy } from '../types';
import './CardMedia.css';

/** True for dark artwork on a mostly transparent background. */
function isDarkArt(img: HTMLImageElement): boolean {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  let coverage = 0;
  let brightness = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r = 0, g = 0, b = 0, a = 0] = data.subarray(i, i + 4);
    coverage += a / 255;
    brightness += ((a / 255) * (0.299 * r + 0.587 * g + 0.114 * b)) / 255;
  }
  return coverage > 0 && coverage / size ** 2 < 0.6 && brightness / coverage < 0.5;
}

/** Project logo, else the first gallery image, else nothing.
    An image that fails to load is skipped the same way. */
export default function CardMedia({ project }: { project: CaseStudy }) {
  const [failed, setFailed] = useState<string[]>([]);
  const [darkArtUrl, setDarkArtUrl] = useState<string | null>(null);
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
      <img
        key={url}
        src={url}
        alt=""
        className={darkArtUrl === url ? 'logo-dark-art' : undefined}
        onLoad={(e) => { if (kind === 'logo' && isDarkArt(e.currentTarget)) setDarkArtUrl(url); }}
        onError={() => setFailed((prev) => [...prev, url])}
      />
    </div>
  );
}
