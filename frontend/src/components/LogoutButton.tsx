import { useNavigate } from 'react-router-dom';
import { setToken } from '../api/client';
import './Navbar.css';

/** Styled like the navbar's Sign In button unless given another class. */
export default function LogoutButton({ className = 'nav-signin' }: { className?: string }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    setToken(null);
    navigate('/');
  };

  return (
    <button type="button" className={className} onClick={handleLogout}>
      Logout
    </button>
  );
}
