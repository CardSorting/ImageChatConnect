import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Palette, Package, MessageCircle, Menu, User } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface MobileNavigationProps {
  activeTab?: 'chat' | 'sessions' | 'profile';
  onTabChange?: (tab: 'chat' | 'sessions' | 'profile') => void;
  showChatTabs?: boolean;
}

export default function MobileNavigation({ 
  activeTab, 
  onTabChange, 
  showChatTabs = false 
}: MobileNavigationProps) {
  const [location] = useLocation();
  const isMobile = useIsMobile();

  if (!isMobile) return null;

  const isActive = (path: string) => {
    if (path === "/" && (location === "/" || location === "/chat")) return true;
    if (path === "/catalog" && location.startsWith("/catalog")) return true;
    return location === path;
  };

  // If we're on chat page and showChatTabs is true, show chat-specific navigation
  if (showChatTabs && (location === "/" || location === "/chat")) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-t border-gray-200/20 dark:border-gray-700/20">
        <div className="relative flex items-center justify-around py-2">
          {/* Tab Indicator */}
          <div 
            className={`absolute top-0 left-0 h-1 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full transition-transform duration-300 ${
              activeTab === 'chat' ? 'w-1/3 translate-x-0' : 
              activeTab === 'sessions' ? 'w-1/3 translate-x-full' : 
              'w-1/3 translate-x-[200%]'
            }`}
          />
          
          <Button
            variant="ghost"
            className={`flex-1 flex flex-col items-center py-3 space-y-1 rounded-2xl mx-1 transition-all duration-300 ${
              activeTab === 'chat' 
                ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 scale-105' 
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
            onClick={() => onTabChange?.('chat')}
          >
            <div className={`transition-transform duration-200 ${activeTab === 'chat' ? 'scale-110' : ''}`}>
              <MessageCircle className="h-5 w-5" />
            </div>
            <span className={`text-xs font-medium transition-all duration-200 ${
              activeTab === 'chat' ? 'font-semibold' : ''
            }`}>
              Chat
            </span>
          </Button>
          
          <Button
            variant="ghost"
            className={`flex-1 flex flex-col items-center py-3 space-y-1 rounded-2xl mx-1 transition-all duration-300 ${
              activeTab === 'sessions' 
                ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 scale-105' 
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
            onClick={() => onTabChange?.('sessions')}
          >
            <div className={`transition-transform duration-200 ${activeTab === 'sessions' ? 'scale-110' : ''}`}>
              <Menu className="h-5 w-5" />
            </div>
            <span className={`text-xs font-medium transition-all duration-200 ${
              activeTab === 'sessions' ? 'font-semibold' : ''
            }`}>
              Sessions
            </span>
          </Button>
          
          <Button
            variant="ghost"
            className={`flex-1 flex flex-col items-center py-3 space-y-1 rounded-2xl mx-1 transition-all duration-300 ${
              activeTab === 'profile' 
                ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 scale-105' 
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
            onClick={() => onTabChange?.('profile')}
          >
            <div className={`transition-transform duration-200 ${activeTab === 'profile' ? 'scale-110' : ''}`}>
              <User className="h-5 w-5" />
            </div>
            <span className={`text-xs font-medium transition-all duration-200 ${
              activeTab === 'profile' ? 'font-semibold' : ''
            }`}>
              Profile
            </span>
          </Button>

          {/* Global Navigation Access */}
          <Link href="/catalog">
            <Button
              variant="ghost"
              className="flex flex-col items-center py-3 space-y-1 rounded-2xl mx-1 transition-all duration-300 text-gray-500 dark:text-gray-500 hover:text-purple-600 dark:hover:text-purple-400"
            >
              <Package className="h-4 w-4" />
              <span className="text-xs font-medium">Catalog</span>
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Default app-wide mobile navigation
  return (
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
  );
}