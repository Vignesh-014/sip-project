import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { categories } from '../../data/mockData';
import './AddEditProduct.css';

export default function AddEditProduct() {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        name: '', price: '', originalPrice: '', category: '', description: '', stockQty: '', unit: 'piece'
    });
    const [imagePreview, setImagePreview] = useState(null);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleChange = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setSaving(true);
        setTimeout(() => {
            setSaving(false);
            setSuccess(true);
            setTimeout(() => navigate('/vendor/products'), 1500);
        }, 1500);
    };

    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, ease: "easeOut" }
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
                        exit={{ opacity: 0, scale: 0.8 }}
                    >
                        <div className="success-lottie-mock">
                            <div className="check-ring">
                                <span className="icon">check</span>
                            </div>
                        </div>
                        <h2 className="success-text">Product Added!</h2>
                        <p className="success-subtext">Redirecting to inventory...</p>
                    </motion.div>
                ) : (
                    <motion.div
                        key="form"
                        className="ap-container"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        <div className="ap-header">
                            <button className="back-btn" onClick={() => navigate(-1)}>
                                <span className="icon">arrow_back</span>
                            </button>
                            <h1 className="ap-title">List New Product</h1>
                        </div>

                        <form className="ap-form" onSubmit={handleSubmit}>
                            {/* Image Section */}
                            <div className="ap-section">
                                <label className="ap-image-box">
                                    {imagePreview ? (
                                        <img src={imagePreview} alt="Preview" className="ap-preview-img" />
                                    ) : (
                                        <div className="ap-image-placeholder">
                                            <div className="icon-circle">
                                                <span className="icon">add_a_photo</span>
                                            </div>
                                            <span>Upload Product Photo</span>
                                            <p>Recommended: 800x800px</p>
                                        </div>
                                    )}
                                    <input type="file" accept="image/*" onChange={handleImageUpload} hidden />
                                </label>
                            </div>

                            {/* Details Section */}
                            <div className="ap-section">
                                <h3 className="section-title">Product Details</h3>
                                <div className="ap-field">
                                    <label>Product Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Alphonso Mangoes"
                                        value={form.name}
                                        onChange={e => handleChange('name', e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="ap-grid-2">
                                    <div className="ap-field">
                                        <label>Category</label>
                                        <select
                                            value={form.category}
                                            onChange={e => handleChange('category', e.target.value)}
                                            required
                                        >
                                            <option value="">Select</option>
                                            {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                                        </select>
                                    </div>
                                    <div className="ap-field">
                                        <label>Unit</label>
                                        <select
                                            value={form.unit}
                                            onChange={e => handleChange('unit', e.target.value)}
                                        >
                                            {['piece', 'kg', 'dozen', 'pack', 'bottle'].map(u =>
                                                <option key={u} value={u}>{u}</option>
                                            )}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Pricing Section */}
                            <div className="ap-section">
                                <h3 className="section-title">Pricing & Stock</h3>
                                <div className="ap-grid-2">
                                    <div className="ap-field">
                                        <label>Selling Price (₹)</label>
                                        <input
                                            type="number"
                                            placeholder="0"
                                            value={form.price}
                                            onChange={e => handleChange('price', e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="ap-field">
                                        <label>Actual Price (MRP)</label>
                                        <input
                                            type="number"
                                            placeholder="0"
                                            value={form.originalPrice}
                                            onChange={e => handleChange('originalPrice', e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="ap-field">
                                    <label>Initial Stock Count</label>
                                    <input
                                        type="number"
                                        placeholder="Quantity in hand"
                                        value={form.stockQty}
                                        onChange={e => handleChange('stockQty', e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="ap-section">
                                <h3 className="section-title">Description</h3>
                                <div className="ap-field">
                                    <textarea
                                        placeholder="Tell customers about your product..."
                                        value={form.description}
                                        onChange={e => handleChange('description', e.target.value)}
                                        rows={4}
                                    />
                                </div>
                            </div>

                            <button type="submit" className={`ap-submit-btn ${saving ? 'loading' : ''}`} disabled={saving}>
                                {saving ? (
                                    <div className="loader-dots">
                                        <span></span><span></span><span></span>
                                    </div>
                                ) : (
                                    <>List Product</>
                                )}
                            </button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>
            <div className="ap-bottom-spacer" />
        </div>
    );
}
