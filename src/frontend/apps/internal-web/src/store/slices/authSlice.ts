import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  clearAuthSessionStorage,
  getStoredAuthUser,
  persistAuthSessionUser,
} from '@car-service-center/lib';

interface User {
  id: number;
  email: string;
  fullName: string;
  roles: string[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  permissions: string[];
  permissionsLoaded: boolean;
}

const initialUser = getStoredAuthUser<User>();

const initialState: AuthState = {
  user: initialUser,
  token: null,
  refreshToken: null,
  isAuthenticated: !!initialUser,
  permissions: [],
  permissionsLoaded: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: User; token?: string; refreshToken?: string }>
    ) => {
      state.user = action.payload.user;
      if (action.payload.token) {
        state.token = action.payload.token;
      }
      if (action.payload.refreshToken) {
        state.refreshToken = action.payload.refreshToken;
      }
      state.isAuthenticated = true;
      state.permissionsLoaded = false;
      persistAuthSessionUser(action.payload.user, 'csc_staff_session');
    },
    setPermissions: (
      state,
      action: PayloadAction<{ roles?: string[]; permissions?: string[] }>
    ) => {
      state.permissions = Array.isArray(action.payload.permissions) ? action.payload.permissions : [];
      state.permissionsLoaded = Array.isArray(action.payload.permissions);
      if (state.user && action.payload.roles && action.payload.roles.length > 0) {
        state.user = { ...state.user, roles: action.payload.roles };
      }
    },
    updateAuthUser: (state, action: PayloadAction<Partial<User>>) => {
      if (!state.user) return;
      state.user = { ...state.user, ...action.payload };
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(state.user));
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.permissions = [];
      state.permissionsLoaded = false;
      clearAuthSessionStorage('csc_staff_session');
    },
  },
});

export const { setCredentials, setPermissions, updateAuthUser, logout } = authSlice.actions;

export default authSlice.reducer;
