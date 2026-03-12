import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import './LoginScreen.css';

export default function LoginScreen() {
    const [searchParams] = useSearchParams();
    const roleParam = searchParams.get('role') || 'customer';

    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [waitingForAuth, setWaitingForAuth] = useState(false);

    const { login, signup, isAuthenticated, role } = useAuth();
    const navigate = useNavigate();

    // After Firebase login succeeds, navigate based on the role the USER CHOSE
    // (roleParam from URL), not the stored Firestore role. This means a user
    // who picks "Customer" on the role selection screen always goes to the
    // customer dashboard, regardless of what was previously stored in Firestore.
    useEffect(() => {
        if (waitingForAuth && isAuthenticated) {
            setWaitingForAuth(false);
            if (roleParam === 'vendor') navigate('/vendor', { replace: true });
            else if (roleParam === 'admin') navigate('/admin', { replace: true });
            else navigate('/customer/discovery', { replace: true });
        }
    }, [waitingForAuth, isAuthenticated, roleParam, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (isLogin) {
                await login(email, password, roleParam);
            } else {
                await signup(email, password, {
                    role: roleParam,
                    name: name
                });
            }
            // Signal that we are waiting for Firebase auth state to update
            setWaitingForAuth(true);
        } catch (err) {
            setError(err.message || 'An error occurred during authentication');
            setLoading(false);
        }
    };

    const containerVariants = {
        initial: { opacity: 0, scale: 0.95 },
        animate: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: "easeOut" } },
        exit: { opacity: 0, scale: 0.95, transition: { duration: 0.3 } }
    };

    const contentVariants = {
        initial: { y: 20, opacity: 0 },
        animate: { y: 0, opacity: 1, transition: { delay: 0.2, duration: 0.4 } }
    };

    return (
        <motion.div
            className="login-page-premium"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            <div className="premium-auth-aura" />

            <motion.div
                className="centralized-auth-portal"
                variants={containerVariants}
                initial="initial"
                animate="animate"
                exit="exit"
            >
                {roleParam === 'vendor' && (
                    <motion.div
                        className="role-aware-badge"
                        initial={{ y: -20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.5 }}
                    >
                        <span className="icon">verified</span>
                        <span>VENDOR PORTAL</span>
                    </motion.div>
                )}
                <div className="auth-portal-header">
                    <motion.h1
                        variants={contentVariants}
                        className="portal-title"
                    >
                        {isLogin ? 'WELCOME BACK' : 'JOIN THE CIRCLE'}
                    </motion.h1>
                    <motion.p
                        variants={contentVariants}
                        className="portal-subtitle"
                    >
                        {isLogin
                            ? 'The local marketplace experience awaits'
                            : 'Start your journey in the local luxury circle'
                        }
                    </motion.p>
                </div>

                <form onSubmit={handleSubmit} className="premium-auth-form">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={isLogin ? 'login' : 'signup'}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            transition={{ duration: 0.3 }}
                            className="auth-fields-container"
                        >
                            {!isLogin && (
                                <div className="premium-input-group">
                                    <label className="ultra-label">FULL NAME</label>
                                    <div className="premium-input-aura">
                                        <span className="icon">person</span>
                                        <input
                                            type="text"
                                            placeholder="John Doe"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required={!isLogin}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="premium-input-group">
                                <label className="ultra-label">EMAIL ADDRESS</label>
                                <div className="premium-input-aura">
                                    <span className="icon">alternate_email</span>
                                    <input
                                        type="email"
                                        placeholder="hello@cerquita.local"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="premium-input-group">
                                <label className="ultra-label">PASSWORD</label>
                                <div className="premium-input-aura">
                                    <span className="icon">lock_open</span>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="premium-toggle-pass"
                                        onClick={() => setShowPassword(!showPassword)}
                                    >
                                        <span className="icon">
                                            {showPassword ? 'visibility_off' : 'visibility'}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </AnimatePresence>

                    {error && (
                        <div className="error-msg-v2">
                            <span className="material-icons-outlined">error_outline</span>
                            <span>{error}</span>
                        </div>
                    )}

                    <motion.button
                        className="luxury-action-btn"
                        whileHover={{
                            scale: 1.02,
                            backgroundColor: "#f7d3da",
                            boxShadow: '0 20px 50px var(--color-blush-glow)'
                        }}
                        whileTap={{ scale: 0.92 }}
                        disabled={loading}
                        type="submit"
                    >
                        {loading ? <div className="premium-loader-spin" /> : (isLogin ? 'ACCESS PORTAL' : 'CREATE ACCOUNT')}
                    </motion.button>
                </form>

                <div className="auth-portal-footer">
                    <p>
                        {isLogin ? "NEW TO CERQUITA? " : "PART OF THE CIRCLE? "}
                        <button className="premium-link-btn" onClick={() => setIsLogin(!isLogin)}>
                            {isLogin ? 'JOIN NOW' : 'SIGN IN'}
                        </button>
                    </p>

                    <button className="auth-back-btn" onClick={() => navigate('/role-selection')}>
                        <span className="icon">arrow_back</span>
                        <span>SWITCH ROLE</span>
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
}
