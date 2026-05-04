import { api } from "./base";
import type { User, UserRole } from "@/entities/User";

// Типы для ответов бека
export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

type LoginResponse = TokenPair;

interface RefreshRequest {
  refresh_token: string;
}

interface LogoutRequest {
  refresh_token: string;
}

// ============================================================================
// Token Management
// ============================================================================

export const tokenManager = {
  /**
   * Сохраняет пару токенов в localStorage.
   * Access токен можно хранить в памяти, refresh - в localStorage.
   */
  saveTokens: (tokens: TokenPair) => {
    localStorage.setItem("access_token", tokens.access_token);
    localStorage.setItem("refresh_token", tokens.refresh_token);
  },

  /**
   * Получает access токен.
   */
  getAccessToken: (): string | null => {
    return localStorage.getItem("access_token");
  },

  /**
   * Получает refresh токен.
   */
  getRefreshToken: (): string | null => {
    return localStorage.getItem("refresh_token");
  },

  /**
   * Очищает токены (logout).
   */
  clearTokens: () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
  },

  /**
   * Проверяет наличие токенов.
   */
  isAuthenticated: (): boolean => {
    return !!tokenManager.getAccessToken();
  },
};

// ============================================================================
// Refresh Token Deduplication
// ============================================================================

// Единое обещание для всех concurrent refresh запросов
let activeRefreshPromise: Promise<TokenPair> | null = null;

/**
 * Обновляет access токен по refresh токену.
 * Если refresh уже идёт - возвращает тот же Promise (deduplication).
 */
const refreshAccessTokenInternal = async (): Promise<TokenPair> => {
  const refreshToken = tokenManager.getRefreshToken();

  if (!refreshToken) {
    throw new Error("No refresh token available");
  }

  const { data } = await api.post<TokenPair>("/auth/refresh", {
    refresh_token: refreshToken,
  } as RefreshRequest);

  // Сохраняем новую пару токенов (rotation)
  tokenManager.saveTokens(data);

  return data;
};

// ============================================================================
// Auth API
// ============================================================================

export const authApi = {
  /**
   * Login с получением пары токенов.
   */
  login: async (credentials: { email: string; password: string }) => {
    // FastAPI ожидает form-data с полем 'username' вместо 'email'
    const formData = new URLSearchParams();
    formData.append("username", credentials.email);
    formData.append("password", credentials.password);

    const { data } = await api.post<LoginResponse>("/auth/login", formData, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    // Сохраняем оба токена
    tokenManager.saveTokens(data);

    // Получаем данные пользователя
    const user = await authApi.getMe();

    return { user, tokens: data };
  },

  /**
   * Register нового пользователя.
   */
  register: async (userData: {
    email: string;
    password: string;
    name?: string;
  }) => {
    const { data } = await api.post<User>("/auth/register", userData);
    return data;
  },

  /**
   * Logout с отзывом refresh токена.
   */
  logout: async () => {
    const refreshToken = tokenManager.getRefreshToken();

    if (refreshToken) {
      try {
        await api.post("/auth/logout", {
          refresh_token: refreshToken,
        } as LogoutRequest);
      } catch (error) {
        console.error("Logout error:", error);
      } finally {
        tokenManager.clearTokens();
      }
    } else {
      tokenManager.clearTokens();
    }
  },

  /**
   * Logout на всех устройствах.
   */
  logoutAll: async () => {
    try {
      await api.post("/auth/logout/all");
      tokenManager.clearTokens();
    } catch (error) {
      console.error("Logout all error:", error);
      throw error;
    }
  },

  /**
   * Refresh access токена с deduplication.
   * Если refresh уже идёт - возвращает тот же Promise.
   */
  refreshAccessToken: async (): Promise<TokenPair> => {
    // Если уже КТО-ТО обновляет токен - подписываемся на тот же Promise
    if (activeRefreshPromise) {
      return activeRefreshPromise;
    }

    // Создаём новое обещание и сохраняем его
    activeRefreshPromise = refreshAccessTokenInternal().finally(() => {
      // Очищаем после завершения (успешного или нет)
      activeRefreshPromise = null;
    });

    return activeRefreshPromise;
  },

  /**
   * Получение данных текущего пользователя.
   */
  getMe: async () => {
    const { data } = await api.get<User>("/auth/me");
    return data;
  },
};

// ============================================================================
// Admin API
// ============================================================================

export const adminApi = {
  getAllUsers: async () => {
    const { data } = await api.get<User[]>("/admin/users");
    return data;
  },

  getUser: async (userId: string) => {
    const { data } = await api.get<User>(`/admin/users/${userId}`);
    return data;
  },

  updateUserRole: async (userId: string, role: UserRole) => {
    const { data } = await api.patch<User>(`/admin/users/${userId}/role`, {
      role,
    });
    return data;
  },

  deleteUser: async (userId: string) => {
    await api.delete(`/admin/users/${userId}`);
  },
};

// ============================================================================
// Axios Interceptor для автоматического refresh
// ============================================================================

// Флаг для предотвращения множественных refresh запросов
let isRefreshing = false;
// Очередь запросов ожидающих refresh
let refreshSubscribers: ((token: string) => void)[] = [];

// Добавляет подписчика в очередь
const subscribeTokenRefresh = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb);
};

// Выполняет все подписчики из очереди
const onTokenRefreshed = (token: string) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

// Добавляем interceptor для обработки 401 ошибок
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;

    // Если это не 401 или это запрос refresh/login - пробрасываем ошибку дальше
    if (
      response?.status !== 401 ||
      config?.url?.includes("/auth/login") ||
      config?.url?.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
    }

    // Если уже идёт refresh - добавляем запрос в очередь
    if (isRefreshing) {
      return new Promise((resolve) => {
        subscribeTokenRefresh((newToken: string) => {
          config.headers.Authorization = `Bearer ${newToken}`;
          resolve(api(config));
        });
      });
    }

    // Пытаемся refreshнуть токен
    isRefreshing = true;

    try {
      const newTokens = await authApi.refreshAccessToken();

      // Уведомляем очередь
      onTokenRefreshed(newTokens.access_token);

      // Повторяем исходный запрос с новым токеном
      config.headers.Authorization = `Bearer ${newTokens.access_token}`;
      return api(config);
    } catch (refreshError: unknown) {
      // Grace Period: если токен был недавно использован (concurrent refresh)
      // Бэкенд возвращает X-Error-Code: TOKEN_RECENTLY_ROTATED
      // В этом случае не очищаем токены - они уже должны быть в localStorage
      const errorCode = (
        refreshError as { response?: { headers?: { "x-error-code"?: string } } }
      )?.response?.headers?.["x-error-code"];

      if (errorCode === "TOKEN_RECENTLY_ROTATED") {
        console.warn(
          "Grace period hit. Retrying original request with new token...",
        );

        // Берём новый токен (который уже сохранил ПЕРВЫЙ запрос) и повторяем
        const newToken = tokenManager.getAccessToken();
        if (newToken) {
          config.headers.Authorization = `Bearer ${newToken}`;
          return api(config);
        }
      }

      // Refresh не удался - очищаем токены и редиректим на login
      tokenManager.clearTokens();
      window.location.href = "/login";
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
