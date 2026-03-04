import { useState } from 'react';
import { categories as initialCategories } from '../../data/mockData';
import './CategoryManagement.css';

export default function CategoryManagement() {
    const [cats, setCats] = useState(initialCategories);
    const [showModal, setShowModal] = useState(false);
    const [editCat, setEditCat] = useState(null);
    const [form, setForm] = useState({ name: '', icon: 'category', color: '#4CAF50' });

    const openAdd = () => { setEditCat(null); setForm({ name: '', icon: 'category', color: '#4CAF50' }); setShowModal(true); };
    const openEdit = (cat) => { setEditCat(cat); setForm({ name: cat.name, icon: cat.icon, color: cat.color }); setShowModal(true); };

    const handleSave = () => {
        if (!form.name.trim()) return;
        if (editCat) {
            setCats(prev => prev.map(c => c.id === editCat.id ? { ...c, ...form } : c));
        } else {
            setCats(prev => [...prev, { id: Date.now(), ...form }]);
        }
        setShowModal(false);
    };

    const handleDelete = (id) => {
        setCats(prev => prev.filter(c => c.id !== id));
    };

    return (
        <div className="category-mgmt">
            <div className="cm-header animate-fade-in">
                <h1>Category Management</h1>
                <button className="btn btn-primary" onClick={openAdd}>
                    <span className="icon icon-sm">add</span> Add Category
                </button>
            </div>

            <div className="cm-grid">
                {cats.map((cat, i) => (
                    <div key={cat.id} className={`cm-card animate-fade-in-up stagger-${(i % 6) + 1}`}>
                        <div className="cm-card-icon" style={{ background: cat.color + '20', color: cat.color }}>
                            <span className="icon icon-lg">{cat.icon}</span>
                        </div>
                        <strong>{cat.name}</strong>
                        <div className="cm-card-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => openEdit(cat)}>
                                <span className="icon icon-sm">edit</span>
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(cat.id)}>
                                <span className="icon icon-sm" style={{ color: 'var(--color-error)' }}>delete</span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="va-modal-overlay animate-fade-in" onClick={() => setShowModal(false)}>
                    <div className="cm-modal animate-scale-in" onClick={e => e.stopPropagation()}>
                        <h3>{editCat ? 'Edit Category' : 'Add Category'}</h3>
                        <div className="cm-modal-form">
                            <div className="input-group">
                                <label>Category Name</label>
                                <input type="text" className="input-field" placeholder="e.g. Bakery"
                                    value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
                            </div>
                            <div className="input-group">
                                <label>Icon Name (Material Icon)</label>
                                <input type="text" className="input-field" placeholder="e.g. bakery_dining"
                                    value={form.icon} onChange={e => setForm(prev => ({ ...prev, icon: e.target.value }))} />
                            </div>
                            <div className="input-group">
                                <label>Color</label>
                                <input type="color" value={form.color}
                                    onChange={e => setForm(prev => ({ ...prev, color: e.target.value }))} />
                            </div>
                        </div>
                        <div className="cm-modal-preview">
                            <div className="cm-card-icon" style={{ background: form.color + '20', color: form.color }}>
                                <span className="icon icon-lg">{form.icon}</span>
                            </div>
                            <span>{form.name || 'Preview'}</span>
                        </div>
                        <div className="va-modal-actions">
                            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleSave}>Save</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
