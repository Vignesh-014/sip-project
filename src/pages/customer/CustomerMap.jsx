import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import {
    calculateDistance,
    formatDistance,
    formatETA,
    createCustomerIcon,
    createStoreIcon,
    createSelectedStoreIcon
} from '../../utils/mapUtils';
import './CustomerMap.css';

// Fix default Leaflet icon path issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const RADIUS_KM = 15; // Show stores within 15 km

// ─── MAP CONTROLLER (recenter + routing) ───
function MapController({ customerPos, navigatingTo, onRouteSummary, onRouteInstructions, routingRef }) {
    const map = useMap();

    // Recenter on customer position
    useEffect(() => {
        if (customerPos && !navigatingTo) {
            map.flyTo(customerPos, map.getZoom() < 13 ? 14 : map.getZoom(), {
                animate: true,
                duration: 1.2
            });
        }
    }, [customerPos, map, navigatingTo]);

    // Routing logic
    useEffect(() => {
        if (!navigatingTo || !customerPos) {
            if (routingRef.current) {
                map.removeControl(routingRef.current);
                routingRef.current = null;
            }
            return;
        }

        // Validate both ends are real finite numbers before calling OSRM
        const isValidCoord = (v) => typeof v === 'number' && isFinite(v) && v !== 0;
        const userLat = customerPos[0];
        const userLng = customerPos[1];
        const storeLat = Number(navigatingTo.latitude);
        const storeLng = Number(navigatingTo.longitude);

        if (!isValidCoord(userLat) || !isValidCoord(userLng) ||
            !isValidCoord(storeLat) || !isValidCoord(storeLng)) {
            console.error('[MapController] Invalid waypoint coords — skipping route:', { user: [userLat, userLng], store: [storeLat, storeLng] });
            return;
        }

        // If user and store are at the same point, skip routing (would give 0m)
        if (Math.abs(userLat - storeLat) < 0.00001 && Math.abs(userLng - storeLng) < 0.00001) {
            console.warn('[MapController] User and store at identical coords — skipping route.');
            return;
        }

        if (routingRef.current) {
            map.removeControl(routingRef.current);
            routingRef.current = null;
        }

        const routeControl = L.Routing.control({
            waypoints: [
                L.latLng(userLat, userLng),
                L.latLng(storeLat, storeLng)
            ],
            router: L.Routing.osrmv1({
                serviceUrl: 'https://router.project-osrm.org/route/v1'
            }),
            lineOptions: {
                styles: [
                    { color: '#1B5E20', opacity: 0.4, weight: 8 },
                    { color: '#4CAF50', opacity: 0.9, weight: 5 }
                ],
                addWaypoints: false
            },
            show: false,
            addWaypoints: false,
            draggableWaypoints: false,
            fitSelectedRoutes: true,
            createMarker: () => null
        });

        routeControl.on('routesfound', (e) => {
            const route = e.routes[0];
            if (route && route.summary) {
                onRouteSummary({
                    distance: route.summary.totalDistance / 1000,
                    time: route.summary.totalTime / 60
                });
            }
            if (route && route.instructions && route.instructions.length > 0) {
                onRouteInstructions(route.instructions);
            }
        });

        routeControl.on('routingerror', () => {
            const dist = calculateDistance(
                customerPos[0], customerPos[1],
                navigatingTo.latitude, navigatingTo.longitude
            );
            onRouteSummary({ distance: dist, time: (dist / 30) * 60 });
            onRouteInstructions([]);
        });

        routeControl.addTo(map);
        routingRef.current = routeControl;

        const bounds = L.latLngBounds([
            customerPos,
            [navigatingTo.latitude, navigatingTo.longitude]
        ]);
        map.fitBounds(bounds, { padding: [60, 60], animate: true });

        return () => {
            if (routingRef.current) {
                try { map.removeControl(routingRef.current); } catch (e) { /* ignore */ }
                routingRef.current = null;
            }
        };
    }, [navigatingTo, customerPos, map, onRouteSummary, onRouteInstructions, routingRef]);

    return null;
}

