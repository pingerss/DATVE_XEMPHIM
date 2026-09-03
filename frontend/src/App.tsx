import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './stores/authStore';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';

// Components
import ProtectedRoute from './components/ProtectedRoute';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import UnauthorizedPage from './pages/auth/UnauthorizedPage';

// Public pages
import HomePage from './pages/public/HomePage';
import MovieListPage from './pages/public/MovieListPage';
import MovieDetailPage from './pages/public/MovieDetailPage';
import BookingPage from './pages/public/BookingPage';
import BookingHistoryPage from './pages/public/BookingHistoryPage';
import CinemaListPage from './pages/public/CinemaListPage';
import ProfilePage from './pages/public/ProfilePage';
import PaymentResultPage from './pages/public/PaymentResultPage';
import PromotionsPage from './pages/public/PromotionsPage';

// Dashboard pages
import DevDashboard from './pages/dashboard/DevDashboard';
import InvestorDashboard from './pages/dashboard/InvestorDashboard';
import ClusterDashboard from './pages/dashboard/ClusterDashboard';
import CinemaManagerDashboard from './pages/dashboard/CinemaManagerDashboard';
import StaffDashboard from './pages/dashboard/StaffDashboard';

// Admin pages (Dev only)
import UsersManagement from './pages/admin/UsersManagement';
import MoviesManagement from './pages/admin/MoviesManagement';
import ClustersManagement from './pages/admin/ClustersManagement';
import BannersManagement from './pages/admin/BannersManagement';
import RevenuePage from './pages/admin/RevenuePage';

// Staff pages
import CheckInPage from './pages/staff/CheckInPage';
import WalkInBooking from './pages/staff/WalkInBooking';
import ScreeningManagement from './pages/staff/ScreeningManagement';
import BookingsPage from './pages/staff/BookingsPage';

// Cinema Manager pages
import StaffManagementPage from './pages/cinema-manager/StaffManagementPage';
import FnbStockManagementPage from './pages/cinema-manager/FnbStockManagementPage';

// Cluster Manager pages
import CinemaManagementPage from './pages/cluster-manager/CinemaManagementPage';
import MovieDistributionPage from './pages/cluster-manager/MovieDistributionPage';
import ClusterRevenuePage from './pages/cluster-manager/ClusterRevenuePage';
import FnbManagementPage from './pages/cluster-manager/FnbManagementPage';
import ClusterPromotionsPage from './pages/cluster-manager/PromotionsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

