import axios from "axios";
import { authService } from "../services/authService";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to attach the JWT automatically
api.interceptors.request.use(
  (config) => {
    const token = authService.getJwt();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.endsWith("/login");
    if (error.response?.status === 401 && !isLoginRequest) {
      authService.logout();
    }
    return Promise.reject(error);
  },
);

export default api;
