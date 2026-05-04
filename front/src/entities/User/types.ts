import { z } from "zod";

// ============================================================================
// RBAC Types
// ============================================================================

export const UserRoleSchema = z.enum(["guest", "user", "admin"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

// ============================================================================
// User Entity
// ============================================================================

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().nullable(),
  role: UserRoleSchema.default("user"),
  created_at: z.string().datetime().optional(),
  avatar_url: z.string().url().nullable().optional(),
});

export type User = z.infer<typeof UserSchema>;

// ============================================================================
// Permission Types (для справки, основная логика на бэкенде)
// ============================================================================

export type Permission =
  | "user:create"
  | "user:read:own"
  | "user:update:own"
  | "user:delete:own"
  | "user:read:all"
  | "user:update:any"
  | "user:delete:any"
  | "meeting:create"
  | "meeting:read:own"
  | "meeting:update:own"
  | "meeting:delete:own"
  | "meeting:share"
  | "meeting:read:all"
  | "meeting:update:any"
  | "meeting:delete:any"
  | "role:manage";

// ============================================================================
// Role Permissions Matrix (для frontend checks)
// ============================================================================

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  guest: [],
  user: [
    "user:read:own",
    "user:update:own",
    "user:delete:own",
    "meeting:create",
    "meeting:read:own",
    "meeting:update:own",
    "meeting:delete:own",
    "meeting:share",
  ],
  admin: [
    "user:create",
    "user:read:own",
    "user:update:own",
    "user:delete:own",
    "user:read:all",
    "user:update:any",
    "user:delete:any",
    "meeting:create",
    "meeting:read:own",
    "meeting:update:own",
    "meeting:delete:own",
    "meeting:share",
    "meeting:read:all",
    "meeting:update:any",
    "meeting:delete:any",
    "role:manage",
  ],
};
