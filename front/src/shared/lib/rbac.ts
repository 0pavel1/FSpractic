import { useAuth } from "@/app/providers/useAuth";
import {
  type UserRole,
  ROLE_PERMISSIONS,
  type Permission,
} from "@/entities/User";

/**
 * Хук для проверки роли текущего пользователя
 *
 * @example
 * const { isAdmin, isUser, hasRole } = useRole();
 *
 * if (isAdmin) { return <AdminPanel /> }
 */
export const useRole = () => {
  const { user } = useAuth();
  const role = user?.role ?? "guest";

  return {
    /** Текущая роль пользователя */
    role,

    /** Пользователь имеет роль admin */
    isAdmin: role === "admin",

    /** Пользователь имеет роль user или admin (авторизован) */
    isUser: role === "user" || role === "admin",

    /** Пользователь имеет роль guest (не авторизован) */
    isGuest: role === "guest",

    /** Проверка на конкретную роль */
    hasRole: (requiredRole: UserRole) => role === requiredRole,

    /** Проверка на одну из ролей */
    hasOneOfRoles: (roles: UserRole[]) => roles.includes(role),
  };
};

/**
 * Хук для проверки прав доступа текущего пользователя
 *
 * @example
 * const { hasPermission, hasAllPermissions } = usePermission();
 *
 * if (hasPermission('meeting:create')) { return <CreateButton /> }
 */
export const usePermission = () => {
  const { user } = useAuth();
  const role = user?.role ?? "guest";

  // Получаем права для текущей роли
  const permissions = ROLE_PERMISSIONS[role] ?? [];

  return {
    /** Все права текущей роли */
    permissions,

    /** Текущая роль */
    role,

    /** Проверка наличия конкретного права */
    hasPermission: (requiredPermission: Permission) =>
      permissions.includes(requiredPermission),

    /** Проверка наличия всех указанных прав */
    hasAllPermissions: (requiredPermissions: Permission[]) =>
      requiredPermissions.every((p) => permissions.includes(p)),

    /** Проверка наличия хотя бы одного из указанных прав */
    hasAnyPermission: (requiredPermissions: Permission[]) =>
      requiredPermissions.some((p) => permissions.includes(p)),
  };
};

/**
 * Комбинированный хук для RBAC проверок
 *
 * @example
 * const rbac = useRBAC();
 *
 * if (!rbac.hasRole('admin')) { return <AccessDenied /> }
 * if (!rbac.hasPermission('meeting:delete:own')) { return null }
 */
export const useRBAC = () => {
  const roleHooks = useRole();
  const permissionHooks = usePermission();

  return {
    ...roleHooks,
    ...permissionHooks,
  };
};
