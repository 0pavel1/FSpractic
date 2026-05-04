import { buttonVariants, Button, Input } from "@/shared/ui";
import {
  Users,
  Settings,
  Podcast,
  LogOut,
  PlusCircle,
  LoaderCircle,
  AlertTriangle,
  Search,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  UserCog,
  LogIn,
} from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useAuth } from "@/app/providers/useAuth";
import { useRBAC } from "@/shared/lib/rbac";
import { useMeetingsQuery } from "@/entities/Meeting";
import { useState } from "react";
import { useSidebar } from "@/app/providers";

const staticNavItems: { name: string; href: string; Icon: LucideIcon }[] = [
  { name: "Meetings", href: "/", Icon: Users },
  { name: "Settings", href: "/settings", Icon: Settings },
];

const MeetingsList = ({ isCollapsed }: { isCollapsed: boolean }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const { data, isLoading, isError } = useMeetingsQuery({
    limit: 100, // В сайдбаре показываем побольше, но ограничено
    search: searchQuery,
  });
  const [isOpen, setIsOpen] = useState(true);

  const meetings = data?.items || [];

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-4">
        <LoaderCircle className="animate-spin h-5 w-5 text-stone-500" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col gap-2 items-center p-4 text-red-500">
        <AlertTriangle className="h-5 w-5" />
        {!isCollapsed && <p className="text-sm text-center">Failed to load</p>}
      </div>
    );
  }

  return (
    <div className="mt-4 pt-4 border-t border-stone-200 flex flex-col flex-1 overflow-hidden">
      <div className="flex justify-between items-center mb-2">
        <button
          className="flex items-center gap-2 text-xs font-semibold uppercase text-stone-500 px-2 flex-1 disabled:opacity-50"
          onClick={() => setIsOpen(!isOpen)}
          disabled={isCollapsed}
        >
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", {
              "-rotate-90": !isOpen || isCollapsed,
            })}
          />
          {!isCollapsed && <span>Your Meetings</span>}
        </button>
        {!isCollapsed && (
          <Link to="/meetings/new">
            <Button variant="ghost" size="icon" className="h-7 w-7">
              <PlusCircle className="h-4 w-4 text-stone-500" />
            </Button>
          </Link>
        )}
      </div>
      {isOpen && !isCollapsed && (
        <div className="flex flex-col flex-1 overflow-y-auto">
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <Input
              placeholder="Search..."
              className="pl-8 h-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <nav className="flex flex-col gap-1 flex-1 overflow-y-auto -mr-2 pr-1">
            {meetings.map(({ id, title }) => (
              <NavLink
                to={`/meetings/${id}`}
                key={id}
                className={({ isActive }) =>
                  cn(
                    buttonVariants({
                      variant: isActive ? "secondary" : "ghost",
                      size: "sm",
                    }),
                    "justify-start truncate overflow-hidden w-full min-w-0",
                  )
                }
              >
                <span
                  className="truncate w-full text-sm text-left"
                  title={title} // Чтобы при наведении была подсказка с полным именем
                >
                  {title}
                </span>
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
};

export const Sidebar = () => {
  const { user, logout } = useAuth();
  const { isAdmin } = useRBAC();
  const { isCollapsed, toggleSidebar, isOpenOnMobile, toggleMobileSidebar } =
    useSidebar();

  const isAuthenticated = !!user;

  const sidebarContent = (
    <>
      <div className="flex-1 flex flex-col overflow-hidden">
        <div
          className={cn("flex items-center gap-2 mb-8", {
            "justify-center": isCollapsed,
          })}
        >
          <Podcast className="h-8 w-8 text-accent shrink-0" />
          {!isCollapsed && (
            <h1 className="text-xl font-bold tracking-tight text-stone-800">
              MeetingIntel
            </h1>
          )}
        </div>

        {/* Guest Navigation */}
        {!isAuthenticated && (
          <nav className="flex flex-col gap-2">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                cn(
                  buttonVariants({
                    variant: isActive ? "secondary" : "default",
                    size: isCollapsed ? "icon" : "default",
                  }),
                  "justify-start gap-3",
                  { "justify-center": isCollapsed },
                )
              }
            >
              <LogIn className="h-5 w-5 shrink-0" />
              {!isCollapsed && <span>Login</span>}
            </NavLink>
            <NavLink
              to="/signup"
              className={cn(
                buttonVariants({
                  variant: "ghost",
                  size: isCollapsed ? "icon" : "default",
                }),
                "justify-start gap-3",
                { "justify-center": isCollapsed },
              )}
            >
              <Users className="h-5 w-5 shrink-0" />
              {!isCollapsed && <span>Sign Up</span>}
            </NavLink>
          </nav>
        )}

        {/* Authenticated Navigation */}
        {isAuthenticated && (
          <>
            <nav className="flex flex-col gap-2">
              {staticNavItems.map(({ name, href, Icon }) => (
                <NavLink
                  to={href}
                  key={name}
                  end
                  onClick={isOpenOnMobile ? toggleMobileSidebar : undefined}
                  className={({ isActive }) =>
                    cn(
                      buttonVariants({
                        variant: isActive ? "secondary" : "ghost",
                        size: isCollapsed ? "icon" : "default",
                      }),
                      "justify-start gap-3",
                      { "justify-center": isCollapsed },
                    )
                  }
                >
                  <Icon className="h-5 w-5 text-stone-500 shrink-0" />
                  {!isCollapsed && <span>{name}</span>}
                </NavLink>
              ))}
            </nav>

            <MeetingsList isCollapsed={isCollapsed} />
          </>
        )}
      </div>

      {/* Admin Dashboard Link (only for admins) */}
      {isAuthenticated && isAdmin && (
        <NavLink
          to="/admin"
          className={({ isActive }) =>
            cn(
              buttonVariants({
                variant: isActive ? "secondary" : "ghost",
                size: isCollapsed ? "icon" : "default",
              }),
              "justify-start gap-3 mb-2",
              { "justify-center": isCollapsed },
            )
          }
        >
          <UserCog className="h-5 w-5 text-stone-500 shrink-0" />
          {!isCollapsed && <span>Admin</span>}
        </NavLink>
      )}

      {/* User Profile / Login Prompt */}
      <div className="mt-auto pt-4 border-t border-stone-200">
        {isAuthenticated ? (
          <div
            className={cn(
              "flex gap-3",
              isCollapsed ? "flex-col-reverse" : "flex-row",
            )}
          >
            {!isCollapsed && (
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium text-stone-800 truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-stone-500 truncate">{user?.email}</p>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={logout}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          // Guest prompt
          !isCollapsed && (
            <div className="text-center space-y-2">
              <p className="text-sm text-stone-600">View shared meetings</p>
              <Button asChild size="sm" className="w-full">
                <Link to="/login">Login to view more</Link>
              </Button>
            </div>
          )
        )}
      </div>

      {/* Collapse Toggle (only for authenticated users) */}
      {isAuthenticated && (
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-center mt-4 hidden md:flex"
          onClick={toggleSidebar}
        >
          {isCollapsed ? (
            <ChevronsRight className="h-4 w-4" />
          ) : (
            <ChevronsLeft className="h-4 w-4" />
          )}
        </Button>
      )}
    </>
  );

  return (
    <>
      {/* Mobile Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-stone-50 border-r border-stone-200 p-4 transition-transform duration-300 md:hidden",
          "w-72",
          isOpenOnMobile ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {sidebarContent}
      </aside>
      {isOpenOnMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={toggleMobileSidebar}
        />
      )}

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col bg-stone-50 border-r border-stone-200 p-4 transition-all duration-300 z-50",
          isCollapsed ? "w-20" : "w-72",
        )}
      >
        {sidebarContent}
      </aside>
    </>
  );
};
