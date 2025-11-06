import { useNavigate } from "react-router";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { login as loginAction, logout as logoutAction } from "../store/slices/authSlice";
import type { AuthUser } from "../lib/auth";

export function useAuth() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const isLoading = useAppSelector((state) => state.auth.isLoading);

  const login = (userData: AuthUser, redirectTo?: string) => {
    dispatch(loginAction(userData));
    setTimeout(() => {
      navigate(redirectTo || "/");
    }, 0);
  };

  const logout = () => {
    dispatch(logoutAction());
    setTimeout(() => {
      navigate("/sign-in");
    }, 0);
  };

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
  };
}

