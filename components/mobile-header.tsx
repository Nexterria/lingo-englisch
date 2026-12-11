import { MobileSidebar } from "./mobile-sidebar";
import { StreakDisplay } from "./streak-display";
import { ThemeToggle } from "./theme-toggle";

export const MobileHeader = () => {
  return (
    <nav className="fixed top-0 z-50 flex h-[50px] w-full items-center border-b border-brand-600 bg-brand-500 px-4 lg:hidden">
      <MobileSidebar />
      <div className="ms-auto flex items-center gap-2">
        <StreakDisplay />
        <ThemeToggle className="text-white hover:bg-white/10 hover:text-white dark:text-white" />
      </div>
    </nav>
  );
};
