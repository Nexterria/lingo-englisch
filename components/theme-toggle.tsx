"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { t } from "@/lib/i18n";

import { Button } from "./ui/button";

type ThemeToggleProps = {
  className?: string;
};

// Follows the "dark" class on <html>, which the init script sets before
// the first paint.
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
};
const getIsDark = () => document.documentElement.classList.contains("dark");

export const ThemeToggle = ({ className }: ThemeToggleProps) => {
  const isDark = useSyncExternalStore(subscribe, getIsDark, () => false);

  const toggleTheme = () => {
    const nextIsDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextIsDark);
    localStorage.setItem("lingo-theme", nextIsDark ? "dark" : "light");
    document.cookie = `lingo-theme=${nextIsDark ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={isDark ? t.nav.themeLight : t.nav.themeDark}
      title={isDark ? t.nav.themeLight : t.nav.themeDark}
      className={className}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
};
