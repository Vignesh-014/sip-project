import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import './RoleSelection.css';

export default function RoleSelection() {
    const navigate = useNavigate();

    const roles = [
        {
            id: 'customer',
            title: 'CUSTOMER',
            icon: 'shopping_bag',
            desc: 'Exclusive access to local boutiques & premium street vendors',
            badge: 'MEMBER'
        },
        {
            id: 'vendor',
            title: 'VENDOR',
            icon: 'storefront',
            desc: 'Scale your luxury local brand with premium digital tools',
            badge: 'PARTNER'
        }
    ];

    return (
        <motion.div
            className="role-selection"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
        >
            <div className="role-bg" />

            <div className="role-container">
                <motion.div
                    className="role-header"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                >
                    <p className="premium-label">IDENTITY SELECTION</p>
                    <h1 className="premium-header">WHO ARE YOU?</h1>
                </motion.div>

                <div className="role-grid">
                    {roles.map((role, index) => (
                        <motion.button
                            key={role.id}
                            className={`glass-role-card ${role.id}`}
                            initial={{ x: index === 0 ? -50 : 50, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{
                                type: "spring",
                                stiffness: 120,
                                damping: 15,
                                delay: 0.4
                            }}
                            whileHover={{
                                x: index === 0 ? -10 : 10,
                                backgroundColor: "rgba(244, 194, 204, 0.05)",
                                transition: { type: "spring", stiffness: 300, damping: 20 }
                            }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigate(`/login?role=${role.id}`)}
                        >
                            <div className="card-badge">{role.badge}</div>
                            <div className="role-icon-aura">
                                <span className="icon">{role.icon}</span>
                            </div>
                            <h2 className="role-title">{role.title}</h2>
                            <p className="role-desc">{role.desc}</p>
                            <div className="card-footer">
                                <span className="explore-text">ENTER PORTAL</span>
                                <span className="icon">arrow_forward</span>
                            </div>
                        </motion.button>
                    ))}
                </div>
            </div>
        </motion.div>
    );
}
