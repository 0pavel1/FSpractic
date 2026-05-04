import { useState, useEffect } from "react";
import {
  login as apiLogin,
  logout as apiLogout,
  logoutAll as apiLogoutAll,
  getMe,
  tokenManager,
  refreshAccessToken,
} from "@/shared/api";
import type { User } from "@/entities/User";
import { AuthContext } from "./useAuth";
import type { AuthContextType } from "./useAuth";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const accessToken = tokenManager.getAccessToken();
      const refreshToken = tokenManager.getRefreshToken();

      // Если нет access токена, но есть refresh - пробуем refreshнуть
      if (!accessToken && refreshToken) {
        try {
          await refreshAccessToken();
          // После refresh пробуем получить пользователя
          const userData = await getMe();
          setUser(userData);
        } catch (error) {
          console.error("Refresh failed on init", error);
          tokenManager.clearTokens();
        }
        setIsLoading(false);
        return;
      }

      // Если нет токенов вообще
      if (!accessToken) {
        setIsLoading(false);
        return;
      }

      try {
        // Проверяем валидность токена получая данные пользователя
        const userData = await getMe();
        setUser(userData);
      } catch (error) {
        console.error("Session expired or invalid", error);
        // Токен невалиден - очищаем
        tokenManager.clearTokens();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const { user: loggedInUser } = await apiLogin(credentials);
    setUser(loggedInUser);
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (e) {
      console.error(e);
    }
    setUser(null);
  };

  const logoutAll = async () => {
    try {
      await apiLogoutAll();
    } catch (e) {
      console.error(e);
    }
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    login,
    logout,
    logoutAll,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
