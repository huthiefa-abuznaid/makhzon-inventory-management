"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  Shapes,
  ArrowLeftRight,
  TriangleAlert,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  Monitor,
  ChevronLeft,
  ChevronRight,
  Languages,
} from "lucide-react";
import { navigation } from "@/config/navigation";
import { usePreferences } from "@/hooks/use-preferences";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";

const icons = {
  dashboard: LayoutDashboard,
  products: Package,
  categories: Shapes,
  stock: ArrowLeftRight,
  alerts: TriangleAlert,
  settings: Settings,
};

function Navigation({ onNavigate }) {
  const pathname = usePathname();
  const { t, sidebar } = usePreferences();
  const collapsed = sidebar === "collapsed";
  return (
    <nav aria-label={t.navigation} className="grid gap-1">
      {navigation.map((item) => {
        const Icon = icons[item.icon];
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? t[item.key] : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
              active
                ? "bg-primary text-white"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            } ${collapsed ? "justify-center" : ""}`}
          >
            <Icon size={19} aria-hidden="true" />
            {!collapsed && <span>{t[item.key]}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppShell({ children }) {
  const [drawer, setDrawer] = useState(false);
  const { t, language, theme, sidebar, choose } = usePreferences();
  const collapsed = sidebar === "collapsed";

  function switchTheme() {
    const next = theme === "system" ? "light" : theme === "light" ? "dark" : "system";
    choose("theme", next);
  }

  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <aside
        className={`fixed inset-y-0 start-0 z-40 hidden border-e bg-card transition-[width] md:flex md:flex-col ${
          collapsed ? "w-[5.25rem]" : "w-64"
        }`}
      >
        <div className={`flex h-16 items-center border-b px-4 ${collapsed ? "justify-center" : "justify-between"}`}>
          <Logo compact={collapsed} />
        </div>
        <div className="flex-1 p-3">
          <Navigation />
        </div>
        <div className="border-t p-3">
          <Button
            className="w-full border"
            onClick={() => choose("sidebar", collapsed ? "expanded" : "collapsed")}
            aria-label={collapsed ? t.expand : t.collapse}
            title={collapsed ? t.expand : t.collapse}
          >
            {collapsed
              ? (language === "ar" ? <ChevronLeft size={18} /> : <ChevronRight size={18} />)
              : (language === "ar" ? <ChevronRight size={18} /> : <ChevronLeft size={18} />)}
            {!collapsed && <span>{t.collapse}</span>}
          </Button>
        </div>
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label={t.close}
            className="absolute inset-0 bg-slate-950/50"
            onClick={() => setDrawer(false)}
          />
          <aside className="absolute inset-y-0 start-0 flex w-[min(85vw,18rem)] flex-col bg-card shadow-xl">
            <div className="flex h-16 items-center justify-between border-b px-4">
              <Logo />
              <Button aria-label={t.close} onClick={() => setDrawer(false)}>
                <X size={20} />
              </Button>
            </div>
            <div className="flex-1 p-3">
              <Navigation onNavigate={() => setDrawer(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className={`min-h-dvh ${collapsed ? "md:ms-[5.25rem]" : "md:ms-64"}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card/95 px-4 backdrop-blur sm:px-6">
          <Button className="md:hidden" aria-label={t.menu} onClick={() => setDrawer(true)}>
            <Menu size={20} />
          </Button>
          <div className="ms-auto flex items-center gap-2">
            <Button
              className="border"
              aria-label={t.switchLanguage}
              title={t.switchLanguage}
              onClick={() => choose("language", language === "en" ? "ar" : "en")}
            >
              <Languages size={18} />
              <span className="hidden sm:inline">{language === "en" ? "العربية" : "English"}</span>
            </Button>
            <Button className="border" aria-label={t.theme} title={t.theme} onClick={switchTheme}>
              <ThemeIcon size={18} />
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[90rem] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
