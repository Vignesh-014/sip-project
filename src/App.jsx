import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

import { AnimatePresence } from 'framer-motion';


import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import Sidebar from './components/Sidebar';

// Common Pages
import SplashScreen from './pages/customer/SplashScreen';
import RoleSelection from './pages/common/RoleSelection';
import LoginScreen from './pages/customer/LoginScreen';

// Customer Pages
import HomeScreen from './pages/customer/HomeScreen';
// import StoreDiscovery from './pages/customer/StoreDiscovery';
import ProductDetails from './pages/customer/ProductDetails';
import ProductStores from './pages/customer/ProductStores';
import StoreDetails from './pages/customer/StoreDetails';
import StoreLocation from './pages/customer/StoreLocation';

import ProfilePage from './pages/customer/ProfilePage';
import CustomerMap from './pages/customer/CustomerMap';
import CustomerNavigation from './pages/customer/CustomerNavigation';

// Vendor Pages
import VendorDashboard from './pages/vendor/VendorDashboard';
import ProductManagement from './pages/vendor/ProductManagement';
import AddEditProduct from './pages/vendor/AddEditProduct';
import VendorProfile from './pages/vendor/VendorProfile';
import ShopRegistration from './pages/vendor/ShopRegistration';
import VendorLayout from './components/vendor/VendorLayout';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import VendorApproval from './pages/admin/VendorApproval';
import CategoryManagement from './pages/admin/CategoryManagement';
import UserManagement from './pages/admin/UserManagement';
function ProtectedRoute({ children, allowedRoles }) {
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
                            <Route path="/store/:storeId" element={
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
                            <Route path="/product/:id/stores" element={
                                <>
                                    <ProductStores />
                                    <BottomNav />
                                </>
                            } />
                            <Route path="/category/:categoryName" element={
                                <>
                                    <HomeScreen />
                                    <BottomNav />
                                </>
                            } />
                            <Route path="/map" element={<><CustomerMap /><BottomNav /></>} />
                            <Route path="/navigate/:storeId" element={<CustomerNavigation />} />
                            <Route path="/store-location/:storeId" element={<StoreLocation />} />

                            <Route path="/profile" element={<><ProfilePage /><BottomNav /></>} />
                        </Routes>
                    </ProtectedRoute>
                } />

                {/* Vendor routes */}
                <Route path="/vendor/*" element={
                    <ProtectedRoute allowedRoles={['vendor']}>
                        <VendorLayout>
                            <Routes>
                                <Route path="/" element={<VendorDashboard />} />
                                <Route path="/store/:storeId" element={<StoreDetails />} />
                                <Route path="/setup-shop" element={<ShopRegistration />} />
                                <Route path="/products" element={<ProductManagement />} />
                                <Route path="/add-product" element={<AddEditProduct />} />
                                <Route path="/edit-product/:id" element={<AddEditProduct />} />
                                <Route path="/profile" element={<VendorProfile />} />
                            </Routes>
                        </VendorLayout>
                    </ProtectedRoute>
                } />

                {/* Admin routes */}
                <Route path="/admin/*" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                        <Routes>
                            <Route path="/" element={<AdminDashboard />} />
                            <Route path="/vendors" element={<VendorApproval />} />
                            <Route path="/categories" element={<CategoryManagement />} />
                            <Route path="/users" element={<UserManagement />} />
                        </Routes>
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
                    <AppRoutes />
                </AuthProvider>
            </ThemeProvider>
        </BrowserRouter>
    );
}
