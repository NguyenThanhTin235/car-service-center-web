import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { clearUserChatSessions } from '@/components/chat/aiChatUtils';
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
}

const initialUser = getStoredAuthUser<User>();

const initialState: AuthState = {
  user: initialUser,
  token: null,
  refreshToken: null,
  isAuthenticated: !!initialUser,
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
      persistAuthSessionUser(action.payload.user, 'csc_cust_session');
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      clearAuthSessionStorage('csc_cust_session');
      if (typeof window !== 'undefined') {
        try {
          clearUserChatSessions(window.sessionStorage);
        } catch {}
      }
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;

export default authSlice.reducer;
