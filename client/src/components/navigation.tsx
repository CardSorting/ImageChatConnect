import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Palette, Package, Sparkles } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Navigation() {
  const [location] = useLocation();
  const isMobile = useIsMobile();

  const isActive = (path: string) => {
    if (path === "/" && (location === "/" || location === "/chat")) return true;
    if (path === "/catalog" && location.startsWith("/catalog")) return true;
    if (path === "/products" && location.startsWith("/products")) return true;
    return location === path;
  };

  return (
    <>
      {/* Top Navigation */}
      <nav className="border-b bg-white dark:bg-gray-900 sticky top-0 z-50">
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
          </div>
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      {isMobile && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-around py-2 px-4">
            <Link href="/chat">
              <Button
                variant="ghost"
                className={`flex flex-col items-center py-3 space-y-1 rounded-2xl flex-1 mx-1 transition-all duration-300 ${
                  isActive("/") 
                    ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/30' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                <Palette className="h-5 w-5" />
                <span className="text-xs font-medium">AI Studio</span>
              </Button>
            </Link>

            <Link href="/catalog">
              <Button
                variant="ghost"
                className={`flex flex-col items-center py-3 space-y-1 rounded-2xl flex-1 mx-1 transition-all duration-300 ${
                  isActive("/catalog") 
                    ? 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/30' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                <Package className="h-5 w-5" />
                <span className="text-xs font-medium">Catalog</span>
              </Button>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}