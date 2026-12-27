import { Children, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import useSectionScroll from '../hooks/useSectionScroll';

interface LayoutProps {
  children: ReactNode;
  transparentNav?: boolean;
}

export default function Layout({ children, transparentNav = false }: LayoutProps) {
  const location = useLocation();
  useSectionScroll();

  // The footer shares the last section's screen. toArray drops sections that
  // a page skipped conditionally, so this is the last one actually shown.
  const sections = Children.toArray(children);
  const lastSection = sections.pop();

  return (
    <>
      <Navbar transparent={transparentNav} />
      <main>
        <div className="page-transition" key={location.pathname}>
          {sections}
          <div className="section-group section-last" key="section-last">
            {lastSection}
            <Footer />
          </div>
        </div>
      </main>
    </>
  );
}
