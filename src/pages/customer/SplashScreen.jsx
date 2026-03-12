import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import './SplashScreen.css';

export default function SplashScreen() {
    const navigate = useNavigate();

    useEffect(() => {
        const timer = setTimeout(() => {
            navigate('/role-selection');
        }, 4000);

        return () => clearTimeout(timer);
    }, [navigate]);

    return (
        <motion.div
            className="splash-screen"
            initial={{ backgroundColor: "#000000" }}
            animate={{ backgroundColor: "#1F1F1F" }}
            transition={{ duration: 2 }}
        >
            <div className="premium-logo-aura" />

            <div className="splash-content">
                <motion.div
                    className="logo-wrapper"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                        type: "spring",
                        stiffness: 120,
                        damping: 15,
                        delay: 0.3
                    }}
                >
                    <div className="signature-logo">
                        <div className="logo-shine" />
                        <span className="icon-fusion">
                            <span className="icon">shopping_bag</span>
                            <span className="icon pin">location_on</span>
                        </span>
                    </div>
                </motion.div>

                <div className="brand-reveal">
                    <motion.h1
                        className="premium-title"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 1.2 }}
                    >
                        CERQUITA
                    </motion.h1>
                    <motion.p
                        className="premium-subtitle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.5, duration: 1.5 }}
                    >
                        PREMIUM LOCAL MARKETPLACE
                    </motion.p>
                </div>
            </div>
        </motion.div>
    );
}
