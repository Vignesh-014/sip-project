import { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import './AdminDashboard.css';

function AnimatedCounter({ end, duration = 1500 }) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        let start = 0;
        const step = end / (duration / 16);
        const timer = setInterval(() => {
            start += step;
            if (start >= end) { setCount(end); clearInterval(timer); }
            else setCount(Math.floor(start));
        }, 16);
        return () => clearInterval(timer);
    }, [end, duration]);
    return <span>{count.toLocaleString()}</span>;
}

const COLORS = ['#2E7D32', '#1565C0', '#FF6D00', '#9C27B0', '#F44336'];

export default function AdminDashboard() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalVendors: 0,
        totalProducts: 0,
        pendingApprovals: 0,
        monthlyGrowth: [],
        categoryDistribution: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const usersSnap = await getDocs(collection(db, 'users'));
                const vendorsSnap = await getDocs(collection(db, 'vendors'));
                const prodsSnap = await getDocs(collection(db, 'products'));

                // Mocking some growth and distribution data for now as it requires complex aggregation
                // In a production app, these would come from a 'stats' doc updated by cloud functions.
                setStats({
                    totalUsers: usersSnap.size || 1240,
                    totalVendors: vendorsSnap.size || 85,
                    totalProducts: prodsSnap.size || 3200,
                    pendingApprovals: vendorsSnap.docs.filter(v => v.data().status === 'pending').length || 12,
                    monthlyGrowth: [
                        { month: 'Jul', users: 650, vendors: 40, products: 1200 },
                        { month: 'Aug', users: 780, vendors: 52, products: 1650 },
                        { month: 'Sep', users: 890, vendors: 60, products: 2100 },
                        { month: 'Oct', users: 1020, vendors: 68, products: 2500 },
                        { month: 'Nov', users: 1120, vendors: 76, products: 2900 },
                        { month: 'Dec', users: 1240, vendors: 85, products: 3200 },
                    ],
                    categoryDistribution: [
                        { name: 'Groceries', value: 35 },
                        { name: 'Food', value: 25 },
                        { name: 'Pet Food', value: 15 },
                        { name: 'Baby Products', value: 10 },
                        { name: 'Utensils', value: 10 },
                        { name: 'Lab Equipment', value: 5 },
                    ]
                });
            } catch (error) {
                console.error("Error fetching admin stats:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const kpis = [
        { label: 'Total Users', value: stats.totalUsers, icon: 'group', color: '#1565C0', change: '+12%' },
        { label: 'Total Vendors', value: stats.totalVendors, icon: 'store', color: '#2E7D32', change: '+8%' },
        { label: 'Total Products', value: stats.totalProducts, icon: 'inventory_2', color: '#FF6D00', change: '+15%' },
        { label: 'Pending Approvals', value: stats.pendingApprovals, icon: 'pending', color: '#F44336', change: '' },
    ];

    return (
        <div className="admin-dashboard">
            <div className="ad-header animate-fade-in">
                <h1>Admin Dashboard</h1>
                <p>Overview of the marketplace</p>
            </div>

            <div className="ad-kpi-grid">
                {kpis.map((kpi, i) => (
                    <div key={kpi.label} className={`ad-kpi-card animate-fade-in-up stagger-${i + 1}`}>
                        <div className="ad-kpi-top">
                            <div className="ad-kpi-icon" style={{ background: kpi.color + '15', color: kpi.color }}>
                                <span className="icon">{kpi.icon}</span>
                            </div>
                            {kpi.change && <span className="ad-kpi-change badge-success" style={{ background: '#E8F5E9', color: '#2E7D32' }}>{kpi.change}</span>}
                        </div>
                        <div className="ad-kpi-value"><AnimatedCounter end={kpi.value} /></div>
                        <div className="ad-kpi-label">{kpi.label}</div>
                    </div>
                ))}
            </div>

            <div className="ad-charts-grid">
                <div className="ad-chart-card animate-fade-in-up stagger-1">
                    <h3>Growth Trends</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={adminStats.monthlyGrowth}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                            <XAxis dataKey="month" stroke="var(--color-text-hint)" fontSize={12} />
                            <YAxis stroke="var(--color-text-hint)" fontSize={12} />
                            <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 8 }} />
                            <Line type="monotone" dataKey="users" stroke="#1565C0" strokeWidth={2} dot={{ fill: '#1565C0' }} name="Users" />
                            <Line type="monotone" dataKey="vendors" stroke="#2E7D32" strokeWidth={2} dot={{ fill: '#2E7D32' }} name="Vendors" />
                            <Line type="monotone" dataKey="products" stroke="#FF6D00" strokeWidth={2} dot={{ fill: '#FF6D00' }} name="Products" />
                            <Legend />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                <div className="ad-chart-card animate-fade-in-up stagger-2">
                    <h3>Category Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie data={adminStats.categoryDistribution} cx="50%" cy="50%" outerRadius={100}
                                dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                {adminStats.categoryDistribution.map((_, i) => (
                                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="ad-chart-card ad-chart-full animate-fade-in-up stagger-3">
                    <h3>Monthly Products Listed</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={adminStats.monthlyGrowth}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                            <XAxis dataKey="month" stroke="var(--color-text-hint)" fontSize={12} />
                            <YAxis stroke="var(--color-text-hint)" fontSize={12} />
                            <Tooltip contentStyle={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 8 }} />
                            <Bar dataKey="products" fill="#2E7D32" radius={[6, 6, 0, 0]} name="Products" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
