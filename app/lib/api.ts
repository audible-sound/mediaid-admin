import axios, { type AxiosInstance, AxiosError } from "axios";
import { getAccessToken, clearAuthUser } from "./auth";
import { navigate } from "./navigation";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export interface ApiError {
  message: string;
  status?: number;
}

export function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      "Content-Type": "application/json",
    },
  });

  // Add auth token to requests headers
  client.interceptors.request.use(
    (config) => {
      const token = getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Handle auth errors
  client.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.response?.status === 401) {
        const isLoginRequest = error.config?.url?.includes("/auth/admin/login");
        const isOnSignInPage = typeof window !== "undefined" && window.location.pathname === "/sign-in";
        
        // relocate to sign when the page is not loaded yet
        if (!isLoginRequest && !isOnSignInPage) {
          clearAuthUser();
          navigate("/sign-in", { replace: true });
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

export const apiClient = createApiClient();

