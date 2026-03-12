import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapPicker.css';

// Fix Leaflet's default icon path issues
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl,
    iconUrl,
    shadowUrl,
});

// Component to handle clicks on the map to place a marker
function LocationMarker({ position, setPosition, setAddress }) {
    const map = useMapEvents({
        click(e) {
            const { lat, lng } = e.latlng;
            setPosition([lat, lng]);
            reverseGeocode(lat, lng, setAddress);
        },
    });

    useEffect(() => {
        if (position) {
            map.flyTo(position, map.getZoom());
        }
    }, [position, map]);

    const reverseGeocode = async (lat, lng, setAddressCallback) => {
        try {
            // zoom=18 gives building/street level detail
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=18&addressdetails=1`
            );
            const data = await response.json();
            if (data && data.display_name) {
                setAddressCallback(data.display_name, data.address, lat, lng);
            }
        } catch (error) {
            console.error("Reverse geocoding failed", error);
        }
    };

    return position === null ? null : (
        <Marker
            position={position}
            draggable={true}
            eventHandlers={{
                dragend: (e) => {
                    const marker = e.target;
                    const pos = marker.getLatLng();
                    setPosition([pos.lat, pos.lng]);
                    reverseGeocode(pos.lat, pos.lng, setAddress);
                },
            }}
        />
    );
}

export default function MapPicker({ initialPosition, onLocationSelect }) {
    const [position, setPosition] = useState(initialPosition || null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);

    // Default center (e.g., India or user's general area)
    const defaultCenter = [20.5937, 78.9629];

    useEffect(() => {
        if (initialPosition && initialPosition.lat && initialPosition.lng) {
            setPosition([initialPosition.lat, initialPosition.lng]);
        }
    }, [initialPosition?.lat, initialPosition?.lng]);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;

        setIsSearching(true);
        try {
            const encoded = encodeURIComponent(searchQuery);
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1&addressdetails=1`,
                { headers: { 'Accept-Language': 'en', 'User-Agent': 'Cerquita-App/1.0' } }
            );
            const results = await res.json();

            if (results && results.length > 0) {
                const { lat, lon, display_name, address } = results[0];
                const newPos = [parseFloat(lat), parseFloat(lon)];
                setPosition(newPos);
                onLocationSelect({
                    lat: parseFloat(lat),
                    lng: parseFloat(lon),
                    address: display_name,
                    city: address?.city || address?.town || address?.village || address?.suburb || ''
                });
            } else {
                alert("Location not found. Please try a different search term.");
            }
        } catch (err) {
            console.error("Geocoding failed", err);
            alert("Error searching for location.");
        } finally {
            setIsSearching(false);
        }
    };

    const handleAddressSet = (displayName, addressDetails, lat, lng) => {
        onLocationSelect({
            lat: lat,
            lng: lng,
            address: displayName,
            city: addressDetails?.city || addressDetails?.town || addressDetails?.village || addressDetails?.suburb || ''
        });
    };

    return (
        <div className="map-picker-container">
            <div className="map-picker-search">
                <input
                    type="text"
                    placeholder="Search for an area, street, or city..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
                />
                <button type="button" onClick={handleSearch} disabled={isSearching}>
                    {isSearching ? 'Searching...' : 'Search'}
                </button>
            </div>
            <div className="map-wrapper">
                <MapContainer
                    center={position || defaultCenter}
                    zoom={position ? 15 : 5}
                    scrollWheelZoom={true}
                    style={{ height: '300px', width: '100%', borderRadius: '8px', zIndex: 1 }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        maxZoom={20}
                    />
                    <LocationMarker
                        position={position}
                        setPosition={setPosition}
                        setAddress={handleAddressSet}
                    />
                </MapContainer>
            </div>
            <p className="map-hint">Click on the map or drag the marker to set your exact store location.</p>
        </div>
    );
}
