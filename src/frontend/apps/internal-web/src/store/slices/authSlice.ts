import { createSlice, PayloadAction } from '@reduxjs/toolkit';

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

const getInitialUser = (): User | null => {
  if (typeof window !== 'undefined') {
    const data = localStorage.getItem('user');
    if (data) {
      try {
        return JSON.parse(data);
      } catch {
        return null;
      }
    }
  }
  return null;
};

const getInitialToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
};

const getInitialRefreshToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('refreshToken');
  }
  return null;
};

const initialUser = getInitialUser();
const initialToken = getInitialToken();
const initialRefreshToken = getInitialRefreshToken();

const initialState: AuthState = {
  user: initialUser,
  token: initialToken,
  refreshToken: initialRefreshToken,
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
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(action.payload.user));
        if (action.payload.token) {
          localStorage.setItem('token', action.payload.token);
        }
        if (action.payload.refreshToken) {
          localStorage.setItem('refreshToken', action.payload.refreshToken);
        }
        document.cookie = 'csc_staff_session=1; path=/; SameSite=Lax';
      }
    },
    setPermissions: (
      state,
      action: PayloadAction<{ roles?: string[]; permissions: string[] }>
    ) => {
      state.permissions = action.payload.permissions;
      state.permissionsLoaded = true;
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
      if (typeof window !== 'undefined') {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        document.cookie = 'csc_staff_session=; path=/; Max-Age=0; SameSite=Lax';
      }
    },
  },
});

export const { setCredentials, setPermissions, updateAuthUser, logout } = authSlice.actions;

export default authSlice.reducer;
