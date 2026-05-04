import { Outlet } from "react-router-dom";
import { Sidebar } from "@/widgets/Sidebar";
import { useAuth } from "@/app/providers/useAuth";
import { AudioPlayer } from "@/shared/ui/AudioPlayer";
import { MobileHeader } from "@/widgets/MobileHeader";

export const RootLayout = () => {
  const { isLoading } = useAuth(); // Оставляем isLoading для плавной загрузки

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-stone-100">
        Loading session...
      </div>
    );
  }

  // !! УБРАНА ПРОВЕРКА isAuthenticated и <Navigate /> !!

  return (
    <div className="h-screen flex flex-col">
      <MobileHeader />
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar теперь виден всем */}
        <Sidebar />
        <main className="flex-1 overflow-y-auto relative pb-20">
          {/* Здесь будут рендериться и публичные, и приватные страницы */}
          <Outlet />
          <AudioPlayer />
        </main>
      </div>
    </div>
  );
};
