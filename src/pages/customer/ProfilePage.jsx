import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import './ProfilePage.css';

export default function ProfilePage() {
    const { user, role, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    return (
        <div className="profile-page">
            <div className="profile-card animate-scale-in">
                <div className="profile-avatar">
                    <span className="icon" style={{ fontSize: 48, color: '#fff' }}>person</span>
                </div>
                <h2>{user?.name}</h2>
                <p className="profile-email">{user?.email}</p>
                <span className="badge badge-success">{role}</span>
            </div>

            <div className="profile-sections">
                <div className="profile-section animate-fade-in-up stagger-1">
                    <h3>Account</h3>
                    <div className="profile-menu">
                        <div className="profile-menu-item">
                            <span className="icon">person</span>
                            <div>
                                <strong>Name</strong>
                                <span>{user?.name}</span>
                            </div>
                        </div>
                        <div className="profile-menu-item">
                            <span className="icon">phone</span>
                            <div>
                                <strong>Phone</strong>
                                <span>{user?.phone}</span>
                            </div>
                        </div>
                        <div className="profile-menu-item">
                            <span className="icon">email</span>
                            <div>
                                <strong>Email</strong>
                                <span>{user?.email}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="profile-section animate-fade-in-up stagger-2">
                    <h3>Preferences</h3>
                    <div className="profile-menu">
                        <div className="profile-menu-item clickable" onClick={toggleTheme}>
                            <span className="icon">{theme === 'light' ? 'dark_mode' : 'light_mode'}</span>
                            <div>
                                <strong>Theme</strong>
                                <span>{theme === 'light' ? 'Light Mode' : 'Dark Mode'}</span>
                            </div>
                            <div className={`theme-toggle-track ${theme === 'dark' ? 'active' : ''}`}>
                                <div className="theme-toggle-thumb" />
                            </div>
                        </div>
                        <div className="profile-menu-item">
                            <span className="icon">language</span>
                            <div>
                                <strong>Language</strong>
                                <span>English</span>
                            </div>
                            <span className="icon icon-sm" style={{ color: 'var(--color-text-hint)' }}>chevron_right</span>
                        </div>
                        <div className="profile-menu-item">
                            <span className="icon">notifications</span>
                            <div>
                                <strong>Notifications</strong>
                                <span>Enabled</span>
                            </div>
                            <span className="icon icon-sm" style={{ color: 'var(--color-text-hint)' }}>chevron_right</span>
                        </div>
                    </div>
                </div>

                <div className="profile-section animate-fade-in-up stagger-3">
                    <h3>Support</h3>
                    <div className="profile-menu">
                        <div className="profile-menu-item">
                            <span className="icon">help</span>
                            <div><strong>Help Center</strong></div>
                            <span className="icon icon-sm" style={{ color: 'var(--color-text-hint)' }}>chevron_right</span>
                        </div>
                        <div className="profile-menu-item">
                            <span className="icon">info</span>
                            <div><strong>About</strong><span>Version 1.0.0</span></div>
                        </div>
                    </div>
                </div>

                <button className="btn btn-danger btn-lg profile-logout animate-fade-in-up stagger-4"
                    onClick={() => { logout(); navigate('/login'); }}>
                    <span className="icon icon-sm">logout</span> Logout
                </button>
            </div>
        </div>
    );
}