function AppRoutes() {
  const { isAuthenticated, getDashboardPath } = useAuthStore();

  return (
    <Routes>
      {/* ═══ Public Pages ═══════════════════════════════════ */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/phim" element={<MovieListPage />} />
        <Route path="/phim/:slug" element={<MovieDetailPage />} />
        <Route path="/rap" element={<CinemaListPage />} />
        <Route path="/khuyen-mai" element={<PromotionsPage />} />

        <Route path="/dat-ve/:screeningId" element={<BookingPage />} />
        <Route path="/payment/result" element={<PaymentResultPage />} />
        <Route path="/lich-su-dat-ve" element={
          <ProtectedRoute><BookingHistoryPage /></ProtectedRoute>
        } />
        <Route path="/tai-khoan" element={
          <ProtectedRoute><ProfilePage /></ProtectedRoute>
        } />
      </Route>

      {/* ═══ Auth Pages ═════════════════════════════════════ */}
      <Route path="/dang-nhap" element={
        isAuthenticated ? <Navigate to={getDashboardPath()} replace /> : <LoginPage />
      } />
      <Route path="/dang-ky" element={
        isAuthenticated ? <Navigate to={getDashboardPath()} replace /> : <RegisterPage />
      } />
      <Route path="/forgot-password" element={
        isAuthenticated ? <Navigate to={getDashboardPath()} replace /> : <ForgotPasswordPage />
      } />
      {/* Legacy routes — redirect */}
      <Route path="/login" element={<Navigate to="/dang-nhap" replace />} />
      <Route path="/register" element={<Navigate to="/dang-ky" replace />} />

      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* ═══ Dashboard — Protected ══════════════════════════ */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        {/* Dev Dashboard */}
        <Route path="dev" element={
          <ProtectedRoute allowedRoles={['dev']}><DevDashboard /></ProtectedRoute>
        } />

        {/* Investor Dashboard */}
        <Route path="investor" element={
          <ProtectedRoute allowedRoles={['investor']}><InvestorDashboard /></ProtectedRoute>
        } />

        {/* Cluster Manager Dashboard */}
        <Route path="cluster" element={
          <ProtectedRoute allowedRoles={['cluster_manager']}><ClusterDashboard /></ProtectedRoute>
        } />

        {/* Cinema Manager Dashboard */}
        <Route path="cinema-manager" element={
          <ProtectedRoute allowedRoles={['cinema_manager']}><CinemaManagerDashboard /></ProtectedRoute>
        } />

        {/* Cinema Staff Dashboard */}
        <Route path="staff" element={
          <ProtectedRoute allowedRoles={['cinema_staff']}><StaffDashboard /></ProtectedRoute>
        } />

        {/* Dev — User Management */}
        <Route path="users" element={
          <ProtectedRoute allowedRoles={['dev']}><UsersManagement /></ProtectedRoute>
        } />

        {/* Dev — Movies Management */}
        <Route path="movies" element={
          <ProtectedRoute allowedRoles={['dev']}><MoviesManagement /></ProtectedRoute>
        } />

        {/* Dev — Clusters Management */}
        <Route path="clusters" element={
          <ProtectedRoute allowedRoles={['dev']}><ClustersManagement /></ProtectedRoute>
        } />

        {/* Dev — Banners Management */}
        <Route path="banners" element={
          <ProtectedRoute allowedRoles={['dev']}><BannersManagement /></ProtectedRoute>
        } />

        {/* Dev + Investor — Revenue */}
        <Route path="revenue" element={
          <ProtectedRoute allowedRoles={['dev', 'investor']}><RevenuePage /></ProtectedRoute>
        } />

        {/* Cluster Manager — Distribution */}
        <Route path="distribution" element={
          <ProtectedRoute allowedRoles={['cluster_manager']}><MovieDistributionPage /></ProtectedRoute>
        } />

        {/* Cluster Manager — F&B Management */}
        <Route path="fnb-mgmt" element={
          <ProtectedRoute allowedRoles={['cluster_manager']}><FnbManagementPage /></ProtectedRoute>
        } />

        {/* Cluster Manager — Promotions */}
        <Route path="promotions" element={
          <ProtectedRoute allowedRoles={['cluster_manager']}><ClusterPromotionsPage /></ProtectedRoute>
        } />

        {/* Cinema Manager — F&B Stock Management */}
        <Route path="fnb-stock" element={
          <ProtectedRoute allowedRoles={['cinema_manager']}><FnbStockManagementPage /></ProtectedRoute>
        } />

        {/* Cluster + Cinema Revenue */}
        <Route path="cluster-revenue" element={
          <ProtectedRoute allowedRoles={['cluster_manager', 'cinema_manager']}><ClusterRevenuePage /></ProtectedRoute>
        } />

        {/* Cluster Manager / Cinema Manager — Cinema/Room Management */}
        <Route path="cinemas-mgmt" element={
          <ProtectedRoute allowedRoles={['cluster_manager', 'cinema_manager']}><CinemaManagementPage /></ProtectedRoute>
        } />

        {/* Cinema Manager — Screenings (NO cinema_staff / cluster_manager) */}
        <Route path="screenings" element={
          <ProtectedRoute allowedRoles={['cinema_manager']}><ScreeningManagement /></ProtectedRoute>
        } />

        {/* Cinema Staff — Check-in */}
        <Route path="checkin" element={
          <ProtectedRoute allowedRoles={['cinema_staff']}><CheckInPage /></ProtectedRoute>
        } />

        {/* Cinema Staff — Walk-in Booking */}
        <Route path="walk-in" element={
          <ProtectedRoute allowedRoles={['cinema_staff']}><WalkInBooking /></ProtectedRoute>
        } />

        {/* Cinema Staff / Cinema Manager / Cluster Manager — Booking History */}
        <Route path="bookings" element={
          <ProtectedRoute allowedRoles={['cinema_staff', 'cluster_manager', 'cinema_manager']}><BookingsPage /></ProtectedRoute>
        } />

        {/* Cinema Manager — Staff Management */}
        <Route path="my-staff" element={
          <ProtectedRoute allowedRoles={['cinema_manager']}><StaffManagementPage /></ProtectedRoute>
        } />
      </Route>

      {/* ═══ Fallback ══════════════════════════════════════ */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--text-sm)',
          },
        }}
      />
    </QueryClientProvider>
  );
}

export default App;