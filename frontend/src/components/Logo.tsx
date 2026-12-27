import horizontalLogo from '../assets/logo-horizontal-inline.svg?raw';
import stackedLogo from '../assets/logo-stacked-inline.svg?raw';
import logoMark from '../assets/logo-mark-inline.svg?raw';
import './Logo.css';

interface LogoProps {
  variant: 'horizontal' | 'stacked' | 'mark';
  className?: string;
}

const LOGOS = { horizontal: horizontalLogo, stacked: stackedLogo, mark: logoMark };

// Inlined rather than an <img> so the logo can follow the page theme.
export default function Logo({ variant, className = '' }: LogoProps) {
  return (
    <span
      className={`logo logo-${variant} ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: LOGOS[variant] }}
    />
  );
}
