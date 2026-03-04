import { useState } from 'react';
import { vendors } from '../../data/mockData';
import './VendorApproval.css';

export default function VendorApproval() {
    const [vendorList, setVendorList] = useState(vendors);
    const [confirmAction, setConfirmAction] = useState(null);

    const handleAction = (vendorId, action) => {
        setVendorList(prev => prev.map(v =>
            v.id === vendorId ? { ...v, status: action === 'approve' ? 'active' : 'rejected', verified: action === 'approve' } : v
        ));
        setConfirmAction(null);
    };

    const pending = vendorList.filter(v => v.status === 'pending');
    const active = vendorList.filter(v => v.status === 'active');

    return (
        <div className="vendor-approval">
            <h1 className="animate-fade-in">Vendor Approval</h1>

            {pending.length > 0 && (
                <section className="va-section">
                    <h2><span className="icon icon-sm" style={{ color: '#F9A825' }}>pending</span> Pending Approval ({pending.length})</h2>
                    <div className="va-list">
                        {pending.map((v, i) => (
                            <div key={v.id} className={`va-card animate-fade-in-up stagger-${(i % 6) + 1}`}>
                                <img src={v.image} alt={v.name} className="va-card-img" />
                                <div className="va-card-info">
                                    <strong>{v.name}</strong>
                                    <span>{v.owner} · {v.category}</span>
                                    <span>{v.address}, {v.city}</span>
                                    <span className="va-card-date">Applied: {v.joinDate}</span>
                                </div>
                                <div className="va-card-actions">
                                    <button className="btn btn-primary btn-sm" onClick={() => setConfirmAction({ id: v.id, action: 'approve', name: v.name })}>
                                        <span className="icon icon-sm">check</span> Approve
                                    </button>
                                    <button className="btn btn-danger btn-sm" onClick={() => setConfirmAction({ id: v.id, action: 'reject', name: v.name })}>
                                        <span className="icon icon-sm">close</span> Reject
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <section className="va-section">
                <h2><span className="icon icon-sm" style={{ color: 'var(--color-primary)' }}>verified</span> Active Vendors ({active.length})</h2>
                <div className="va-list">
                    {active.map((v, i) => (
                        <div key={v.id} className={`va-card animate-fade-in-up stagger-${(i % 6) + 1}`}>
                            <img src={v.image} alt={v.name} className="va-card-img" />
                            <div className="va-card-info">
                                <strong>{v.name}</strong>
                                <span>{v.owner} · {v.category}</span>
                                <span className="va-card-rating">
                                    <span className="icon icon-sm" style={{ color: '#F9A825' }}>star</span> {v.rating} ({v.reviewCount})
                                </span>
                            </div>
                            <span className="badge badge-success">Active</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* Confirmation Modal */}
            {confirmAction && (
                <div className="va-modal-overlay animate-fade-in" onClick={() => setConfirmAction(null)}>
                    <div className="va-modal animate-scale-in" onClick={e => e.stopPropagation()}>
                        <span className="icon icon-xl" style={{ color: confirmAction.action === 'approve' ? 'var(--color-primary)' : 'var(--color-error)' }}>
                            {confirmAction.action === 'approve' ? 'check_circle' : 'cancel'}
                        </span>
                        <h3>{confirmAction.action === 'approve' ? 'Approve' : 'Reject'} Vendor?</h3>
                        <p>Are you sure you want to {confirmAction.action} <strong>{confirmAction.name}</strong>?</p>
                        <div className="va-modal-actions">
                            <button className="btn btn-ghost" onClick={() => setConfirmAction(null)}>Cancel</button>
                            <button className={`btn ${confirmAction.action === 'approve' ? 'btn-primary' : 'btn-danger'}`}
                                onClick={() => handleAction(confirmAction.id, confirmAction.action)}>
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
