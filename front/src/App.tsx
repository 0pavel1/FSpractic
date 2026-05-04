import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import { Suspense, lazy } from "react";
import { RootLayout } from "@/app/layouts/RootLayout";
import { AuthProvider } from "./app/providers/AuthProvider";
import { AudioProvider } from "./app/providers/AudioProvider";
import { ProtectedRoute, PublicRoute } from "@/shared/ui/ProtectedRoute";
import { SidebarProvider } from "./app/providers/SidebarProvider";
import { Helmet } from "react-helmet-async";
import { LoaderCircle } from "lucide-react";
import { NotFoundPage } from "@/pages/NotFoundPage";

// Lazy loading components
const MeetingsListPage = lazy(() =>
  import("@/pages/MeetingsListPage").then((m) => ({
    default: m.MeetingsListPage,
  })),
);
const MeetingDetailsPage = lazy(() =>
  import("@/pages/MeetingDetailsPage").then((m) => ({
    default: m.MeetingDetailsPage,
  })),
);
const SettingsPage = lazy(() =>
  import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);
const LoginPage = lazy(() =>
  import("@/pages/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const SignupPage = lazy(() =>
  import("@/pages/SignupPage").then((m) => ({ default: m.SignupPage })),
);
const NewMeetingPage = lazy(() =>
  import("@/pages/NewMeetingPage").then((m) => ({ default: m.NewMeetingPage })),
);
const AdminDashboardPage = lazy(() =>
  import("@/pages/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <LoaderCircle className="w-8 h-8 animate-spin text-primary" />
  </div>
);

const router = createBrowserRouter([
  {
    path: "/login",
    element: (
      <PublicRoute>
        <Suspense fallback={<PageLoader />}>
          <LoginPage />
        </Suspense>
      </PublicRoute>
    ),
  },
  {
    path: "/signup",
    element: (
      <PublicRoute>
        <Suspense fallback={<PageLoader />}>
          <SignupPage />
        </Suspense>
      </PublicRoute>
    ),
  },
  {
    path: "/unauthorized",
    element: <div className="p-8 text-center text-red-500">Access Denied</div>,
  },

  // 2. СТРАНИЦЫ С САЙДБАРОМ (Обернуты в AppLayout)
  {
    element: <RootLayout />, // Внутри AppLayout находится единственный <Outlet />
    children: [
      // === ПУБЛИЧНАЯ ССЫЛКА (Доступна гостям) ===
      {
        path: "/share/:id",
        element: (
          <Suspense fallback={<PageLoader />}>
            <MeetingDetailsPage />
          </Suspense>
        ),
      },

      // === ЗАЩИЩЕННЫЕ СТРАНИЦЫ (Требуют авторизации) ===
      {
        index: true, // Это эквивалент path: "/", означает главную страницу
        element: (
          <ProtectedRoute requiredRole={["user", "admin"]}>
            <Suspense fallback={<PageLoader />}>
              <MeetingsListPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: "/meetings/new",
        element: (
          <ProtectedRoute requiredRole={["user", "admin"]}>
            <Suspense fallback={<PageLoader />}>
              <NewMeetingPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: "/meetings/:id",
        element: (
          <ProtectedRoute requiredRole={["user", "admin"]}>
            <Suspense fallback={<PageLoader />}>
              <MeetingDetailsPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: "/settings",
        element: (
          <ProtectedRoute requiredRole={["user", "admin"]}>
            <Suspense fallback={<PageLoader />}>
              <SettingsPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },

      // === АДМИНСКАЯ ЗОНА ===
      {
        path: "/admin",
        element: (
          <ProtectedRoute requiredRole={["admin"]}>
            <Suspense fallback={<PageLoader />}>
              <AdminDashboardPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      // === 404 ===
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Helmet>
        <title>
          AI Meeting Assistant - Transcribe and Analyze Your Meetings
        </title>
        <meta
          name="description"
          content="AI-powered tool to transcribe, summarize and analyze your meetings. Stay organized and never miss a detail."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content="AI Meeting Assistant" />
        <meta
          property="og:description"
          content="Transcribe and analyze your meetings with AI."
        />
        <meta property="og:type" content="website" />
      </Helmet>
      <AuthProvider>
        <AudioProvider>
          <SidebarProvider>
            <RouterProvider router={router} />
          </SidebarProvider>
        </AudioProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
