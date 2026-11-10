import { Home, Search, Library, User, Clapperboard } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/home", icon: Home, label: "Home" },
  { path: "/search", icon: Search, label: "Search" },
  { path: "/snippets", icon: Clapperboard, label: "Snippets" },
  { path: "/library", icon: Library, label: "Your Library" },
  { path: "/profile", icon: User, label: "Profile" },
];

export function BottomNav() {
  const location = useLocation();
  if (["/now-playing", "/lyrics", "/ai-dj", "/snippets"].includes(location.pathname)) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-background via-background/95 to-background/60 backdrop-blur-xl"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex h-14 max-w-md items-center justify-around px-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink key={item.path} to={item.path} className="flex flex-1 flex-col items-center gap-0.5 py-1">
              <motion.div whileTap={{ scale: 0.85 }}>
                <item.icon className={cn("h-[22px] w-[22px] transition-colors", isActive ? "text-foreground" : "text-muted-foreground")} strokeWidth={isActive ? 2.6 : 1.8} />
              </motion.div>
              <span className={cn("text-[10px] font-medium", isActive ? "text-foreground" : "text-muted-foreground")}>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
