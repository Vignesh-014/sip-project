import { useState, useEffect } from 'react';

const LS_KEY = 'cerquita_user_location';

export default function useUserLocation() {
    const [userLoc, setUserLoc] = useState(() => {
        try {
            const data = JSON.parse(localStorage.getItem(LS_KEY));
            if (data && data.latitude != null && data.longitude != null) {
                return { lat: data.latitude, lng: data.longitude, label: data.label };
            }
        } catch {
            return null;
        }
        return null;
    });

    // Auto-detect location via browser geolocation if nothing is stored
    useEffect(() => {
        if (userLoc) return; // Already have location
        if (!navigator.geolocation) return;

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                const locData = {
                    latitude,
                    longitude,
                    label: 'Current Location'
                };
                localStorage.setItem(LS_KEY, JSON.stringify(locData));
                setUserLoc({ lat: latitude, lng: longitude, label: 'Current Location' });
                window.dispatchEvent(new Event('locationUpdated'));
            },
            (err) => {
                console.warn('Auto-detect location failed:', err.message);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }, [userLoc]);

    // Listen for external updates (Navbar, HomeScreen, etc.)
    useEffect(() => {
        const updateLoc = () => {
            try {
                const data = JSON.parse(localStorage.getItem(LS_KEY));
                if (data && data.latitude != null && data.longitude != null) {
                    setUserLoc({ lat: data.latitude, lng: data.longitude, label: data.label });
                } else {
                    setUserLoc(null);
                }
            } catch {
                setUserLoc(null);
            }
        };

        window.addEventListener('locationUpdated', updateLoc);
        window.addEventListener('storage', (e) => {
            if (e.key === LS_KEY) updateLoc();
        });

        return () => {
            window.removeEventListener('locationUpdated', updateLoc);
            window.removeEventListener('storage', updateLoc);
        };
    }, []);

    return userLoc;
}
