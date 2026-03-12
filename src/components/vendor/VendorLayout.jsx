import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogOut } from 'lucide-react';
import '../../styles/vendor-theme.css';
import './VendorLayout.css';

export default function VendorLayout({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { logout } = useAuth();

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/role-selection', { replace: true });
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    const navItems = [
        { path: '/vendor', label: 'Dashboard', icon: 'dashboard' },
        { path: '/vendor/products', label: 'Manage Products', icon: 'style' },
        { path: '/vendor/profile', label: 'Shop Settings', icon: 'tune' },
    ];

    return (
        <div className="vl-container">
            <aside className="vl-sidebar">
                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                    <div className="vl-brand">
                        <span className="material-icons">storefront</span>
                        <span>Vendor</span>
                    </div>
                    <nav className="vl-nav">
                        {navItems.map((item) => (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={({ isActive }) => `vl-nav-item ${isActive ? 'active' : ''}`}
                                end={item.path === '/vendor'}
                            >
                                <span className="material-icons">{item.icon}</span>
                                <span>{item.label}</span>
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <div style={{
                    padding: '16px',
                    borderTop: '1px solid rgba(255,255,255,0.08)'
                }}>
                    <button
                        onClick={handleLogout}
                        style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '10px',
                            padding: '12px 16px',
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: '1px solid rgba(239, 68, 68, 0.2)',
                            borderRadius: '12px',
                            color: '#ef4444',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: '700',
                            letterSpacing: '0.05em',
                            transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={e => {
                            e.currentTarget.style.background = 'rgba(239,68,68,0.2)';
                            e.currentTarget.style.borderColor = 'rgba(239,68,68,0.5)';
                            e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={e => {
                            e.currentTarget.style.background = 'rgba(239,68,68,0.1)';
                            e.currentTarget.style.borderColor = 'rgba(239,68,68,0.2)';
                            e.currentTarget.style.transform = 'translateY(0)';
                        }}
                    >
                        <LogOut size={16} />
                        LOGOUT
                    </button>
                </div>
            </aside>
            <main className="vl-main">
                {children}
            </main>
        </div>
    );
}
