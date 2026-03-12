import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import './CustomerNavigation.css';
import { createStoreIcon, createCustomerIcon } from '../../utils/mapUtils';

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function Routing({ customerLocation, storeLocation, onRouteFound, onInstructionChange, onAllInstructionsFound }) {
    const map = useMap();
    const routingControlRef = useRef(null);

    useEffect(() => {
        if (!map || !customerLocation || !storeLocation) return;

        // Remove previous routing control if it exists
        if (routingControlRef.current) {
            map.removeControl(routingControlRef.current);
        }

        const control = L.Routing.control({
            waypoints: [
                L.latLng(customerLocation.lat, customerLocation.lng),
                L.latLng(storeLocation.lat, storeLocation.lng)
            ],
            routeWhileDragging: false,
            addWaypoints: false,
            fitSelectedRoutes: true,
            showAlternatives: false,
            show: false,
            lineOptions: {
                styles: [{ color: '#0f766e', weight: 6, opacity: 0.8 }]
            },
            router: L.Routing.osrmv1({
                serviceUrl: 'https://router.project-osrm.org/route/v1',
                profile: 'driving'
            }),
            createMarker: () => null
        }).addTo(map);

        routingControlRef.current = control;

        control.on('routesfound', function (e) {
            const routes = e.routes;
            const route = routes[0];

            if (route) {
                // Pass summary distance/time
                onRouteFound({
                    distance: route.summary.totalDistance, // in meters
                    time: route.summary.totalTime // in seconds
                });

                // Extract all instructions for the sheet
                if (route.instructions) {
                    onAllInstructionsFound(route.instructions);
                    // Extract the first active instruction for voice/banner
                    if (route.instructions.length > 0) {
                        onInstructionChange(route.instructions[0]);
                    }
                }
            }
        });

        return () => {
            if (map && routingControlRef.current) {
                try {
                    map.removeControl(routingControlRef.current);
                } catch (e) {
                    console.warn("Error removing routing control:", e);
                }
            }
        };
    }, [map, customerLocation, storeLocation, onRouteFound, onInstructionChange, onAllInstructionsFound]);

    return null;
}