// ─── VENDOR MARKERS LAYER (with clustering) ───
function VendorMarkers({ vendors, customerPos, onViewStore, onNavigate, highlightedIds }) {
    const map = useMap();
    const clusterRef = useRef(null);

    useEffect(() => {
        if (clusterRef.current) {
            map.removeLayer(clusterRef.current);
        }

        const clusterGroup = L.markerClusterGroup({
            maxClusterRadius: 50,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            disableClusteringAtZoom: 16
        });

        vendors.forEach(vendor => {
            if (vendor.latitude === null || vendor.latitude === undefined || vendor.longitude === null || vendor.longitude === undefined) return;

            const isHighlighted = highlightedIds.length === 0 || highlightedIds.includes(vendor.id);
            const vendorImage = vendor.image || vendor.store_image || vendor.shop_image;
            const icon = createStoreIcon(highlightedIds.length > 0 && isHighlighted, vendorImage);

            const marker = L.marker([vendor.latitude, vendor.longitude], { icon });

            if (highlightedIds.length > 0 && !isHighlighted) {
                marker.setOpacity(0.3);
            }

            // Create Popup Content
            let distStr = '';
            if (customerPos) {
                const dist = calculateDistance(customerPos[0], customerPos[1], vendor.latitude, vendor.longitude);
                distStr = formatDistance(dist);
            }

            const popupDiv = document.createElement('div');
            popupDiv.className = 'store-popup-content';
            popupDiv.innerHTML = `
                <div class="popup-header">
                    <h3 class="popup-title">${vendor.business_name || vendor.shopName || 'Store'}</h3>
                    <span class="popup-category">${vendor.category || 'General'}</span>
                </div>
                ${distStr ? `<div class="popup-distance">📍 ${distStr} away</div>` : ''}
                <div class="popup-actions">
                    <button class="popup-btn popup-btn-view" data-action="view">View Store</button>
                    ${customerPos ? `<button class="popup-btn popup-btn-nav" data-action="navigate">Navigate</button>` : ''}
                </div>
            `;

            popupDiv.addEventListener('click', (e) => {
                const target = e.target.closest('button');
                if (!target) return;
                if (target.dataset.action === 'view') {
                    onViewStore(vendor.id);
                } else if (target.dataset.action === 'navigate') {
                    onNavigate(vendor.id);
                }
            });

            marker.bindPopup(popupDiv, {
                className: 'custom-leaflet-popup',
                minWidth: 200
            });

            clusterGroup.addLayer(marker);
        });

        map.addLayer(clusterGroup);
        clusterRef.current = clusterGroup;

        return () => {
            if (clusterRef.current) {
                map.removeLayer(clusterRef.current);
            }
        };
    }, [vendors, customerPos, highlightedIds, map, onViewStore, onNavigate]);

    return null;
}

