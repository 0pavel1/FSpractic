import { Button } from "@/shared/ui";
import { Menu, Podcast } from "lucide-react";
import { useSidebar } from "@/app/providers";

export const MobileHeader = () => {
  const { toggleMobileSidebar } = useSidebar();
  return (
    <header className="md:hidden sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-stone-100/95 px-4 backdrop-blur-sm">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={toggleMobileSidebar}
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Toggle Menu</span>
      </Button>
      <div className="flex items-center gap-2">
        <Podcast className="h-6 w-6 text-accent" />
        <h1 className="text-lg font-bold tracking-tight text-stone-800">
          MeetingIntel
        </h1>
      </div>
    </header>
  );
};