export default function CustomerNavigation() {
    const { storeId } = useParams();
    const navigate = useNavigate();

    const [shop, setShop] = useState(null);
    const [customerLocation, setCustomerLocation] = useState(null);
    const [storeLocation, setStoreLocation] = useState(null);

    const [routeInfo, setRouteInfo] = useState(null);
    const [currentInstruction, setCurrentInstruction] = useState(null);
    const [allInstructions, setAllInstructions] = useState([]);
    const [showDirections, setShowDirections] = useState(false);
    const [error, setError] = useState('');
    const [voicesLoaded, setVoicesLoaded] = useState(false);

    useEffect(() => {
        const fetchStore = async () => {
            if (!storeId) return;
            try {
                const docRef = doc(db, 'vendors_shops', storeId);
                const snap = await getDoc(docRef);
                if (snap.exists()) {
                    const data = snap.data();
                    setShop(data);

                    const lat = parseFloat(data.latitude || data.lat);
                    const lng = parseFloat(data.longitude || data.lng);

                    if (!isNaN(lat) && !isNaN(lng)) {
                        setStoreLocation({ lat, lng });
                    } else {
                        setError('Store coordinates are invalid.');
                    }
                } else {
                    setError('Store not found.');
                }
            } catch (err) {
                console.error("Error fetching store:", err);
                setError('Failed to load destination.');
            }
        };
        fetchStore();
    }, [storeId]);

    useEffect(() => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser.');
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            (pos) => {
                setCustomerLocation({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude
                });
            },
            (err) => {
                console.warn('GPS Error:', err);
            },
            { enableHighAccuracy: true, maximumAge: 5000 }
        );

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    useEffect(() => {
        const synth = window.speechSynthesis;
        const prepareVoices = () => {
            if (synth.getVoices().length > 0) {
                setVoicesLoaded(true);
            }
        };

        prepareVoices();
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = prepareVoices;
        }

        return () => {
            synth.cancel();
        };
    }, []);

    useEffect(() => {
        if (currentInstruction && voicesLoaded) {
            const synth = window.speechSynthesis;
            if (synth.speaking) {
                synth.cancel();
            }

            let textToSpeak = currentInstruction.text.replace(/<[^>]*>?/gm, '');
            if (currentInstruction.distance > 0) {
                textToSpeak += ` in ${Math.round(currentInstruction.distance)} meters`;
            }

            const utterThis = new SpeechSynthesisUtterance(textToSpeak);
            utterThis.rate = 1.0;
            utterThis.pitch = 1.0;

            synth.speak(utterThis);
        }
    }, [currentInstruction, voicesLoaded]);

    const handleExit = () => {
        window.speechSynthesis.cancel();
        navigate(-1);
    };

    const getDirectionIcon = (type, modifier) => {
        const t = (type || '').toLowerCase();
        const m = (modifier || '').toLowerCase();

        if (t === 'destination' || t === 'arrive') return 'location_on';
        if (t === 'turn') {
            if (m.includes('right')) return 'turn_right';
            if (m.includes('left')) return 'turn_left';
            if (m.includes('uturn')) return 'u_turn_left';
        }
        if (t === 'depart' || t === 'head' || t === 'continue') return 'straight';
        return 'navigation';
    };

    const formatDist = (meters) => {
        if (!meters) return '0 m';
        if (meters >= 1000) return (meters / 1000).toFixed(1) + ' km';
        return Math.round(meters) + ' m';
    };

    const formatTime = (seconds) => {
        if (!seconds) return '0 min';
        const mins = Math.round(seconds / 60);
        if (mins >= 60) {
            const hrs = Math.floor(mins / 60);
            const remainingMins = mins % 60;
            return remainingMins > 0 ? `${hrs}h ${remainingMins}m` : `${hrs}h`;
        }
        return `${mins} min`;
    };

    if (error) {
        return (
            <div className="nav-full-state">
                <span className="material-icons error-icon">error_outline</span>
                <p>{error}</p>
                <button onClick={handleExit} className="nav-btn-action">Go Back</button>
            </div>
        );
    }

    if (!customerLocation || !storeLocation) {
        return (
            <div className="nav-full-state">
                <div className="nav-loader-spinner"></div>
                <p>Acquiring GPS Signal...</p>
                <button onClick={handleExit} className="nav-btn-cancel">Cancel</button>
            </div>
        );
    }

    const totalDistance = allInstructions.reduce((sum, s) => sum + (s.distance || 0), 0);
    const totalDuration = allInstructions.reduce((sum, s) => sum + (s.time || 0), 120); // Fallback to 2min if 0

    return (
        <div className="nav-wrapper">
            <div className={`nav-top-banner ${currentInstruction && !showDirections ? 'show' : ''}`}>
                <div className="nav-banner-content">
                    {currentInstruction ? (
                        <>
                            <div className="nav-turn-icon">
                                <span className="material-icons">
                                    {getDirectionIcon(currentInstruction.type, currentInstruction.modifier)}
                                </span>
                            </div>
                            <div className="nav-turn-details">
                                <p className="nav-turn-text">{currentInstruction.text}</p>
                                {currentInstruction.distance > 0 && (
                                    <p className="nav-turn-dist">{formatDist(currentInstruction.distance)} to turn</p>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="nav-turn-loading">
                            <span className="material-icons rotating-icon">sync</span>
                            <p>Calculating route...</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="nav-map-container" style={{ display: showDirections ? 'none' : 'block' }}>
                <MapContainer
                    center={[customerLocation.lat, customerLocation.lng]}
                    zoom={17}
                    zoomControl={false}
                    style={{ height: '100%', width: '100%' }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://carto.com/">Carto</a>'
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        maxZoom={20}
                    />

                    <Marker position={[customerLocation.lat, customerLocation.lng]} icon={createCustomerIcon()} />
                    <Marker position={[storeLocation.lat, storeLocation.lng]} icon={createStoreIcon(false)} />

                    <Routing
                        customerLocation={customerLocation}
                        storeLocation={storeLocation}
                        onRouteFound={setRouteInfo}
                        onInstructionChange={setCurrentInstruction}
                        onAllInstructionsFound={setAllInstructions}
                    />
                </MapContainer>
            </div>

            {showDirections && (
                <div className="nav-directions-sheet">
                    <div className="nav-directions-header">
                        <button className="nav-back-to-map" onClick={() => setShowDirections(false)}>
                            <span className="material-icons">arrow_back</span>
                        </button>
                        <h2>Trip Details</h2>
                    </div>

                    <div className="nav-trip-summary">
                        <div className="summary-item">
                            <p className="label">TOTAL DISTANCE</p>
                            <p className="value">{formatDist(totalDistance)}</p>
                        </div>
                        <div className="summary-item right">
                            <p className="label">EST. TIME</p>
                            <p className="value">{formatTime(totalDuration)}</p>
                        </div>
                    </div>

                    <div className="nav-steps-list">
                        {allInstructions.map((step, index) => (
                            <div key={index} className="nav-step-card">
                                <div className="step-icon-container">
                                    <span className="material-icons">
                                        {getDirectionIcon(step.type, step.modifier)}
                                    </span>
                                </div>
                                <div className="step-info">
                                    <p className="step-text" dangerouslySetInnerHTML={{ __html: step.text }} />
                                </div>
                                <div className="step-metrics">
                                    <p className="step-dist">{formatDist(step.distance)}</p>
                                    <p className="step-time">{formatTime(step.time)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="nav-bottom-drawer">
                <div className="nav-metrics">
                    <p className="nav-metric-eta">
                        {routeInfo ? formatTime(routeInfo.time) : '--'}
                    </p>
                    <span className="nav-metric-dot">•</span>
                    <p className="nav-metric-dist">
                        {routeInfo ? formatDist(routeInfo.distance) : '--'}
                    </p>
                    {!showDirections && (
                        <button className="nav-toggle-steps" onClick={() => setShowDirections(true)}>
                            <span className="material-icons">list</span>
                            Steps
                        </button>
                    )}
                </div>
                <button className="nav-exit-nav-btn" onClick={handleExit}>
                    <span className="material-icons">close</span>
                    Exit Navigation
                </button>
            </div>
        </div>
    );
}
