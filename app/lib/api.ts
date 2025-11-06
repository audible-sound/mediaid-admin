import axios, { type AxiosInstance, AxiosError } from "axios";
import { getAccessToken, clearAuthUser } from "./auth";

// You can configure this via environment variables
const API_BASE_URL = "http://localhost:5100/api";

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
        const isLoginRequest = error.config?.url?.includes("/Auth/admin/login");
        const isOnSignInPage = typeof window !== "undefined" && window.location.pathname === "/sign-in";
        
        // relocate to sign when the page is not loaded yet
        if (!isLoginRequest && !isOnSignInPage) {
          clearAuthUser();
          if (typeof window !== "undefined") {
            window.location.href = "/sign-in";
          }
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

export const apiClient = createApiClient();

