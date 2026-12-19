import { jwtDecode } from "jwt-decode";
import api from "../api/api";
import { SESSION_STORAGE_KEYS, LOCAL_STORAGE_KEYS } from "../constants/storageKeys";

export interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthResponse {
  token: string;
  username: string;
}

interface JwtPayload {
  exp: number;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<boolean> {
    const response = await api.post<AuthResponse>("/login", credentials);

    if (response.data.token) {
      localStorage.setItem(LOCAL_STORAGE_KEYS.AUTH_TOKEN, response.data.token);
      return true;
    }

    return false;
  },

  logout(): void {
    this.clearCache();
    window.location.href = "/login";
  },

  async isAuthenticated(): Promise<boolean> {
    if (this.getJwt()) {
      const response = await api.get<AuthResponse>("/isAuthenticated");
      return response.status === 200;
    } else {
      this.logout();
      return false;
    }
  },

  isActiveJwt(): boolean {
    const jwtToken = this.getJwt();
    if (!jwtToken) {
      return false;
    }
    try {
      const decoded = jwtDecode<JwtPayload>(jwtToken);

      if (!decoded.exp) {
        return false;
      }
      return decoded.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  },

  getJwt(): string | null {
    return localStorage.getItem(LOCAL_STORAGE_KEYS.AUTH_TOKEN);
  },

  clearCache(): void {
    localStorage.removeItem(LOCAL_STORAGE_KEYS.AUTH_TOKEN);
    sessionStorage.removeItem(SESSION_STORAGE_KEYS.SEARCH_RESULTS);
    sessionStorage.removeItem(SESSION_STORAGE_KEYS.LAST_FETCH_TIME);
  },
};
