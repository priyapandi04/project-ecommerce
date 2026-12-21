import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "./Icon.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";

export default function SiteHeader({ search, onSearchChange }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const { cart } = useCart();
  const location = useLocation();

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      <div className="announcement">
        A little something extra: complimentary shipping on orders over $75
      </div>
      <header className="site-header">
        <div className="header-inner page-width">
          <button
            className="icon-button mobile-menu-button"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
          <Link className="wordmark" to="/" aria-label="Morrow home" onClick={closeMenu}>
            morrow<span>.</span>
          </Link>
          <nav className={`main-nav${menuOpen ? " is-open" : ""}`}>
            <Link to="/#shop" onClick={closeMenu}>Shop all</Link>
            <Link to="/#categories" onClick={closeMenu}>Collections</Link>
            <Link to="/#story" onClick={closeMenu}>Our story</Link>
            {user?.role === "admin" && (
              <Link to="/admin" onClick={closeMenu}>Admin</Link>
            )}
          </nav>
          <div className="header-actions">
            {location.pathname === "/" && (
              <label className="search-box">
                <Icon name="search" size={18} />
                <input
                  type="search"
                  placeholder="Search"
                  aria-label="Search products"
                  value={search}
                  onChange={(event) => onSearchChange(event.target.value)}
                />
              </label>
            )}
            <Link className="header-account" to={user ? "/orders" : "/login"} aria-label={user ? "Your account" : "Sign in"}>
              {user ? "Account" : "Sign in"}
            </Link>
            <Link className="header-cart" to="/cart" aria-label={`Shopping bag, ${cart.itemCount} items`}>
              <Icon name="bag" size={21} />
              <span className="cart-label">Bag</span>
              <span className="cart-count" aria-live="polite">{cart.itemCount}</span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
