import { useEffect, useState } from "react";
import ChatContainer from "@/components/chat/chat-container";
import MobileNavigation from "@/components/mobile-navigation";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Chat() {
  const [activeTab, setActiveTab] = useState<'chat' | 'sessions' | 'profile'>('chat');
  const isMobile = useIsMobile();

  useEffect(() => {
    document.title = "DreamBeesArt - AI Image Editor";
  }, []);

  const handleTabChange = (tab: 'chat' | 'sessions' | 'profile') => {
    setActiveTab(tab);
  };

  return (
    <>
      <div className={`overflow-hidden ${
        isMobile 
          ? 'h-[calc(100vh-5rem)] bg-white dark:bg-gray-900' // Full screen minus mobile nav
          : 'h-[calc(100vh-4rem)] bg-white dark:bg-gray-800' // Desktop with header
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
