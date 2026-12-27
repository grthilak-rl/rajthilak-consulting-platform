import { Link } from 'react-router-dom';
import Logo from './Logo';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Logo variant="horizontal" />
        </div>
        <ul className="footer-links">
          <li><Link to="/">Home</Link></li>
          <li><Link to="/portfolio">Portfolio</Link></li>
          <li><Link to="/submit">Submit Requirement</Link></li>
        </ul>
        <div className="footer-copy">2026 Rajthilak Consulting. All rights reserved.</div>
      </div>
    </footer>
  );
}
