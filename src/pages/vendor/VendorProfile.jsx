import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import './VendorProfile.css';

export default function VendorProfile() {
    const { user } = useAuth();
    const [form, setForm] = useState({
        name: '',
        owner: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        hours: '',
        description: ''
    });
    const [shopId, setShopId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchStoreData = async () => {
            if (!user?.uid) return;

            try {
                // Fetch the shop document for this vendor
                const q = query(collection(db, 'vendors_shops'), where('vendor_id', '==', user.uid));
                const querySnapshot = await getDocs(q);

                if (!querySnapshot.empty) {
                    const shopDoc = querySnapshot.docs[0];
                    setShopId(shopDoc.id);
                    const data = shopDoc.data();

                    setForm({
                        name: data.business_name || '',
                        owner: user.displayName || user.email?.split('@')[0] || '',
                        phone: data.contact_number || '',
                        email: user.email || '',
                        address: data.address || '',
                        city: data.city || '',
                        hours: data.opening_hours || '',
                        description: data.store_description || ''
                    });
                } else {
                    // Fallback to auth data if no shop exists yet
                    setForm(prev => ({
                        ...prev,
                        owner: user.displayName || user.email?.split('@')[0] || '',
                        email: user.email || ''
                    }));
                }
            } catch (err) {
                console.error("Error fetching store data:", err);
                setError("Failed to load store data.");
            } finally {
                setLoading(false);
            }
        };

        fetchStoreData();
    }, [user]);

    const handleSave = async () => {
        if (!shopId) {
            setError("No store found to update.");
            return;
        }

        try {
            const shopRef = doc(db, 'vendors_shops', shopId);
            await updateDoc(shopRef, {
                business_name: form.name,
                contact_number: form.phone,
                address: form.address,
                city: form.city,
                opening_hours: form.hours,
                store_description: form.description
            });

            // Note: In a complete implementation, you might also want to upate the corresponding document in the 'vendors' collection if needed.

            setEditing(false);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
            setError('');
        } catch (err) {
            console.error("Error updating store:", err);
            setError("Failed to save changes.");
        }
    };

    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5, ease: "easeOut" }
        }
    };

    if (loading) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--color-primary)' }}><div className="loader"></div></div>;
    }

    return (
        <motion.div
            className="vendor-profile-premium"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <div className="vp-header">
                <div>
                    <h1 className="vp-title">Store Settings</h1>
                    <p className="vp-subtitle">Manage your public store profile</p>
                </div>
                {!editing ? (
                    <div className="vp-action-btns">
                        <button
                            className="vp-edit-btn"
                            style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                            onClick={async () => {
                                const { logout } = (await import('../../context/AuthContext')).useAuth();
                                await logout();
                                window.location.href = '/role-selection';
                            }}
                        >
                            <span className="icon">logout</span>
                            <span>Logout</span>
                        </button>
                        <button className="vp-edit-btn" onClick={() => setEditing(true)} disabled={!shopId}>
                            <span className="icon">edit</span>
                            <span>Edit</span>
                        </button>
                    </div>
                ) : (
                    <div className="vp-action-btns">
                        <button className="vp-btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
                        <button className="vp-btn-primary" onClick={handleSave}>Save</button>
                    </div>
                )}
            </div>

            <AnimatePresence>
                {saved && (
                    <motion.div
                        className="vp-toast"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                    >
                        <span className="icon">check_circle</span>
                        <span>Profile updated successfully!</span>
                    </motion.div>
                )}
                {error && (
                    <motion.div
                        className="vp-toast"
                        style={{ backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #f87171' }}
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                    >
                        <span className="icon">error</span>
                        <span>{error}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {!shopId && !loading && (
                <div style={{ padding: '20px', backgroundColor: '#fff3cd', color: '#856404', borderRadius: '8px', marginBottom: '20px', border: '1px solid #ffeeba' }}>
                    You have not created a store yet. Please go to "Add Shop Details" to register your store.
                </div>
            )}

            <div className="vp-content">
                <div className="vp-banner-section">
                    <div className="vp-banner-gradient" />
                    <div className="vp-profile-pic-container">
                        <div className="vp-profile-pic">
                            <span className="icon">store</span>
                        </div>
                        {editing && (
                            <button className="vp-pic-edit">
                                <span className="icon">camera_alt</span>
                            </button>
                        )}
                    </div>
                </div>

                <div className="vp-form-sections">
                    <div className="vp-section-card">
                        <h3 className="section-title">General Info</h3>
                        <div className="vp-fields-grid">
                            {[
                                { label: 'Store Name', key: 'name', icon: 'store', placeholder: 'Enter store name', disabled: false },
                                { label: 'Owner Name', key: 'owner', icon: 'person', placeholder: 'Enter owner name', disabled: true }, // Owner name is from auth, non-editable here
                                { label: 'Business Hours', key: 'hours', icon: 'schedule', placeholder: 'e.g. 9 AM - 9 PM', disabled: false },
                            ].map(field => (
                                <div key={field.key} className="vp-input-group">
                                    <label>
                                        <span className="icon">{field.icon}</span>
                                        {field.label}
                                    </label>
                                    {editing && !field.disabled ? (
                                        <input
                                            type="text"
                                            value={form[field.key]}
                                            placeholder={field.placeholder}
                                            onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                                        />
                                    ) : (
                                        <div className="vp-readonly-val" style={field.disabled && editing ? { backgroundColor: 'var(--color-surface)', opacity: 0.7 } : {}}>{form[field.key]}</div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="vp-section-card">
                        <h3 className="section-title">Contact & Location</h3>
                        <div className="vp-fields-grid">
                            {[
                                { label: 'Phone Number', key: 'phone', icon: 'phone', placeholder: '+91', disabled: false },
                                { label: 'Email Address', key: 'email', icon: 'email', placeholder: 'store@example.com', disabled: true }, // Email from auth, non-editable here
                                { label: 'City', key: 'city', icon: 'location_city', placeholder: 'City', disabled: false },
                            ].map(field => (
                                <div key={field.key} className="vp-input-group">
                                    <label>
                                        <span className="icon">{field.icon}</span>
                                        {field.label}
                                    </label>
                                    {editing && !field.disabled ? (
                                        <input
                                            type="text"
                                            value={form[field.key]}
                                            placeholder={field.placeholder}
                                            onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                                        />
                                    ) : (
                                        <div className="vp-readonly-val" style={field.disabled && editing ? { backgroundColor: 'var(--color-surface)', opacity: 0.7 } : {}}>{form[field.key]}</div>
                                    )}
                                </div>
                            ))}
                            <div className="vp-input-group full">
                                <label>
                                    <span className="icon">location_on</span>
                                    Store Address
                                </label>
                                {editing ? (
                                    <textarea
                                        rows={2}
                                        value={form.address}
                                        onChange={e => setForm(prev => ({ ...prev, address: e.target.value }))}
                                    />
                                ) : (
                                    <div className="vp-readonly-val">{form.address}</div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="vp-section-card">
                        <h3 className="section-title">Store Description</h3>
                        <div className="vp-input-group full no-margin">
                            {editing ? (
                                <textarea
                                    rows={4}
                                    value={form.description}
                                    placeholder="Tell customers what makes your store special..."
                                    onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                                />
                            ) : (
                                <div className="vp-readonly-val desc">{form.description}</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <div className="vp-bottom-spacer" />
        </motion.div>
    );
}
