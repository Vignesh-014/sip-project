import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import './LocationAccess.css';

export default function LocationAccess() {
    const navigate = useNavigate();
    const [status, setStatus] = useState('idle'); // idle, requesting, manual
    const [manualLocation, setManualLocation] = useState('');

    const handleAllowAccess = () => {
        setStatus('requesting');
        // Simulate geolocation request
        setTimeout(() => {
            // In a real app, we'd use navigator.geolocation
            localStorage.setItem('userLocation', JSON.stringify({ lat: 12.9716, lng: 77.5946, name: 'Current Location' }));
            navigate('/customer/map');
        }, 1500);
    };

    const handleManualSubmit = (e) => {
        e.preventDefault();
        if (manualLocation.trim()) {
            localStorage.setItem('userLocation', JSON.stringify({ lat: 12.9716, lng: 77.5946, name: manualLocation }));
            navigate('/customer/map');
        }
    };

    return (
        <div className="location-page">
            <div className="location-bg-overlay" />

            <motion.div
                className="location-card"
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
                <div className="location-icon-wrapper">
                    <motion.span
                        className="icon location-main-icon"
                        animate={{ y: [0, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                    >
                        location_on
                    </motion.span>
                    <div className="pulse-ring" />
                </div>

                <h1>Find Nearby Stores</h1>
                <p>Allow access to your location to discover the best physical stores within 7km of you.</p>

                <AnimatePresence mode="wait">
                    {status === 'idle' || status === 'requesting' ? (
                        <motion.div
                            key="initial"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="location-actions"
                        >
                            <button
                                className="location-btn primary"
                                onClick={handleAllowAccess}
                                disabled={status === 'requesting'}
                            >
                                {status === 'requesting' ? (
                                    <span className="spinner-small" />
                                ) : (
                                    <>
                                        <span className="icon">my_location</span>
                                        <span>Use Current Location</span>
                                    </>
                                )}
                            </button>
                            <button
                                className="location-btn secondary"
                                onClick={() => setStatus('manual')}
                            >
                                Enter Location Manually
                            </button>
                        </motion.div>
                    ) : (
                        <motion.form
                            key="manual"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="manual-location-form"
                            onSubmit={handleManualSubmit}
                        >
                            <div className="location-input-group">
                                <span className="icon">search</span>
                                <input
                                    type="text"
                                    placeholder="Enter your street or city"
                                    value={manualLocation}
                                    onChange={(e) => setManualLocation(e.target.value)}
                                    autoFocus
                                />
                            </div>
                            <button type="submit" className="location-btn primary">
                                Confirm Location
                            </button>
                            <button
                                type="button"
                                className="location-btn-link"
                                onClick={() => setStatus('idle')}
                            >
                                Back to options
                            </button>
                        </motion.form>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
