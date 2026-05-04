import React, { useCallback, useState } from "react";
import { SidebarContext } from "./SidebarContext";

export const SidebarProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isOpenOnMobile, setIsOpenOnMobile] = useState(false);

  const toggleSidebar = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  const toggleMobileSidebar = useCallback(() => {
    setIsOpenOnMobile((prev) => !prev);
  }, []);

  const value = {
    isCollapsed,
    toggleSidebar,
    isOpenOnMobile,
    toggleMobileSidebar,
  };

  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
};
