import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './VendorProfile.css';

export default function VendorProfile() {
    const [form, setForm] = useState({
        name: 'Fresh Farm Corner',
        owner: 'Ramesh Kumar',
        phone: '+91 98765 43210',
        email: 'ramesh@freshfarm.com',
        address: '12, Gandhi Road, Near Bus Stop',
        city: 'Bangalore',
        hours: '6:00 AM - 9:00 PM',
        description: 'Fresh organic fruits and vegetables sourced directly from local farms.'
    });
    const [editing, setEditing] = useState(false);
    const [saved, setSaved] = useState(false);

    const handleSave = () => {
        setEditing(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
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
                    <button className="vp-edit-btn" onClick={() => setEditing(true)}>
                        <span className="icon">edit</span>
                        <span>Edit</span>
                    </button>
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
            </AnimatePresence>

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
                                { label: 'Store Name', key: 'name', icon: 'store', placeholder: 'Enter store name' },
                                { label: 'Owner Name', key: 'owner', icon: 'person', placeholder: 'Enter owner name' },
                                { label: 'Business Hours', key: 'hours', icon: 'schedule', placeholder: 'e.g. 9 AM - 9 PM' },
                            ].map(field => (
                                <div key={field.key} className="vp-input-group">
                                    <label>
                                        <span className="icon">{field.icon}</span>
                                        {field.label}
                                    </label>
                                    {editing ? (
                                        <input
                                            type="text"
                                            value={form[field.key]}
                                            placeholder={field.placeholder}
                                            onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                                        />
                                    ) : (
                                        <div className="vp-readonly-val">{form[field.key]}</div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="vp-section-card">
                        <h3 className="section-title">Contact & Location</h3>
                        <div className="vp-fields-grid">
                            {[
                                { label: 'Phone Number', key: 'phone', icon: 'phone', placeholder: '+91' },
                                { label: 'Email Address', key: 'email', icon: 'email', placeholder: 'store@example.com' },
                                { label: 'City', key: 'city', icon: 'location_city', placeholder: 'City' },
                            ].map(field => (
                                <div key={field.key} className="vp-input-group">
                                    <label>
                                        <span className="icon">{field.icon}</span>
                                        {field.label}
                                    </label>
                                    {editing ? (
                                        <input
                                            type="text"
                                            value={form[field.key]}
                                            placeholder={field.placeholder}
                                            onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                                        />
                                    ) : (
                                        <div className="vp-readonly-val">{form[field.key]}</div>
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
