import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import api from '../services/api';

export type UserRole = 'dev' | 'investor' | 'cluster_manager' | 'cinema_manager' | 'cinema_staff' | 'customer';

export interface User {
  id: number;
  email: string;
  phone: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  is_verified: boolean;
  is_active: boolean;
  member?: {
    id: number;
    points: number;
    tier: 'silver' | 'gold' | 'platinum';
    total_spent: number;
    current_year_spent: number;
  } | null;
  clusterAssignments?: Array<{
    cluster?: {
      id: number;
      name: string;
      city: string;
    };
  }>;
  cinemaManagerAssignments?: Array<{
    cinema?: {
      id: number;
      name: string;
      city: string;
    };
  }>;
  staffAssignments?: Array<{
    cinema?: {
      id: number;
      name: string;
      city: string;
    };
  }>;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setAuth: (user: User, accessToken: string, refreshToken: string) => void;
  fetchMe: () => Promise<void>;

  // Role helpers
  isRole: (...roles: UserRole[]) => boolean;
  isDev: () => boolean;
  isInvestor: () => boolean;
  isClusterManager: () => boolean;
  isCinemaManager: () => boolean;
  isCinemaStaff: () => boolean;
  isCustomer: () => boolean;
  isAdmin: () => boolean;
  getDashboardPath: () => string;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          const response = await api.post('/auth/login', { email, password });
          const { user, access_token, refresh_token } = response.data.data;

          localStorage.setItem('accessToken', access_token);
          localStorage.setItem('refreshToken', refresh_token);

          set({
            user,
            accessToken: access_token,
            refreshToken: refresh_token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        const { refreshToken } = get();
        if (refreshToken) {
          api.post('/auth/logout', { refresh_token: refreshToken }).catch(() => {});
        }
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('refreshToken');
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
      },

      setAuth: (user, accessToken, refreshToken) => {
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
        set({ user, accessToken, refreshToken, isAuthenticated: true });
      },

      fetchMe: async () => {
        try {
          const response = await api.get('/auth/me');
          set({ user: response.data.data.user, isAuthenticated: true });
        } catch {
          get().logout();
        }
      },

      // Role helpers
      isRole: (...roles) => {
        const { user } = get();
        if (!user) return false;
        if (user.role === 'dev') return true;
        return roles.includes(user.role);
      },

      isDev: () => get().user?.role === 'dev',
      isInvestor: () => get().user?.role === 'investor',
      isClusterManager: () => get().user?.role === 'cluster_manager',
      isCinemaManager: () => get().user?.role === 'cinema_manager',
      isCinemaStaff: () => get().user?.role === 'cinema_staff',
      isCustomer: () => get().user?.role === 'customer',
      isAdmin: () => {
        const role = get().user?.role;
        return role === 'dev' || role === 'investor';
      },

      getDashboardPath: () => {
        const role = get().user?.role;
        switch (role) {
          case 'dev': return '/dashboard/dev';
          case 'investor': return '/dashboard/investor';
          case 'cluster_manager': return '/dashboard/cluster';
          case 'cinema_manager': return '/dashboard/cinema-manager';
          case 'cinema_staff': return '/dashboard/staff';
          case 'customer': return '/';
          default: return '/';
        }
      },
    }),
    {
      name: 'cinema-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Role label mapping
export const ROLE_LABELS: Record<UserRole, string> = {
  dev: 'Developer',
  investor: 'Tổng Giám Đốc / Nhà Đầu Tư',
  cluster_manager: 'Quản Lý Cụm Rạp',
  cinema_manager: 'Quản Lý Rạp',
  cinema_staff: 'Nhân Viên Rạp',
  customer: 'Khách Hàng',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  dev: '#ef4444',
  investor: '#8b5cf6',
  cluster_manager: '#f59e0b',
  cinema_manager: '#06b6d4',
  cinema_staff: '#10b981',
  customer: '#3b82f6',
};
