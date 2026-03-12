import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import './Navbar.css';

const LS_KEY = 'cerquita_user_location';

export default function Navbar() {
    const { role, user, logout, switchRole } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();
    const [showRoleMenu, setShowRoleMenu] = useState(false);

    // Location state — restore from localStorage on mount
    const [locLabel, setLocLabel] = useState(() => {
        try { return JSON.parse(localStorage.getItem(LS_KEY))?.label || ''; }
        catch { return ''; }
    });
    const [locDetecting, setLocDetecting] = useState(false);
    const [locError, setLocError] = useState('');

    const handleSetLocation = () => {
        if (!navigator.geolocation) {
            setLocError('Geolocation not supported.');
            return;
        }
        setLocDetecting(true);
        setLocError('');

        navigator.geolocation.getCurrentPosition(
            async ({ coords: { latitude, longitude } }) => {
                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
                        { headers: { 'Accept-Language': 'en' } }
                    );
                    const data = await res.json();
                    if (data?.address) {
                        const a = data.address;
                        // Build a short, readable label: suburb/locality + state + postcode
                        const parts = [
                            a.suburb || a.village || a.town || a.city_district || a.city || a.county,
                            a.state,
                            a.postcode
                        ].filter(Boolean);
                        const label = parts.join(', ') || data.display_name.split(',').slice(0, 2).join(',');
                        setLocLabel(label);
                        localStorage.setItem(LS_KEY, JSON.stringify({ label, latitude, longitude }));
                        window.dispatchEvent(new Event('locationUpdated'));
                    }
                } catch {
                    setLocError('Could not get address.');
                } finally {
                    setLocDetecting(false);
                }
            },
            (err) => {
                setLocDetecting(false);
                setLocError(err.code === 1 ? 'Permission denied.' : 'Location unavailable.');
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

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

                    {/* Location pill — customer only */}
                    {role === 'customer' && (
                        <button
                            className={`nav-loc-btn${locDetecting ? ' detecting' : ''}${locLabel ? ' has-loc' : ''}`}
                            onClick={handleSetLocation}
                            title={locLabel || 'Set your location'}
                            disabled={locDetecting}
                        >
                            <span className="material-icons-outlined nav-loc-icon">
                                {locDetecting ? 'sync' : locLabel ? 'location_on' : 'add_location_alt'}
                            </span>
                            <span className="nav-loc-label">
                                {locDetecting ? 'Detecting…' : locLabel || 'Set Location'}
                            </span>
                        </button>
                    )}
                </div>

                <div className="navbar-right">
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

            {/* Location error tooltip */}
            {locError && (
                <div className="nav-loc-error">{locError}</div>
            )}
        </nav>
    );
}
