import { Home, Search, Library, User, Clapperboard } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/home", icon: Home, label: "Home" },
  { path: "/search", icon: Search, label: "Search" },
  { path: "/snippets", icon: Clapperboard, label: "Snippets" },
  { path: "/library", icon: Library, label: "Library" },
  { path: "/profile", icon: User, label: "Profile" },
];

export function BottomNav() {
  const location = useLocation();

  if (location.pathname === "/now-playing" || location.pathname === "/lyrics" || location.pathname === "/ai-dj" || location.pathname === "/snippets") return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/40 bg-background/90 backdrop-blur-2xl"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex h-16 max-w-md items-center justify-between px-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink key={item.path} to={item.path} className="relative flex flex-1 flex-col items-center gap-1 py-1">
              {isActive && (
                <motion.span
                  layoutId="bottomnav-pill"
                  className="absolute -top-1 h-[3px] w-6 rounded-full bg-primary shadow-[0_0_12px_hsl(var(--primary)/0.8)]"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
              <motion.div whileTap={{ scale: 0.85 }} className={cn("flex h-8 w-12 items-center justify-center rounded-full transition-colors", isActive && "bg-primary/15")}>
                <item.icon className={cn("h-[21px] w-[21px]", isActive ? "text-primary" : "text-muted-foreground")} strokeWidth={isActive ? 2.4 : 1.8} />
              </motion.div>
              <span className={cn("text-[10px] font-semibold", isActive ? "text-foreground" : "text-muted-foreground")}>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
