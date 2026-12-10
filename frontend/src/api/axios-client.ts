import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiResponse } from "../types/api";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000, // 10s
});

axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem("accessToken");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

type RetriableRequestConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const AUTH_ENDPOINTS = ["/auth/login", "/auth/register", "/auth/refresh-token"];

// Nhiều request cùng hết hạn một lúc chỉ gọi làm mới token một lần
let refreshPromise: Promise<string> | null = null;

const requestNewAccessToken = (): Promise<string> => {
  if (!refreshPromise) {
    const refreshToken = localStorage.getItem("refreshToken");
    refreshPromise = axios
      .post<ApiResponse<{ accessToken: string }>>(
        `${axiosClient.defaults.baseURL}/auth/refresh-token`,
        { refreshToken },
      )
      .then((res) => {
        const accessToken = res.data.data?.accessToken;
        if (!accessToken) throw new Error("Missing access token");
        localStorage.setItem("accessToken", accessToken);
        return accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

const signOutAndRedirect = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
  if (!window.location.pathname.includes("/login")) {
    window.location.href = "/login";
  }
};

axiosClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  async (error: AxiosError<ApiResponse>) => {
    const config = error.config as RetriableRequestConfig | undefined;
    if (error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const isAuthEndpoint = AUTH_ENDPOINTS.some((url) => config?.url?.includes(url));
    if (!config || config._retried || isAuthEndpoint || !localStorage.getItem("refreshToken")) {
      signOutAndRedirect();
      return Promise.reject(error);
    }

    config._retried = true;
    try {
      const accessToken = await requestNewAccessToken();
      config.headers.Authorization = `Bearer ${accessToken}`;
      return axiosClient(config);
    } catch {
      signOutAndRedirect();
      return Promise.reject(error);
    }
  },
);

export default axiosClient;
