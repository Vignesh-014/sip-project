import { useState } from 'react';
import { users as initialUsers } from '../../data/mockData';
import './UserManagement.css';

export default function UserManagement() {
    const [userList, setUserList] = useState(initialUsers);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');

    const filtered = userList.filter(u => {
        const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
        const matchRole = roleFilter === 'all' || u.role === roleFilter;
        return matchSearch && matchRole;
    });

    const toggleStatus = (userId) => {
        setUserList(prev => prev.map(u =>
            u.id === userId ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u
        ));
    };

    return (
        <div className="user-mgmt">
            <h1 className="animate-fade-in">User Management</h1>

            <div className="um-controls animate-fade-in-down">
                <div className="um-search-wrap">
                    <span className="icon">search</span>
                    <input type="text" placeholder="Search users..." value={search}
                        onChange={e => setSearch(e.target.value)} className="um-search" />
                </div>
                <div className="um-filters">
                    {['all', 'customer', 'vendor', 'admin'].map(r => (
                        <button key={r} className={`filter-chip ${roleFilter === r ? 'active' : ''}`}
                            onClick={() => setRoleFilter(r)}>
                            {r.charAt(0).toUpperCase() + r.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            <div className="um-table">
                <div className="um-table-header">
                    <span>User</span>
                    <span>Role</span>
                    <span>Status</span>
                    <span>Joined</span>
                    <span>Action</span>
                </div>
                {filtered.map((u, i) => (
                    <div key={u.id} className={`um-table-row animate-fade-in-up stagger-${(i % 6) + 1}`}>
                        <div className="um-user-cell">
                            <div className="um-avatar" style={{
                                background: u.role === 'admin' ? '#FF6D0020' : u.role === 'vendor' ? '#2E7D3220' : '#1565C020',
                                color: u.role === 'admin' ? '#FF6D00' : u.role === 'vendor' ? '#2E7D32' : '#1565C0'
                            }}>
                                {u.name.charAt(0)}
                            </div>
                            <div>
                                <strong>{u.name}</strong>
                                <span>{u.email}</span>
                            </div>
                        </div>
                        <span className={`badge badge-${u.role === 'admin' ? 'accent' : u.role === 'vendor' ? 'success' : 'info'}`}>
                            {u.role}
                        </span>
                        <span className={`badge ${u.status === 'active' ? 'badge-success' : 'badge-error'}`}>
                            {u.status}
                        </span>
                        <span className="um-date">{u.joinDate}</span>
                        <button className={`btn btn-sm ${u.status === 'active' ? 'btn-ghost' : 'btn-secondary'}`}
                            onClick={() => toggleStatus(u.id)}>
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                    </div>
                ))}
            </div>

            <div className="um-summary">
                Showing {filtered.length} of {userList.length} users
            </div>
        </div>
    );
}
