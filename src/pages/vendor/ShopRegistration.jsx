import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, addDoc, doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { compressImageToBase64 } from '../../utils/imageUtils';
import MapPicker from '../../components/MapPicker';
import './ShopRegistration.css';
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 5;

export default function ShopRegistration() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const fileInputRef = useRef(null);

    // Edit mode: ?edit=STORE_ID
    const editId = searchParams.get('edit') || null;
    const isEditMode = Boolean(editId);

    const [fetchLoading, setFetchLoading] = useState(isEditMode); // show spinner until prefill done

    const [loading, setLoading] = useState(false);
    const [detecting, setDetecting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [compressing, setCompressing] = useState(false);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [imageError, setImageError] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [imageUrl, setImageUrl] = useState('');
    const [urlLoading, setUrlLoading] = useState(false);
    const [uploadSource, setUploadSource] = useState('');  // 'file'|'paste'|'url'|'drag'

    // Address geocoding states
    const [geocoding, setGeocoding] = useState(false);
    const [geocodeStatus, setGeocodeStatus] = useState('idle'); // 'idle'|'geocoding'|'success'|'error'
    const [addressSource, setAddressSource] = useState('');    // 'auto'|'manual'
    const geocodeTimerRef = useRef(null);

    // ─── Pre-fill form in edit mode ───
    useEffect(() => {
        if (!editId) return;
        const loadShop = async () => {
            setFetchLoading(true);
            try {
                const snap = await getDoc(doc(db, 'vendors_shops', editId));
                if (!snap.exists()) {
                    setError('Store not found. It may have been deleted.');
                    setFetchLoading(false);
                    return;
                }
                const d = snap.data();
                setFormData({
                    business_name: d.business_name || '',
                    category: d.category || '',
                    address: d.address || '',
                    city: d.city || '',
                    latitude: d.latitude ?? null,
                    longitude: d.longitude ?? null,
                    contact_number: d.contact_number || '',
                    opening_hours: d.opening_hours || '',
                    image: d.image || d.store_image || '',
                    banner_image: d.banner_image || d.store_image || '',
                    store_description: d.store_description || '',
                    wait_time: d.wait_time || '~5 mins',
                    price_level: d.price_level || '₹',
                });
                // Restore image preview from stored base64/URL
                if (d.image || d.store_image) {
                    setImagePreview(d.image || d.store_image);
                    setUploadSource('file');
                }
                // Mark coords as already resolved so geocoding debounce doesn't wipe them
                if (d.latitude != null && d.longitude != null) {
                    setAddressSource('auto');
                    setGeocodeStatus('success');
                }
            } catch (err) {
                console.error('Failed to load shop for editing:', err);
                setError('Failed to load store data. Please try again.');
            } finally {
                setFetchLoading(false);
            }
        };
        loadShop();
    }, [editId]);

    const [formData, setFormData] = useState({
        business_name: '',
        category: '',
        address: '',
        city: '',
        latitude: null,
        longitude: null,
        contact_number: '',
        opening_hours: '',
        image: '',
        banner_image: '',
        store_description: '',
        wait_time: '~5 mins',
        price_level: '₹'
    });

    const categories = [
        'Groceries', 'Food', 'Pet Food',
        'Baby Products', 'Utensils', 'Lab Equipment'
    ];

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleImageSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        applyImageFile(file, 'file');
    };

    const handleRemoveImage = () => {
        setImageFile(null);
        setImagePreview(null);
        setUploadSource('');
        setImageUrl('');
        setFormData(prev => ({ ...prev, image: '', banner_image: '' }));
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    // ─── Apply a File/Blob to state ───
    const applyImageFile = useCallback((file, source = 'file') => {
        setImageError('');
        if (!ALLOWED_TYPES.includes(file.type)) {
            setImageError('Only JPG, JPEG, PNG, or WEBP images are allowed.');
            return;
        }
        if (file.size > MAX_SIZE_MB * 1024 * 1024) {
            setImageError(`Image must be less than ${MAX_SIZE_MB}MB.`);
            return;
        }
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        setUploadSource(source);
    }, []);

    // ─── Drag & Drop ───
    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) applyImageFile(file, 'drag');
    }, [applyImageFile]);

    // ─── Clipboard paste (Ctrl+V) ───
    useEffect(() => {
        const handlePaste = (e) => {
            if (imagePreview) return; // already has image
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.type.startsWith('image/')) {
                    const blob = item.getAsFile();
                    if (blob) {
                        applyImageFile(blob, 'paste');
                        break;
                    }
                }
            }
        };
        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [imagePreview, applyImageFile]);

    // ─── Load image from URL ───


    const handleLoadUrl = async () => {
        const url = imageUrl.trim();
        if (!url) return;
        setImageError('');
        setUrlLoading(true);
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error('Could not fetch image.');
            const blob = await res.blob();
            // Accept any image type from URL
            const imageBlob = blob.type.startsWith('image/')
                ? blob
                : new Blob([blob], { type: 'image/jpeg' });
            applyImageFile(imageBlob, 'url');
        } catch (err) {
            setImageError('Failed to load image from URL. Check the URL and try again.');
        } finally {
            setUrlLoading(false);
        }
    };

    const handleAutoDetect = () => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser.');
            return;
        }
        setDetecting(true);
        setError('');
        setGeocodeStatus('idle');

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
                    );
                    const data = await response.json();
                    if (data && data.display_name) {
                        let cityDetected = data.address.city ||
                            data.address.town || data.address.village ||
                            data.address.suburb || '';
                        setFormData(prev => ({
                            ...prev,
                            address: data.display_name,
                            city: cityDetected,
                            latitude,
                            longitude
                        }));
                        setAddressSource('auto');
                        setGeocodeStatus('success');
                    } else {
                        setFormData(prev => ({ ...prev, latitude, longitude }));
                        setAddressSource('auto');
                        setGeocodeStatus('success');
                        setError('Location detected, but address lookup failed. Please enter manually.');
                    }
                } catch (err) {
                    setFormData(prev => ({ ...prev, latitude, longitude }));
                    setAddressSource('auto');
                    setGeocodeStatus('success');
                    setError('Unable to convert location. Coordinates saved; enter address manually.');
                } finally {
                    setDetecting(false);
                }
            },
            (err) => {
                setDetecting(false);
                setGeocodeStatus('idle');
                setError(err.code === 1
                    ? 'Location access denied. Please enter the address manually.'
                    : 'Unable to detect location. Please enter your address manually.'
                );
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!user?.uid) {
            setError('Authentication error. Please log out and log in again.');
            return;
        }

        // Require valid coordinates — set by Auto Detect OR manual address geocoding
        if (formData.latitude === null || formData.longitude === null) {
            if (geocodeStatus === 'geocoding') {
                setError('Location is still being looked up. Please wait a moment and try again.');
            } else if (geocodeStatus === 'error') {
                setError('Could not find coordinates for this address. Try using "Auto Detect" or enter a more specific address.');
            } else {
                setError('Store location is required. Enter a full address (auto-geocoding will run) or click "Auto Detect".');
            }
            return;
        }

        setLoading(true);

        try {
            let imageBase64 = formData.image;

            // Compress and convert image to base64 (stored free in Firestore)
            if (imageFile) {
                setCompressing(true);
                try {
                    imageBase64 = await compressImageToBase64(imageFile);
                } catch (compressErr) {
                    console.error('Image compression error:', compressErr);
                    setError('Image processing failed. Please try a different image.');
                    setLoading(false);
                    setCompressing(false);
                    return;
                } finally {
                    setCompressing(false);
                }
            }

            const shopData = {
                ...formData,
                image: imageBase64,
                banner_image: imageBase64, // Fallback to same image if no separate upload
                vendor_id: user.uid,
            };

            // Map data shared across both collections
            const mapData = {
                shopName: formData.business_name,
                category: formData.category,
                latitude: formData.latitude,
                longitude: formData.longitude,
                address: formData.address,
                image: imageBase64,
                vendorId: user.uid,
            };

            if (isEditMode) {
                // ── UPDATE existing store ──
                console.log('Updating shop in Firestore...', editId);
                await updateDoc(doc(db, 'vendors_shops', editId), {
                    ...shopData,
                    updated_at: serverTimestamp(),
                });
                // Sync the vendors/map collection (setDoc merges)
                await setDoc(doc(db, 'vendors', editId), {
                    ...mapData,
                    updatedAt: serverTimestamp(),
                }, { merge: true });
                console.log('Shop updated successfully.');
            } else {
                // ── CREATE new store ──
                console.log('Saving shop to Firestore...');
                const docRef = await addDoc(collection(db, 'vendors_shops'), {
                    ...shopData,
                    created_at: serverTimestamp(),
                });
                console.log('Shop saved successfully with ID:', docRef.id);

                // Also write to vendors collection for the customer map system
                await setDoc(doc(db, 'vendors', docRef.id), {
                    ...mapData,
                    createdAt: serverTimestamp(),
                    products: [],
                });
                console.log('Vendor map data saved to vendors collection.');
            }

            setSuccess(true);
            setTimeout(() => navigate('/vendor'), 2000);
        } catch (err) {
            console.error('Firestore write error:', err.code, err.message);
            setError(`Save failed: ${err.message || err.code || 'Unknown error'}`);
        } finally {
            setLoading(false);
        }
    };

    const getButtonLabel = () => {
        if (compressing) return 'Compressing image…';
        if (loading) return isEditMode ? 'Updating Store…' : 'Saving Details…';
        return isEditMode ? 'Update Shop Details' : 'Save Shop Details';
    };

    return (
        <motion.div
            className="shop-reg-page"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
        >
            <div className="shop-reg-container">
                {fetchLoading ? (
                    <div className="shop-fetch-loading">
                        <div className="shop-fetch-spinner" />
                        <span>Loading store details…</span>
                    </div>
                ) : (
                    <>
                        <header className="shop-reg-header">
                            <button className="back-btn" onClick={() => navigate('/vendor')}>
                                <span className="material-icons-outlined">arrow_back</span>
                            </button>
                            <div>
                                <h1>{isEditMode ? 'Edit Shop Details' : 'Add Shop Details'}</h1>
                                <p>{isEditMode ? 'Update your business profile and location' : 'Setup your business profile and location'}</p>
                            </div>
                        </header>

                        <form onSubmit={handleSubmit} className="shop-reg-form">
                            <div className="form-grid">

                                {/* Store Image Upload */}
                                <div className="form-group full">
                                    <label>Store Image</label>
                                    {!imagePreview ? (
                                        <div
                                            className={`img-upload-zone${isDragging ? ' drag-over' : ''}`}
                                            onClick={() => fileInputRef.current?.click()}
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onDrop={handleDrop}
                                        >
                                            <span className="material-icons-outlined upload-icon">
                                                {isDragging ? 'file_download' : 'add_photo_alternate'}
                                            </span>
                                            <p className="upload-label">
                                                {isDragging ? 'Drop image here' : 'Click, drag & drop, or paste an image'}
                                            </p>
                                            <p className="upload-hint">JPG, JPEG, PNG or WEBP · Max 5MB · or use Ctrl+V to paste</p>
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/jpeg,image/jpg,image/png,image/webp"
                                                onChange={handleImageSelect}
                                                style={{ display: 'none' }}
                                            />
                                        </div>
                                    ) : (
                                        <div className="img-preview-wrap">
                                            <img src={imagePreview} alt="Store preview" className="img-preview" />
                                            {uploadSource && (
                                                <span className="img-source-badge">
                                                    {uploadSource === 'paste' && '📋 Pasted'}
                                                    {uploadSource === 'url' && '🔗 From URL'}
                                                    {uploadSource === 'drag' && '📂 Dropped'}
                                                    {uploadSource === 'file' && '📁 Uploaded'}
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                className="img-remove-btn"
                                                onClick={handleRemoveImage}
                                            >
                                                <span className="material-icons-outlined">close</span>
                                                Change Image
                                            </button>
                                        </div>
                                    )}

                                    {/* URL Input Row */}
                                    {!imagePreview && (
                                        <div className="img-url-row">
                                            <span className="material-icons-outlined img-url-icon">link</span>
                                            <input
                                                type="url"
                                                className="img-url-input"
                                                placeholder="Or paste an image URL: https://example.com/store.jpg"
                                                value={imageUrl}
                                                onChange={(e) => setImageUrl(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleLoadUrl())}
                                            />
                                            <button
                                                type="button"
                                                className={`img-url-btn${urlLoading ? ' loading' : ''}`}
                                                onClick={handleLoadUrl}
                                                disabled={urlLoading || !imageUrl.trim()}
                                            >
                                                {urlLoading ? (
                                                    <span className="img-url-spinner" />
                                                ) : (
                                                    <span className="material-icons-outlined">download</span>
                                                )}
                                                {urlLoading ? 'Loading…' : 'Load'}
                                            </button>
                                        </div>
                                    )}

                                    {imageError && <p className="img-error">{imageError}</p>}
                                </div>

                                <div className="form-group full">
                                    <label>Business Name</label>
                                    <input
                                        type="text"
                                        name="business_name"
                                        value={formData.business_name}
                                        onChange={handleChange}
                                        placeholder="Enter your business name"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Store Category</label>
                                    <select name="category" value={formData.category} onChange={handleChange} required>
                                        <option value="">Select a category</option>
                                        {categories.map(cat => (
                                            <option key={cat} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Contact Number</label>
                                    <input
                                        type="tel"
                                        name="contact_number"
                                        value={formData.contact_number}
                                        onChange={handleChange}
                                        placeholder="+91"
                                        required
                                    />
                                </div>

                                <div className="form-group full">
                                    <div className="label-row">
                                        <label>Store Location</label>
                                        <button
                                            type="button"
                                            className={`auto-detect-btn ${detecting ? 'detecting' : ''}`}
                                            onClick={handleAutoDetect}
                                            disabled={detecting}
                                        >
                                            <span className="material-icons-outlined">my_location</span>
                                            <span>{detecting ? 'Detecting location...' : 'Auto Detect'}</span>
                                        </button>
                                    </div>
                                    <MapPicker
                                        initialPosition={
                                            formData.latitude && formData.longitude
                                                ? { lat: formData.latitude, lng: formData.longitude }
                                                : null
                                        }
                                        onLocationSelect={(location) => {
                                            setFormData(prev => ({
                                                ...prev,
                                                latitude: location.lat,
                                                longitude: location.lng,
                                                address: location.address,
                                                city: location.city || prev.city
                                            }));
                                            setAddressSource('map');
                                            setGeocodeStatus('success');
                                            setError('');
                                        }}
                                    />
                                    <div className="address-input-wrap" style={{ marginTop: '16px' }}>
                                        <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500', color: 'var(--text-color)' }}>Detailed Store Address</label>
                                        <textarea
                                            name="address"
                                            value={formData.address}
                                            onChange={handleChange}
                                            placeholder="Verify or edit the picked address (e.g. add flat/building no.)"
                                            rows="2"
                                            required
                                            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)', resize: 'vertical' }}
                                        />
                                        {/* Geocode status badge — only show for manual entries */}
                                        {addressSource === 'manual' && formData.address.trim().length >= 8 && (
                                            <div className={`geocode-status geocode-status--${geocodeStatus}`} style={{ marginTop: '8px' }}>
                                                {geocodeStatus === 'geocoding' && (
                                                    <><span className="geocode-spinner" /> Locating on map…</>
                                                )}
                                                {geocodeStatus === 'success' && (
                                                    <><span className="material-icons-outlined">check_circle</span> Location found · {formData.latitude?.toFixed(4)}, {formData.longitude?.toFixed(4)}</>
                                                )}
                                                {geocodeStatus === 'error' && (
                                                    <><span className="material-icons-outlined">location_off</span> Address not found — try a more specific address or use Auto Detect</>
                                                )}
                                            </div>
                                        )}
                                        {/* Coords display when auto-detected or map-picked */}
                                        {(addressSource === 'auto' || addressSource === 'map') && formData.latitude && (
                                            <div className="geocode-status geocode-status--success" style={{ marginTop: '8px' }}>
                                                <span className="material-icons-outlined">my_location</span>
                                                GPS: {formData.latitude?.toFixed(4)}, {formData.longitude?.toFixed(4)}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label>City</label>
                                    <input
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        placeholder="Enter city"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Average Wait Time</label>
                                    <input
                                        type="text"
                                        name="wait_time"
                                        value={formData.wait_time}
                                        onChange={handleChange}
                                        placeholder="e.g. ~5 mins"
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Price Range</label>
                                    <select name="price_level" value={formData.price_level} onChange={handleChange} required>
                                        <option value="₹">₹ (Affordable)</option>
                                        <option value="₹₹">₹₹ (Moderate)</option>
                                        <option value="₹₹₹">₹₹₹ (Premium)</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Opening Hours</label>
                                    <input
                                        type="text"
                                        name="opening_hours"
                                        value={formData.opening_hours}
                                        onChange={handleChange}
                                        placeholder="e.g. 9:00 AM - 8:00 PM"
                                        required
                                    />
                                </div>

                                <div className="form-group full">
                                    <label>Store Description (Optional)</label>
                                    <textarea
                                        name="store_description"
                                        value={formData.store_description}
                                        onChange={handleChange}
                                        placeholder="Tell customers about your shop..."
                                        rows="3"
                                    />
                                </div>
                            </div>

                            <AnimatePresence>
                                {error && (
                                    <motion.div
                                        className="form-error"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                    >
                                        {error}
                                    </motion.div>
                                )}
                                {success && (
                                    <motion.div
                                        className="form-success"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                    >
                                        ✅ {isEditMode ? 'Shop updated successfully!' : 'Shop details saved successfully!'}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <button
                                type="submit"
                                className="submit-btn"
                                disabled={loading || success}
                            >
                                {getButtonLabel()}
                            </button>
                        </form>
                    </>
                )}
            </div>
        </motion.div>
    );
}
