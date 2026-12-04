import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useReadingList } from "../context/ReadingListContext";

const linkClass = ({ isActive }) => `nav-link catalog-nav-link ${isActive ? "active" : ""}`;

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { count } = useReadingList();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  // Close the mobile menu whenever the page changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <nav className="navbar navbar-expand-lg catalog-nav">
      <div className="container">
        <Link className="navbar-brand brand-mark" to="/">
          <span className="brand-icon" aria-hidden="true">O</span>
          OpenShelf
        </Link>

        {/* Hamburger button for small screens */}
        <button
          className="navbar-toggler nav-toggler"
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div id="main-nav" className={`navbar-collapse collapse ${menuOpen ? "show" : ""}`}>
          <div className="navbar-nav ms-lg-auto align-items-lg-center">
            <NavLink to="/" end className={linkClass}>Browse books</NavLink>
            <NavLink to="/reading-list" className={linkClass}>
              Reading list
              <span className="count-badge" aria-label={`${count} ${count === 1 ? "book" : "books"} in your reading list`}>
                {count}
              </span>
            </NavLink>
            <NavLink to="/space-booking" className={linkClass}>Book a space</NavLink>

            {isAuthenticated ? (
              <>
                <span className="nav-user">Hi, {user?.name?.split(" ")[0] || "reader"}</span>
                <button type="button" className="btn btn-outline-dark-green nav-action" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Log in</NavLink>
                <Link to="/register" className="btn btn-dark-green nav-action">Register</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
