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
      <div className={`overflow-hidden bg-white dark:bg-gray-800 ${
        isMobile 
          ? 'h-[calc(100vh-4rem-5rem)]' // Subtract header (4rem) and mobile nav (5rem) heights
          : 'h-[calc(100vh-4rem)]' // Subtract only header height on desktop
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
