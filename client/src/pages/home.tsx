import { useAuth } from "@/hooks/useAuth";
import { useState, useEffect } from "react";
import ChatContainer from "@/components/chat/chat-container";
import MobileNavigation from "@/components/mobile-navigation";
import { useIsMobile } from "@/hooks/use-mobile";

interface AuthUser {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
}

export default function Home() {
  const { user } = useAuth() as { user: AuthUser | null };
  const [activeTab, setActiveTab] = useState<'chat' | 'sessions' | 'profile'>('chat');
  const isMobile = useIsMobile();

  useEffect(() => {
    document.title = "DreamBeesArt - AI Art Studio";
  }, []);

  const handleTabChange = (tab: 'chat' | 'sessions' | 'profile') => {
    setActiveTab(tab);
  };

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <>
      <div className={`overflow-hidden ${
        isMobile 
          ? 'h-[calc(100vh-5rem)] bg-white dark:bg-gray-900' // Full screen minus mobile nav
          : 'h-[calc(100vh-4rem)] bg-white dark:bg-gray-800' // Desktop minus top nav
      }`}>
        <ChatContainer activeTab={activeTab} onTabChange={handleTabChange} />
      </div>
      {isMobile && (
        <MobileNavigation 
          activeTab={activeTab} 
          onTabChange={handleTabChange} 
          showChatTabs={true} 
        />
      )}
    </>
  );
}