import { MobileSidebar } from "./mobile-sidebar";
import { ThemeToggle } from "./theme-toggle";

export const MobileHeader = () => {
  return (
    <nav className="fixed top-0 z-50 flex h-[50px] w-full items-center border-b bg-brand-500 px-4 lg:hidden">
      <MobileSidebar />
      <div className="ms-auto">
        <ThemeToggle className="text-white hover:bg-white/10 hover:text-white dark:text-white" />
      </div>
    </nav>
  );
};
