import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import {
    FiUser, FiPhone, FiMail, FiChevronRight, FiMoon, FiSun, FiGlobe, FiBell,
    FiHelpCircle, FiInfo, FiLogOut, FiArrowLeft, FiX, FiCheck
} from 'react-icons/fi';
import './ProfilePage.css';

function IconBadge({ children }) {
    return <span className="cprofile-icon-badge">{children}</span>;
}

// ─────────────────────────────────────────────────────────────────
// Sub-Modals Components
// ─────────────────────────────────────────────────────────────────

const ModalOverlay = ({ title, onClose, children }) => (
    <div className="cprofile-modal-overlay">
        <div className="cprofile-modal-content">
            <div className="cprofile-modal-header">
                <button className="cprofile-icon-btn" onClick={onClose}><FiArrowLeft size={24} /></button>
                <h3>{title}</h3>
                <div style={{ width: 24 }} />
            </div>
            <div className="cprofile-modal-body">
                {children}
            </div>
        </div>
    </div>
);

export default function ProfilePage() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = theme === 'dark';

    // Local profile state mimicking Firestore fields
    const [profile, setProfile] = useState({
        name: '',
        phone: '',
        email: '',
        language: 'English',
        notifications: { app: true, promo: false }
    });

    const [activeModal, setActiveModal] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (user) {
            setProfile(prev => ({
                ...prev,
                name: user.name || '',
                phone: user.phone || '',
                email: user.email || '',
                language: user.language || 'English',
                notifications: user.notifications || { app: true, promo: false }
            }));
        }
    }, [user]);

    const handleUpdateField = async (field, value) => {
        setLoading(true);
        setError('');
        try {
            await updateDoc(doc(db, 'users', user.uid), { [field]: value });
            setProfile(prev => ({ ...prev, [field]: value }));
            setActiveModal(null);
        } catch (err) {
            setError('Failed to update: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    // --- Specific Modal Renderers ---

    const renderEditName = () => {
        const [name, setName] = useState(profile.name);
        return (
            <ModalOverlay title="Edit Name" onClose={() => setActiveModal(null)}>
                <div className="cprofile-form-group">
                    <label>Full Name</label>
                    <input type="text" value={name} onChange={e => setName(e.target.value)} className="cprofile-input" placeholder="Enter your full name" />
                </div>
                {error && <p className="cprofile-error-text">{error}</p>}
                <button className="cprofile-save-btn" onClick={() => handleUpdateField('name', name)} disabled={loading}>
                    {loading ? 'Saving...' : 'Save Changes'}
                </button>
            </ModalOverlay>
        );
    };

    const renderEditEmail = () => {
        const [email, setEmail] = useState(profile.email);
        return (
            <ModalOverlay title="Edit Email" onClose={() => setActiveModal(null)}>
                <div className="cprofile-form-group">
                    <label>Email Address</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="cprofile-input" />
                    <small style={{ display: 'block', marginTop: '8px', color: 'var(--text-secondary)' }}>Note: This updates your contact email in your profile, not your login credentials.</small>
                </div>
                {error && <p className="cprofile-error-text">{error}</p>}
                <button className="cprofile-save-btn" onClick={() => handleUpdateField('email', email)} disabled={loading}>
                    {loading ? 'Saving...' : 'Save Changes'}
                </button>
            </ModalOverlay>
        );
    };

    const renderEditPhone = () => {
        const [phone, setPhone] = useState(profile.phone);
        const [otpStep, setOtpStep] = useState(false);
        const [otpCode, setOtpCode] = useState('');
        const [confirmationResult, setConfirmationResult] = useState(null);

        const setupRecaptcha = () => {
            if (!window.recaptchaVerifier) {
                window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                    'size': 'invisible'
                });
            }
        };

        const handleSendOTP = async () => {
            if (!phone.startsWith('+')) {
                setError('Phone must start with country code (e.g. +91)');
                return;
            }
            setLoading(true);
            setError('');
            try {
                setupRecaptcha();
                const appVerifier = window.recaptchaVerifier;
                const result = await signInWithPhoneNumber(auth, phone, appVerifier);
                setConfirmationResult(result);
                setOtpStep(true);
            } catch (err) {
                setError('Failed to send OTP: ' + err.message);
                if (window.recaptchaVerifier) {
                    window.recaptchaVerifier.clear();
                    window.recaptchaVerifier = null;
                }
            } finally {
                setLoading(false);
            }
        };

        const handleVerifyOTP = async () => {
            setLoading(true);
            setError('');
            try {
                if (!confirmationResult) throw new Error("Please request OTP first");
                // Verify the code
                await confirmationResult.confirm(otpCode);
                // If successful, update Firestore
                await handleUpdateField('phone', phone);
            } catch (err) {
                setError('Invalid OTP code. Try again.');
            } finally {
                setLoading(false);
            }
        };

        return (
            <ModalOverlay title="Edit Phone Number" onClose={() => setActiveModal(null)}>
                {!otpStep ? (
                    <>
                        <div className="cprofile-form-group">
                            <label>Phone Number</label>
                            <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="cprofile-input" placeholder="+91 9999999999" />
                        </div>
                        <div id="recaptcha-container"></div>
                        {error && <p className="cprofile-error-text">{error}</p>}
                        <button className="cprofile-save-btn" onClick={handleSendOTP} disabled={loading || !phone}>
                            {loading ? 'Sending...' : 'Send OTP'}
                        </button>
                    </>
                ) : (
                    <>
                        <div className="cprofile-form-group">
                            <label>Enter OTP Code</label>
                            <input type="text" value={otpCode} onChange={e => setOtpCode(e.target.value)} className="cprofile-input" placeholder="123456" />
                        </div>
                        {error && <p className="cprofile-error-text">{error}</p>}
                        <button className="cprofile-save-btn" onClick={handleVerifyOTP} disabled={loading || !otpCode}>
                            {loading ? 'Verifying...' : 'Verify & Save'}
                        </button>
                        <button style={{ marginTop: 15, width: '100%', background: 'transparent', color: 'var(--color-primary)', border: 'none' }} onClick={() => setOtpStep(false)}>
                            Cancel
                        </button>
                    </>
                )}
            </ModalOverlay>
        );
    };

    const renderLanguage = () => {
        const languages = ['English', 'Hindi', 'Telugu', 'Tamil'];
        return (
            <ModalOverlay title="Select Language" onClose={() => setActiveModal(null)}>
                <div className="cprofile-list">
                    {languages.map(lang => (
                        <div key={lang} className={`cprofile-list-item ${profile.language === lang ? 'selected' : ''}`}
                            onClick={() => handleUpdateField('language', lang)}>
                            <span>{lang}</span>
                            {profile.language === lang && <FiCheck color="var(--color-primary)" size={20} />}
                        </div>
                    ))}
                </div>
            </ModalOverlay>
        );
    };

    const renderNotifications = () => {
        const [notifs, setNotifs] = useState(profile.notifications);
        return (
            <ModalOverlay title="Notification Settings" onClose={() => setActiveModal(null)}>
                <div className="cprofile-card" style={{ marginTop: 0 }}>
                    <div className="cprofile-row clickable" onClick={() => setNotifs(p => ({ ...p, app: !p.app }))}>
                        <span className="cprofile-row-label">App Notifications</span>
                        <div style={{ flex: 1 }} />
                        <div className={`cprofile-toggle-track ${notifs.app ? 'on' : ''}`}><div className="cprofile-toggle-thumb" /></div>
                    </div>
                    <div className="cprofile-divider" />
                    <div className="cprofile-row clickable" onClick={() => setNotifs(p => ({ ...p, promo: !p.promo }))}>
                        <span className="cprofile-row-label">Promotional Alerts</span>
                        <div style={{ flex: 1 }} />
                        <div className={`cprofile-toggle-track ${notifs.promo ? 'on' : ''}`}><div className="cprofile-toggle-thumb" /></div>
                    </div>
                </div>
                {error && <p className="cprofile-error-text">{error}</p>}
                <button className="cprofile-save-btn" style={{ marginTop: 20 }} onClick={() => handleUpdateField('notifications', notifs)} disabled={loading}>
                    {loading ? 'Saving...' : 'Save Preferences'}
                </button>
            </ModalOverlay>
        );
    };

    const renderHelpCenter = () => (
        <ModalOverlay title="Help Center" onClose={() => setActiveModal(null)}>
            <h3>Frequently Asked Questions</h3>
            <div className="cprofile-faq">
                <h4>How do I track my order?</h4>
                <p>Currently, orders are tracked directly via WhatsApp communication with the vendor.</p>
                <h4>How do I update my location?</h4>
                <p>You can automatically detect your location on the Home page or Map page.</p>
                <h4>Can I pay online?</h4>
                <p>Payment methods are handled directly between you and the vendor. UPI and cash are commonly accepted.</p>
            </div>
            <button className="cprofile-save-btn" style={{ marginTop: 30 }} onClick={() => alert("Support contact initiated")}>
                Contact Support
            </button>
        </ModalOverlay>
    );

    const renderAbout = () => (
        <ModalOverlay title="About Cerquita" onClose={() => setActiveModal(null)}>
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{ background: 'var(--color-primary)', width: 80, height: 80, borderRadius: 20, margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="icon" style={{ color: '#fff', fontSize: 40 }}>store</span>
                </div>
                <h2>Cerquita</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>Version 1.0.0</p>
                <p>Cerquita connects local street vendors and small shops directly with neighborhood customers, empowering local commerce with real-time locations and inventory.</p>
            </div>
        </ModalOverlay>
    );

    // ─────────────────────────────────────────────────────────────────
    // Main Render
    // ─────────────────────────────────────────────────────────────────

    return (
        <div className="cprofile-page">
            {activeModal === 'name' && renderEditName()}
            {activeModal === 'phone' && renderEditPhone()}
            {activeModal === 'email' && renderEditEmail()}
            {activeModal === 'language' && renderLanguage()}
            {activeModal === 'notifications' && renderNotifications()}
            {activeModal === 'help' && renderHelpCenter()}
            {activeModal === 'about' && renderAbout()}

            {/* ── Gradient Header ── */}
            <div className="cprofile-header">
                <button className="cprofile-back-btn" onClick={() => navigate(-1)} aria-label="Go back">
                    <FiArrowLeft size={22} color="#fff" />
                </button>
                <p className="cprofile-header-title">Profile</p>

                <div className="cprofile-avatar-wrap">
                    <FiUser size={42} color="#fff" strokeWidth={1.5} />
                </div>
                <h2 className="cprofile-name">{profile.name || 'Set your name'}</h2>
                <p className="cprofile-email">{profile.email || 'Set your email'}</p>
            </div>

            {/* ── Scrollable Body ── */}
            <div className="cprofile-body">

                {/* Account Details */}
                <p className="cprofile-section-label">ACCOUNT DETAILS</p>
                <div className="cprofile-card">
                    <div className="cprofile-row">
                        <IconBadge><FiUser size={17} strokeWidth={2} /></IconBadge>
                        <span className="cprofile-row-label">Name</span>
                        <span className="cprofile-row-value">{profile.name || 'Not set'}</span>
                        <FiChevronRight size={17} className="cprofile-chevron" />
                    </div>
                    <div className="cprofile-divider" />
                    <div className="cprofile-row">
                        <IconBadge><FiPhone size={17} strokeWidth={2} /></IconBadge>
                        <span className="cprofile-row-label">Phone</span>
                        <span className="cprofile-row-value">{profile.phone || 'Not set'}</span>
                        <FiChevronRight size={17} className="cprofile-chevron" />
                    </div>
                    <div className="cprofile-divider" />
                    <div className="cprofile-row">
                        <IconBadge><FiMail size={17} strokeWidth={2} /></IconBadge>
                        <span className="cprofile-row-label">Email</span>
                        <span className="cprofile-row-value cprofile-row-value--sm">
                            {profile.email || 'Not set'}
                        </span>
                        <FiChevronRight size={17} className="cprofile-chevron" />
                    </div>
                </div>

                {/* Preferences */}
                <p className="cprofile-section-label">PREFERENCES</p>
                <div className="cprofile-card">
                    <div className="cprofile-row clickable" onClick={toggleTheme}>
                        <IconBadge>
                            {isDark ? <FiSun size={17} strokeWidth={2} /> : <FiMoon size={17} strokeWidth={2} />}
                        </IconBadge>
                        <span className="cprofile-row-label">Dark Mode</span>
                        <div style={{ flex: 1 }} />
                        <div className={`cprofile-toggle-track ${isDark ? 'on' : ''}`}>
                            <div className="cprofile-toggle-thumb" />
                        </div>
                    </div>
                    <div className="cprofile-divider" />
                    <div className="cprofile-row">
                        <IconBadge><FiGlobe size={17} strokeWidth={2} /></IconBadge>
                        <span className="cprofile-row-label">Language</span>
                        <span className="cprofile-row-value">{profile.language}</span>
                        <FiChevronRight size={17} className="cprofile-chevron" />
                    </div>
                    <div className="cprofile-divider" />
                    <div className="cprofile-row">
                        <IconBadge><FiBell size={17} strokeWidth={2} /></IconBadge>
                        <span className="cprofile-row-label">Notifications</span>
                        <span className="cprofile-row-value">{profile.notifications?.app ? 'On' : 'Off'}</span>
                        <FiChevronRight size={17} className="cprofile-chevron" />
                    </div>
                </div>

                {/* Support */}
                <p className="cprofile-section-label">SUPPORT</p>
                <div className="cprofile-card">
                    <div className="cprofile-row">
                        <IconBadge><FiHelpCircle size={17} strokeWidth={2} /></IconBadge>
                        <span className="cprofile-row-label">Help Center</span>
                        <div style={{ flex: 1 }} />
                        <FiChevronRight size={17} className="cprofile-chevron" />
                    </div>
                    <div className="cprofile-divider" />
                    <div className="cprofile-row">
                        <IconBadge><FiInfo size={17} strokeWidth={2} /></IconBadge>
                        <div className="cprofile-about-wrap">
                            <span className="cprofile-row-label">About App</span>
                            <span className="cprofile-sub">Version 1.0.0</span>
                        </div>
                        <FiChevronRight size={17} className="cprofile-chevron" />
                    </div>
                </div>

                {/* Logout */}
                <button
                    className="cprofile-logout-btn"
                    onClick={async () => {
                        await logout();
                        navigate('/login');
                    }}
                >
                    <FiLogOut size={17} strokeWidth={2.2} />
                    LOGOUT
                </button>
            </div>
        </div>
    );
}
