import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { WishlistProvider } from './context/WishlistContext';
import { AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';

import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import Sidebar from './components/Sidebar';

// Common Pages
import SplashScreen from './pages/customer/SplashScreen';
import RoleSelection from './pages/common/RoleSelection';
import LoginScreen from './pages/customer/LoginScreen';

// Customer Pages
import HomeScreen from './pages/customer/HomeScreen';
import StoreDiscovery from './pages/customer/StoreDiscovery';
import ProductDetails from './pages/customer/ProductDetails';
import StoreDetails from './pages/customer/StoreDetails';
import WishlistPage from './pages/customer/WishlistPage';
import ProfilePage from './pages/customer/ProfilePage';

// Vendor Pages
import VendorDashboard from './pages/vendor/VendorDashboard';
import ProductManagement from './pages/vendor/ProductManagement';
import AddEditProduct from './pages/vendor/AddEditProduct';
import VendorProfile from './pages/vendor/VendorProfile';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import VendorApproval from './pages/admin/VendorApproval';
import CategoryManagement from './pages/admin/CategoryManagement';
import UserManagement from './pages/admin/UserManagement';

import { seedFirestore } from './utils/seedFirestore';

function ProtectedRoute({ children, allowedRoles }) {
    const { isAuthenticated, role, loading } = useAuth();

    useEffect(() => {
        // Run seed once in development to populate Firestore with new data model
        seedFirestore();
    }, []);

    if (loading) return null;
    if (!isAuthenticated) return <Navigate to="/role-selection" replace />;
    if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/" replace />;
    return children;
}

function AppRoutes() {
    const { isAuthenticated, role } = useAuth();
    const location = useLocation();

    return (
        <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
                {/* Public Flow */}
                <Route path="/" element={<SplashScreen />} />
                <Route path="/role-selection" element={<RoleSelection />} />
                <Route path="/login" element={<LoginScreen />} />

                <Route path="/customer/*" element={
                    <ProtectedRoute allowedRoles={['customer']}>
                        <Routes>
                            <Route path="/" element={<Navigate to="/customer/discovery" replace />} />
                            <Route path="/discovery" element={
                                <>
                                    <HomeScreen />
                                    <BottomNav />
                                </>
                            } />
                            <Route path="/store/:id" element={
                                <>
                                    <StoreDetails />
                                    <BottomNav />
                                </>
                            } />
                            <Route path="/product/:id" element={
                                <>
                                    <ProductDetails />
                                    <BottomNav />
                                </>
                            } />
                            <Route path="/wishlist" element={<><WishlistPage /><BottomNav /></>} />
                            <Route path="/profile" element={<><ProfilePage /><BottomNav /></>} />
                        </Routes>
                    </ProtectedRoute>
                } />

                {/* Vendor routes */}
                <Route path="/vendor/*" element={
                    <ProtectedRoute allowedRoles={['vendor']}>
                        <>
                            <Navbar />
                            <Sidebar />
                            <Routes>
                                <Route path="/" element={<VendorDashboard />} />
                                <Route path="/products" element={<ProductManagement />} />
                                <Route path="/add-product" element={<AddEditProduct />} />
                                <Route path="/profile" element={<VendorProfile />} />
                            </Routes>
                        </>
                    </ProtectedRoute>
                } />

                {/* Admin routes */}
                <Route path="/admin/*" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                        <>
                            <Navbar />
                            <Sidebar />
                            <Routes>
                                <Route path="/" element={<AdminDashboard />} />
                                <Route path="/vendors" element={<VendorApproval />} />
                                <Route path="/categories" element={<CategoryManagement />} />
                                <Route path="/users" element={<UserManagement />} />
                            </Routes>
                        </>
                    </ProtectedRoute>
                } />

                {/* Handle Redirects based on role */}
                <Route path="/dashboard" element={
                    isAuthenticated ? (
                        role === 'customer' ? <Navigate to="/customer" replace /> :
                            role === 'vendor' ? <Navigate to="/vendor" replace /> :
                                role === 'admin' ? <Navigate to="/admin" replace /> :
                                    <Navigate to="/role-selection" replace />
                    ) : <Navigate to="/role-selection" replace />
                } />

                <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
        </AnimatePresence>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <ThemeProvider>
                <AuthProvider>
                    <WishlistProvider>
                        <AppRoutes />
                    </WishlistProvider>
                </AuthProvider>
            </ThemeProvider>
        </BrowserRouter>
    );
}