// ─── MAIN COMPONENT ───
export default function CustomerMap() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const routingRef = useRef(null);

    // State
    const [customerPos, setCustomerPos] = useState(null);
    const [allVendors, setAllVendors] = useState([]);
    const [nearbyVendors, setNearbyVendors] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [locationError, setLocationError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [highlightedVendorIds, setHighlightedVendorIds] = useState([]);
    const [navigatingTo, setNavigatingTo] = useState(null);
    const [navError, setNavError] = useState('');
    const [watchId, setWatchId] = useState(null);
    const [mapReady, setMapReady] = useState(false);
    const [manualLocInput, setManualLocInput] = useState('');
    const [manualLocLoading, setManualLocLoading] = useState(false);

    // Default center (Hyderabad)
    const defaultCenter = [17.385, 78.4867];

    // ─── Get customer location + start live tracking ───
    useEffect(() => {
        if (!navigator.geolocation) {
            setLocationError('Geolocation not supported by your browser.');
            setLoading(false);
            return;
        }

        // Get initial position
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setCustomerPos([pos.coords.latitude, pos.coords.longitude]);
                setLoading(false);
            },
            (err) => {
                console.warn('Geolocation error:', err);
                const msg = err.code === 1
                    ? 'Location access denied. Please enter your address below to continue.'
                    : 'Unable to detect location. Enter your address below or try again.';
                setLocationError(msg);
                // Do NOT fall back to defaultCenter — let manual entry fill in customerPos.
                // We still need to stop loading so the map renders.
                setLoading(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );

        // Start continuous live tracking
        const id = navigator.geolocation.watchPosition(
            (pos) => {
                setCustomerPos([pos.coords.latitude, pos.coords.longitude]);
            },
            (err) => console.warn('Watch position error:', err),
            { enableHighAccuracy: true, maximumAge: 5000 }
        );
        setWatchId(id);

        return () => {
            navigator.geolocation.clearWatch(id);
        };
    }, []);

    // ─── Manual location: geocode customer address via Nominatim ───
    const handleManualLocation = async () => {
        const addr = manualLocInput.trim();
        if (!addr) return;
        setManualLocLoading(true);
        try {
            const encoded = encodeURIComponent(addr);
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1`,
                { headers: { 'Accept-Language': 'en' } }
            );
            const results = await res.json();
            if (results && results.length > 0) {
                const { lat, lon } = results[0];
                setCustomerPos([parseFloat(lat), parseFloat(lon)]);
                setLocationError('');   // clear the banner once location is found
            } else {
                setLocationError('Address not found. Try a more specific address (include city/state).');
            }
        } catch {
            setLocationError('Geocoding failed. Check your connection and try again.');
        } finally {
            setManualLocLoading(false);
        }
    };

    // Helper: safely parse a coordinate value (handles numbers, strings, null, undefined)
    const safeParseCoord = (val) => {
        if (val === null || val === undefined || val === '') return null;
        const num = Number(val);
        if (isNaN(num)) return null;
        return num;
    };

    // ─── Fetch vendors from BOTH collections and merge ───
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch from vendors_shops (primary)
                const vsSnap = await getDocs(collection(db, 'vendors_shops'));
                const vendorsShopsList = vsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
                console.log('[CustomerMap] vendors_shops raw count:', vendorsShopsList.length);
                vendorsShopsList.forEach(v => {
                    console.log(`  [vendors_shops] id=${v.id} name="${v.business_name || v.shopName}" lat=${v.latitude} lng=${v.longitude} (types: ${typeof v.latitude}, ${typeof v.longitude})`);
                });

                // Fetch from vendors (secondary / map collection)
                const vSnap = await getDocs(collection(db, 'vendors'));
                const vendorsList = vSnap.docs.map(d => ({ id: d.id, ...d.data() }));
                console.log('[CustomerMap] vendors raw count:', vendorsList.length);
                vendorsList.forEach(v => {
                    console.log(`  [vendors] id=${v.id} name="${v.shopName || v.business_name}" lat=${v.latitude} lng=${v.longitude} (types: ${typeof v.latitude}, ${typeof v.longitude})`);
                });

                // Merge: use vendors_shops as primary, fill gaps from vendors
                const mergedMap = new Map();

                // Add all from vendors_shops first
                vendorsShopsList.forEach(v => {
                    mergedMap.set(v.id, {
                        id: v.id,
                        business_name: v.business_name || v.shopName || '',
                        shopName: v.shopName || v.business_name || '',
                        category: v.category || '',
                        latitude: safeParseCoord(v.latitude),
                        longitude: safeParseCoord(v.longitude),
                        address: v.address || '',
                        store_image: v.store_image || v.image || '',
                        image: v.image || v.store_image || '',
                        vendor_id: v.vendor_id || v.vendorId || '',
                        contact_number: v.contact_number || '',
                        opening_hours: v.opening_hours || '',
                        store_description: v.store_description || '',
                        wait_time: v.wait_time || '',
                        price_level: v.price_level || '',
                    });
                });

                // Fill in from vendors collection (only if not already present or if lat/lng missing)
                vendorsList.forEach(v => {
                    const existing = mergedMap.get(v.id);
                    const parsedLat = safeParseCoord(v.latitude);
                    const parsedLng = safeParseCoord(v.longitude);

                    if (!existing) {
                        // New entry from vendors collection
                        mergedMap.set(v.id, {
                            id: v.id,
                            business_name: v.shopName || v.business_name || '',
                            shopName: v.shopName || '',
                            category: v.category || '',
                            latitude: parsedLat,
                            longitude: parsedLng,
                            address: v.address || '',
                            store_image: v.image || '',
                            image: v.image || '',
                            vendor_id: v.vendorId || v.vendor_id || '',
                        });
                    } else if (existing.latitude === null || existing.longitude === null) {
                        // Patch missing coordinates
                        if (parsedLat !== null && parsedLng !== null) {
                            existing.latitude = parsedLat;
                            existing.longitude = parsedLng;
                        }
                    }
                });

                const merged = Array.from(mergedMap.values());



                const withCoords = merged.filter(v => v.latitude !== null && v.longitude !== null);
                console.log(`[CustomerMap] Merged total: ${merged.length}, with valid coords: ${withCoords.length}`);
                withCoords.forEach(v => {
                    console.log(`  [VALID] "${v.business_name || v.shopName}" → [${v.latitude}, ${v.longitude}]`);
                });
                setAllVendors(merged);

                // Fetch products for search
                const pSnap = await getDocs(collection(db, 'shop_products'));
                setProducts(pSnap.docs.map(d => ({ id: d.id, ...d.data() })));
            } catch (err) {
                console.error('Error fetching map data:', err);
            }
        };
        fetchData();
    }, []);

    // ─── Filter vendors: show ALL with valid coords, but mark nearby ones ───
    useEffect(() => {
        if (!customerPos || allVendors.length === 0) {
            setNearbyVendors([]);
            return;
        }

        // Include ALL vendors with valid coordinates
        const withCoords = allVendors.filter(v => v.latitude !== null && v.longitude !== null);

        // Enrich each with distance
        const enriched = withCoords.map(v => {
            const dist = calculateDistance(customerPos[0], customerPos[1], v.latitude, v.longitude);
            return { ...v, _distance: dist, _isNearby: dist <= RADIUS_KM };
        });

        // Sort by distance (closest first)
        enriched.sort((a, b) => a._distance - b._distance);

        const nearbyCount = enriched.filter(v => v._isNearby).length;
        console.log(`[CustomerMap] Customer at: [${customerPos[0]}, ${customerPos[1]}]`);
        console.log(`[CustomerMap] Total vendors with coords: ${enriched.length}, within ${RADIUS_KM}km: ${nearbyCount}`);
        enriched.forEach(v => {
            console.log(`  ${v._isNearby ? '✅' : '⚪'} "${v.business_name || v.shopName}" — ${v._distance.toFixed(1)} km [${v.latitude}, ${v.longitude}]`);
        });

        setNearbyVendors(enriched);
    }, [customerPos, allVendors]);

    // ─── Auto-navigate if ?navigate=STORE_ID is in URL ───
    useEffect(() => {
        const navStoreId = searchParams.get('navigate');
        if (!navStoreId || !customerPos) return;

        // Search ALL vendors (not just nearbyVendors) so stores outside radius can still be navigated to
        const allWithCoords = allVendors.length > 0 ? allVendors : [];
        const vendor =
            allWithCoords.find(v => v.id === navStoreId) ||
            nearbyVendors.find(v => v.id === navStoreId);

        if (vendor) {
            handleGetDirections(vendor);
        }
    }, [searchParams, nearbyVendors, allVendors, customerPos]);

    // ─── Search handler ───
    useEffect(() => {
        if (!searchQuery.trim()) {
            setHighlightedVendorIds([]);
            return;
        }

        const q = searchQuery.toLowerCase();

        const directMatches = nearbyVendors
            .filter(v =>
                (v.business_name || v.shopName || '').toLowerCase().includes(q) ||
                (v.category || '').toLowerCase().includes(q)
            )
            .map(v => v.id);

        const productMatches = products
            .filter(p => (p.name || '').toLowerCase().includes(q))
            .map(p => p.shop_id)
            .filter(Boolean);

        const allMatches = [...new Set([...directMatches, ...productMatches])];
        setHighlightedVendorIds(allMatches);
    }, [searchQuery, nearbyVendors, products]);



    // ─── GET DIRECTIONS ───
    const handleGetDirections = useCallback((vendor) => {
        const target = vendor;
        if (!target) return;

        // Validate that the store has real coordinates
        const storeLat = target.latitude !== null && target.latitude !== undefined ? Number(target.latitude) : NaN;
        const storeLng = target.longitude !== null && target.longitude !== undefined ? Number(target.longitude) : NaN;

        if (isNaN(storeLat) || isNaN(storeLng) || storeLat === 0 && storeLng === 0) {
            setNavError(`⚠️ Cannot navigate to "${target.business_name || target.shopName || 'this store'}" — store location not set yet.`);
            setTimeout(() => setNavError(''), 5000);
            return;
        }

        if (!customerPos) {
            setNavError('⚠️ Your location is not available yet. Please wait.');
            setTimeout(() => setNavError(''), 4000);
            return;
        }

        setNavError('');
        // Navigate to new Full-Screen Driving mode
        navigate(`/customer/navigate/${target.id}`);
    }, [customerPos, navigate]);


    const getStepIcon = (type, modifier) => {
        if (!type) return 'straight';
        const t = type.toLowerCase();
        const m = (modifier || '').toLowerCase();
        if (t === 'destination' || t === 'waypoint reached') return 'location_on';
        if (t === 'depart' || t === 'head') return 'navigation';
        if (t === 'arrive') return 'location_on';
        if (t.includes('roundabout') || t.includes('rotary')) return 'roundabout_right';
        if (t === 'turn') {
            if (m.includes('sharp right')) return 'turn_sharp_right';
            if (m.includes('sharp left')) return 'turn_sharp_left';
            if (m.includes('slight right')) return 'turn_slight_right';
            if (m.includes('slight left')) return 'turn_slight_left';
            if (m.includes('right')) return 'turn_right';
            if (m.includes('left')) return 'turn_left';
            if (m.includes('uturn')) return 'u_turn_left';
        }
        if (t === 'merge') {
            if (m.includes('right')) return 'merge_type';
            if (m.includes('left')) return 'merge_type';
        }
        if (t === 'fork') {
            if (m.includes('right')) return 'fork_right';
            return 'fork_left';
        }
        if (t === 'continue' || t === 'new name') return 'straight';
        return 'straight';
    };

    // ─── Format step distance ───
    const formatStepDist = (meters) => {
        if (!meters && meters !== 0) return '';
        if (meters < 1000) return `${Math.round(meters)} m`;
        return `${(meters / 1000).toFixed(1)} km`;
    };

    const recenterMap = () => {
        if (!navigator.geolocation) return;
        navigator.geolocation.getCurrentPosition(
            (pos) => setCustomerPos([pos.coords.latitude, pos.coords.longitude]),
            () => { },
            { enableHighAccuracy: true }
        );
    };

    // Get distance for selected vendor
    const getVendorDistance = (vendor) => {
        if (!customerPos || !vendor?.latitude || !vendor?.longitude) return null;
        return calculateDistance(customerPos[0], customerPos[1], vendor.latitude, vendor.longitude);
    };

    return (
        <div className="customer-map-page">
            {/* Loading Overlay */}
            {loading && (
                <div className="map-loading-overlay">
                    <div className="map-loading-spinner" />
                    <span className="map-loading-text">Detecting your location...</span>
                </div>
            )}

            {/* Manual location banner — shown when geolocation is denied */}
            {!loading && locationError && (
                <div className="map-manual-loc-banner">
                    <div className="map-manual-loc-header">
                        <span className="material-icons-outlined">location_off</span>
                        <span>{locationError}</span>
                    </div>
                    <div className="map-manual-loc-row">
                        <input
                            className="map-manual-loc-input"
                            type="text"
                            placeholder="Enter your address (e.g. Jubilee Hills, Hyderabad)"
                            value={manualLocInput}
                            onChange={(e) => setManualLocInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleManualLocation()}
                        />
                        <button
                            className="map-manual-loc-btn"
                            onClick={handleManualLocation}
                            disabled={manualLocLoading || !manualLocInput.trim()}
                        >
                            {manualLocLoading
                                ? <span className="map-manual-loc-spinner" />
                                : <span className="material-icons-outlined">my_location</span>
                            }
                            {manualLocLoading ? 'Locating…' : 'Set Location'}
                        </button>
                    </div>
                </div>
            )}

            {/* Search Bar */}
            <div className="map-search-bar">
                <span className="material-icons search-icon">search</span>
                <input
                    type="text"
                    placeholder="Search stores or products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                    <button className="map-search-clear" onClick={() => setSearchQuery('')}>
                        <span className="material-icons">close</span>
                    </button>
                )}
            </div>

            {/* Search Results Badge */}
            {searchQuery && highlightedVendorIds.length > 0 && (
                <div className="map-search-results-badge">
                    <span className="material-icons">storefront</span>
                    {highlightedVendorIds.length} store{highlightedVendorIds.length > 1 ? 's' : ''} found
                </div>
            )}

            {/* Nearby stores count badge */}
            {!searchQuery && nearbyVendors.length > 0 && !loading && (
                <div className="map-nearby-badge">
                    <span className="material-icons">location_on</span>
                    {nearbyVendors.length} store{nearbyVendors.length > 1 ? 's' : ''} nearby
                </div>
            )}

            {/* Location Error Toast */}
            {locationError && (
                <div className="map-error-toast">
                    <span className="material-icons">location_off</span>
                    {locationError}
                </div>
            )}

            {/* Nav Coordinate Error Toast */}
            {navError && (
                <div className="map-error-toast nav-error-toast">
                    <span className="material-icons">warning</span>
                    {navError}
                </div>
            )}

            {/* My Location Button */}
            <button className="my-location-btn" onClick={recenterMap} title="My Location">
                <span className="material-icons">my_location</span>
            </button>

            {/* The Map */}
            <MapContainer
                center={customerPos || defaultCenter}
                zoom={14}
                zoomControl={false}
                style={{ height: '100%', width: '100%' }}
                whenReady={() => setMapReady(true)}
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {/* Customer Location Marker */}
                {customerPos && (
                    <Marker position={customerPos} icon={createCustomerIcon()}>
                        <Popup>
                            <div style={{ textAlign: 'center', padding: '4px 8px' }}>
                                <strong style={{ color: '#2196F3' }}>📍 You are here</strong>
                            </div>
                        </Popup>
                    </Marker>
                )}

                {/* Vendor Markers (clustered) */}
                {mapReady && (
                    <VendorMarkers
                        vendors={nearbyVendors}
                        customerPos={customerPos}
                        onViewStore={(id) => navigate(`/customer/store/${id}`)}
                        onNavigate={(id) => navigate(`/customer/navigate/${id}`)}
                        highlightedIds={highlightedVendorIds}
                    />
                )}

                {/* Map Controller (routing + recentering) */}
                <MapController
                    customerPos={customerPos}
                    navigatingTo={navigatingTo}
                    onRouteSummary={null}
                    onRouteInstructions={null}
                    routingRef={routingRef}
                />
            </MapContainer>

            {/* ─── NAVIGATION BOTTOM PANEL ─── */}
            {navigatingTo && (
                <div className="nav-panel">
                    <div className="nav-panel-header">
                        <div className="nav-panel-title">
                            <div className="nav-icon">
                                <span className="material-icons">navigation</span>
                            </div>
                            <div>
                                <p className="nav-panel-store-name">
                                    {navigatingTo.business_name || navigatingTo.shopName || 'Store'}
                                </p>
                                <p className="nav-panel-category">
                                    {navigatingTo.category || 'General'}
                                </p>
                            </div>
                        </div>
                        <button className="nav-exit-btn" onClick={handleExitNavigation} title="Exit Navigation">
                            <span className="material-icons">close</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
