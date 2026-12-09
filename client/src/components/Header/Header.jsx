import { Link, NavLink } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import "./Header.css";

const Header = () => {
  const { isAuthenticated, loading } = useAuth();

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        Auth0 Demo with Playwright
      </Link>
      <div className="navbar-links">
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/books">Books</NavLink>
        {!loading &&
          (isAuthenticated ? (
            <>
              <NavLink to="/profile">Profile</NavLink>
              <a href="http://localhost:3000/logout" className="navbar-button">
                Logout
              </a>
            </>
          ) : (
            <a href="http://localhost:3000/login" className="navbar-button">
              Login
            </a>
          ))}
      </div>
    </nav>
  );
};

export default Header;
