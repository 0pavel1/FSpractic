import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/shared/api/auth";
import type { UserRole } from "@/entities/User";
import { UserRoleSchema } from "@/entities/User";
import { useRBAC } from "@/shared/lib/rbac";
import { Navigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";
import { Button } from "@/shared/ui";
import { LoaderCircle, UserCog, Trash2 } from "lucide-react";

export const AdminDashboardPage = () => {
  const { isAdmin } = useRBAC();
  const queryClient = useQueryClient();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Загрузка всех пользователей
  const {
    data: users,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: adminApi.getAllUsers,
  });

  // Мутация для изменения роли
  const changeRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      adminApi.updateUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });

  // Мутация для удаления пользователя
  const deleteMutation = useMutation({
    mutationFn: (userId: string) => adminApi.deleteUser(userId),
    onMutate: () => setDeletingId(deletingId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setDeletingId(null);
    },
    onError: () => setDeletingId(null),
  });

  // Если не админ - редирект
  if (!isAdmin) {
    return <Navigate to="/unauthorized" />;
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <LoaderCircle className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex flex-col gap-4 items-center justify-center p-8 text-destructive">
        <h1 className="text-2xl font-bold">Failed to load users</h1>
        <p>{(error as Error).message}</p>
      </div>
    );
  }

  const handleRoleChange = (userId: string, newRole: UserRole) => {
    changeRoleMutation.mutate({ userId, role: newRole });
  };

  const handleDelete = (userId: string) => {
    if (confirm("Are you sure you want to delete this user?")) {
      deleteMutation.mutate(userId);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-8 space-y-8">
      <header>
        <div className="flex items-center gap-3">
          <UserCog className="h-8 w-8" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Admin Dashboard
            </h1>
            <p className="text-foreground/60 mt-1">
              Manage users and their roles
            </p>
          </div>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Users ({users?.length ?? 0})</CardTitle>
          <CardDescription>Manage user roles and permissions</CardDescription>
        </CardHeader>
        <CardContent>
          {users && users.length > 0 ? (
            <div className="space-y-4">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{user.name || "Unnamed"}</p>
                      <span className="text-sm text-muted-foreground">
                        {user.email}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Role: <span className="font-medium">{user.role}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Role Selector */}
                    <Select
                      value={user.role}
                      onValueChange={(value: UserRole) =>
                        handleRoleChange(user.id, value)
                      }
                      disabled={changeRoleMutation.isPending}
                    >
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent className="bg-stone-100">
                        {UserRoleSchema.options
                          .filter((role) => role !== "guest")
                          .map((role) => (
                            <SelectItem key={role} value={role}>
                              {role.charAt(0).toUpperCase() + role.slice(1)}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>

                    {/* Delete Button */}
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(user.id)}
                      disabled={
                        deleteMutation.isPending && deletingId === user.id
                      }
                    >
                      {deleteMutation.isPending && deletingId === user.id ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No users found</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
