import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Palette, Package, Sparkles, LogOut } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/hooks/useAuth";

export default function Navigation() {
  const [location] = useLocation();
  const isMobile = useIsMobile();
  const { user } = useAuth() as { user: { firstName?: string; email?: string } | null };

  const isActive = (path: string) => {
    if (path === "/" && (location === "/" || location === "/chat")) return true;
    if (path === "/catalog" && location.startsWith("/catalog")) return true;
    if (path === "/products" && location.startsWith("/products")) return true;
    return location === path;
  };

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <>
      {/* Top Navigation - Hidden on Mobile */}
      <nav className="border-b bg-white dark:bg-gray-900 sticky top-0 z-50 hidden md:block">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/">
              <div className="flex items-center space-x-2 cursor-pointer">
                <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900 dark:text-white">
                  DreamBeesArt
                </span>
              </div>
            </Link>

            {/* Navigation Links - Hidden on Mobile */}
            <div className="hidden md:flex items-center space-x-1">
              <Link href="/chat">
                <Button 
                  variant={isActive("/") ? "default" : "ghost"}
                  className="flex items-center space-x-2"
                >
                  <Palette className="h-4 w-4" />
                  <span>AI Studio</span>
                  {isActive("/") && <Badge variant="secondary" className="ml-1 text-xs">Live</Badge>}
                </Button>
              </Link>

              <Link href="/catalog">
                <Button 
                  variant={isActive("/catalog") ? "default" : "ghost"}
                  className="flex items-center space-x-2"
                >
                  <Package className="h-4 w-4" />
                  <span>Catalog</span>
                </Button>
              </Link>
            </div>

            {/* User Actions */}
            <div className="flex items-center space-x-4">
              {user && (
                <>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {user.firstName || user.email || 'User'}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    className="flex items-center space-x-2"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>


    </>
  );
}