import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useWishlist } from '../context/WishlistContext';
import './Navbar.css';

export default function Navbar() {
    const { role, user, logout, switchRole } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { wishlistCount } = useWishlist();
    const navigate = useNavigate();
    const location = useLocation();
    const [showRoleMenu, setShowRoleMenu] = useState(false);

    const getTitle = () => {
        if (role === 'admin') return 'Admin Dashboard';
        if (role === 'vendor') return 'Vendor Panel';
        return 'Cerquita';
    };

    return (
        <nav className="navbar">
            <div className="navbar-inner">
                <div className="navbar-left">
                    <Link to="/" className="navbar-brand">
                        <span className="brand-icon icon">storefront</span>
                        <span className="brand-text">{getTitle()}</span>
                    </Link>
                </div>

                <div className="navbar-right">
                    {role === 'customer' && (
                        <button className="nav-icon-btn" onClick={() => navigate('/wishlist')} title="Wishlist">
                            <span className="icon">favorite</span>
                            {wishlistCount > 0 && <span className="nav-badge">{wishlistCount}</span>}
                        </button>
                    )}

                    <button className="nav-icon-btn" onClick={toggleTheme} title="Toggle theme">
                        <span className="icon">{theme === 'light' ? 'dark_mode' : 'light_mode'}</span>
                    </button>

                    <div className="role-switcher">
                        <button className="nav-icon-btn role-btn" onClick={() => setShowRoleMenu(!showRoleMenu)}>
                            <span className="icon">swap_horiz</span>
                            <span className="role-label">{role}</span>
                        </button>
                        {showRoleMenu && (
                            <div className="role-menu animate-fade-in-down">
                                {['customer', 'vendor', 'admin'].map(r => (
                                    <button key={r} className={`role-option ${r === role ? 'active' : ''}`}
                                        onClick={() => { switchRole(r); setShowRoleMenu(false); navigate('/'); }}>
                                        <span className="icon icon-sm">
                                            {r === 'customer' ? 'person' : r === 'vendor' ? 'store' : 'admin_panel_settings'}
                                        </span>
                                        {r.charAt(0).toUpperCase() + r.slice(1)}
                                    </button>
                                ))}
                                <hr />
                                <button className="role-option logout-btn" onClick={() => { logout(); navigate('/login'); setShowRoleMenu(false); }}>
                                    <span className="icon icon-sm">logout</span>
                                    Logout
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}
