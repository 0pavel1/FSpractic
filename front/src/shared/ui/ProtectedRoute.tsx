import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/app/providers/useAuth";
import type { UserRole } from "@/entities/User";

interface ProtectedRouteProps {
  children?: React.ReactNode;
  /** Требуемая роль для доступа (user или admin) */
  requiredRole?: UserRole | UserRole[];
  /** Редирект для неавторизованных */
  redirectTo?: string;
}

/**
 * Компонент для защиты маршрутов на основе аутентификации и роли.
 *
 * @example
 * // Только для авторизованных
 * <ProtectedRoute><Dashboard /></ProtectedRoute>
 *
 * // Только для админов
 * <ProtectedRoute requiredRole="admin"><AdminPanel /></ProtectedRoute>
 *
 * // Для user и admin
 * <ProtectedRoute requiredRole={['user', 'admin']}><Meetings /></ProtectedRoute>
 */
export const ProtectedRoute = ({
  children,
  requiredRole,
  redirectTo = "/login",
}: ProtectedRouteProps) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    // Опционально: показать лоадер
    return <div>Loading...</div>;
  }

  // Проверка аутентификации
  if (!isAuthenticated || !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // Проверка роли (если указана)
  if (requiredRole) {
    const requiredRoles = Array.isArray(requiredRole)
      ? requiredRole
      : [requiredRole];

    if (!requiredRoles.includes(user.role)) {
      // Доступ запрещён - редирект на 403 или home
      return <Navigate to="/unauthorized" state={{ from: location }} replace />;
    }
  }

  return <>{children}</>;
};

/**
 * Компонент для публичных маршрутов (login, register).
 * Редиректит на home если пользователь уже авторизован.
 */
export const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
