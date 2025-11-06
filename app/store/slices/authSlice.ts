import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { getAuthUser, setAuthUser, clearAuthUser, type AuthUser } from "../../lib/auth";

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
}

const initialState: AuthState = {
  user: getAuthUser(),
  isLoading: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login: (state, action: PayloadAction<AuthUser>) => {
      const user = action.payload;
      setAuthUser(user);
      state.user = user;
      state.isLoading = false;
    },
    logout: (state) => {
      clearAuthUser();
      state.user = null;
      state.isLoading = false;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const { login, logout, setLoading } = authSlice.actions;
export default authSlice.reducer;

