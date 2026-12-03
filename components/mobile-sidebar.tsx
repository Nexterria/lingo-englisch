import { Menu } from "lucide-react";

import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { locale } from "@/lib/i18n";

import { Sidebar } from "./sidebar";

export const MobileSidebar = () => {
  return (
    <Sheet>
      <SheetTrigger>
        <Menu className="text-white" />
      </SheetTrigger>

      <SheetContent
        className="z-[100] p-0"
        side={locale.dir === "rtl" ? "right" : "left"}
      >
        <Sidebar />
      </SheetContent>
    </Sheet>
  );
};
