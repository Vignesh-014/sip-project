import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { doc, setDoc, getDoc, collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { compressImageToBase64 } from '../../utils/imageUtils';
import './AddEditProduct.css';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 5;
const categories = ['Groceries', 'Food', 'Pet Food', 'Baby Products', 'Utensils', 'Lab Equipment'];

export default function AddEditProduct() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const shopIdFromUrl = searchParams.get('shopId');
    const fileInputRef = useRef(null);

    const [form, setForm] = useState({
        name: '',
        price: '',
        category: '',
        description: '',
        stockQty: '',
        image_url: ''
    });
    const [shops, setShops] = useState([]);
    const [selectedShopId, setSelectedShopId] = useState(shopIdFromUrl || '');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const [compressing, setCompressing] = useState(false);
    const [imagePreview, setImagePreview] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [imageError, setImageError] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [imageUrl, setImageUrl] = useState('');
    const [urlLoading, setUrlLoading] = useState(false);
    const [uploadSource, setUploadSource] = useState('');

    useEffect(() => {
        if (user?.uid) {
            fetchShops();
        }
    }, [user?.uid]);

    useEffect(() => {
        if (id) fetchProduct();
    }, [id]);

    const fetchShops = async () => {
        try {
            const q = query(collection(db, 'vendors_shops'), where('vendor_id', '==', user.uid));
            const snap = await getDocs(q);
            const shopList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setShops(shopList);
            if (!selectedShopId && shopList.length > 0) {
                // Do not auto-select, but you could if needed
            }
        } catch (err) {
            console.error('Error fetching shops:', err);
        }
    };

    const fetchProduct = async () => {
        setLoading(true);
        try {
            const docSnap = await getDoc(doc(db, 'shop_products', id));
            if (docSnap.exists()) {
                const data = docSnap.data();
                setForm({
                    name: data.name || '',
                    price: data.price || '',
                    category: data.category || '',
                    description: data.description || '',
                    stockQty: data.stock_quantity || '',
                    image_url: data.image || data.product_image || ''
                });
                if (data.image || data.product_image) setImagePreview(data.image || data.product_image);
                setSelectedShopId(data.shop_id);
            } else {
                setError('Product not found.');
            }
        } catch (err) {
            console.error('Error fetching product:', err);
            setError('Failed to load product details.');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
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
        setForm(prev => ({ ...prev, image_url: '' }));
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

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
            if (imagePreview) return;
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.type.startsWith('image/')) {
                    const blob = item.getAsFile();
                    if (blob) { applyImageFile(blob, 'paste'); break; }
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!selectedShopId) {
            setError('Please select a store before adding a product.');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setLoading(true);

        try {
            let imageBase64 = form.image_url;

            if (imageFile) {
                setCompressing(true);
                try {
                    imageBase64 = await compressImageToBase64(imageFile);
                } catch (compressErr) {
                    console.error('Image compression error:', compressErr);
                    setError('Image processing failed.');
                    setLoading(false);
                    return;
                } finally {
                    setCompressing(false);
                }
            }

            const productData = {
                name: form.name,
                price: parseFloat(form.price),
                category: form.category,
                description: form.description,
                stock_quantity: parseInt(form.stockQty),
                status: 'active',
                image: imageBase64,
                shop_id: selectedShopId,
                vendor_id: user.uid,
                updated_at: serverTimestamp(),
                created_at: id ? undefined : serverTimestamp()
            };

            if (id) {
                await setDoc(doc(db, 'shop_products', id), productData, { merge: true });
            } else {
                await addDoc(collection(db, 'shop_products'), productData);
            }

            setSuccess(true);
            setTimeout(() => navigate(`/vendor/products?shopId=${selectedShopId}`), 2000);
        } catch (err) {
            console.error('Firestore error:', err);
            setError(`Save failed: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="add-product-premium">
            <AnimatePresence mode="wait">
                {success ? (
                    <motion.div
                        key="success"
                        className="success-view"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <div className="check-ring">
                            <span className="material-icons-outlined">check</span>
                        </div>
                        <h2 className="success-text">Product Added successfully</h2>
                        <p className="success-subtext">Redirecting to inventory...</p>
                    </motion.div>
                ) : (
                    <motion.div
                        key="form"
                        className="ap-container"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                    >
                        <header className="ap-header">
                            <button className="back-btn" onClick={() => navigate(-1)}>
                                <span className="material-icons-outlined">arrow_back</span>
                            </button>
                            <div className="ap-header-text">
                                <h1 className="ap-title">Add Product</h1>
                                <p className="ap-subtitle">Add a new product to your store</p>
                            </div>
                        </header>

                        <form className="ap-form" onSubmit={handleSubmit}>
                            {/* STEP 1: STORE SELECTION */}
                            <div className="ap-section">
                                <div className="ap-field">
                                    <label>Select Store</label>
                                    <select
                                        value={selectedShopId}
                                        onChange={(e) => setSelectedShopId(e.target.value)}
                                        required
                                        className="ap-store-select"
                                    >
                                        <option value="">Select Store</option>
                                        {shops.map(shop => (
                                            <option key={shop.id} value={shop.id}>
                                                {shop.business_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* STEP 2: PRODUCT FORM */}
                            <div className="ap-section">
                                <div className="ap-field">
                                    <label>Product Name</label>
                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="e.g. Handmade Bamboo Basket"
                                        value={form.name}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="ap-field">
                                    <label>Category</label>
                                    <select
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>

                                <div className="ap-field">
                                    <label>Price (₹)</label>
                                    <input
                                        type="number"
                                        name="price"
                                        placeholder="₹0.00"
                                        value={form.price}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            {/* PRODUCT IMAGE */}
                            <div className="ap-section">
                                <div className="ap-field">
                                    <label>Upload Product Image</label>
                                    <div className="image-upload-wrapper">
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
                                                <p className="upload-hint">PNG, JPG, JPEG · Max 5MB · or use Ctrl+V to paste</p>
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleImageSelect}
                                                    style={{ display: 'none' }}
                                                />
                                            </div>
                                        ) : (
                                            <div className="img-preview-wrap">
                                                <img src={imagePreview} alt="Preview" className="img-preview" />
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
                                                    placeholder="Or paste an image URL: https://example.com/product.jpg"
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
                                </div>
                            </div>

                            {/* STOCK */}
                            <div className="ap-section">
                                <div className="ap-field">
                                    <label>Initially Available Stock</label>
                                    <input
                                        type="number"
                                        name="stockQty"
                                        placeholder="Quantity in units"
                                        value={form.stockQty}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            {/* DESCRIPTION */}
                            <div className="ap-section">
                                <div className="ap-field">
                                    <label>Description</label>
                                    <textarea
                                        name="description"
                                        placeholder="Describe the product quality and details..."
                                        value={form.description}
                                        onChange={handleChange}
                                        rows={4}
                                        required
                                    />
                                </div>
                            </div>

                            {error && <div className="form-error-msg">{error}</div>}

                            <button
                                type="submit"
                                className="ap-submit-btn dark"
                                disabled={loading || compressing}
                            >
                                {compressing ? 'Processing Image...' : (loading ? 'Saving Product...' : 'Add Product')}
                            </button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
