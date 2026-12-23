import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container">
        <div className="navbar-top">
          <Link to="/" className="brand" onClick={closeMenu}>
            <img className="brand-logo" src="/logo-full.svg" alt="Khodiyar Auto Parts logo" />
          </Link>

          <button
            className="menu-toggle"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            ☰
          </button>

          <nav className={`nav-links ${menuOpen ? 'open' : ''}`}>
            <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
            <NavLink to="/products" onClick={closeMenu}>Products</NavLink>
            <NavLink to="/categories" onClick={closeMenu}>Categories</NavLink>
            <NavLink to="/about" onClick={closeMenu}>About Us</NavLink>
            <NavLink to="/contact" onClick={closeMenu}>Contact Us</NavLink>
            <NavLink to="/orders" onClick={closeMenu}>My Orders</NavLink>
            <NavLink to="/cart" onClick={closeMenu}>
              Cart <span className="cart-badge">{cartCount}</span>
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" onClick={closeMenu}>Admin</NavLink>
            )}
            {user ? (
              <>
                <NavLink to="/profile" onClick={closeMenu}>{user.name.split(' ')[0]}</NavLink>
                <button className="link-btn" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={closeMenu}>Login</NavLink>
                <NavLink to="/register" onClick={closeMenu}>Register</NavLink>
              </>
            )}
          </nav>

          <div className="nav-actions">
            <Link to="/cart" className="btn btn-sm" onClick={closeMenu}>
              Cart <span className="cart-badge">{cartCount}</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
