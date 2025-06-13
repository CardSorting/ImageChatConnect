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

  return (
    <>
      <div className="h-screen max-h-screen overflow-hidden bg-white dark:bg-gray-800">
        <ChatContainer activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
      {isMobile && (
        <MobileNavigation 
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
          showChatTabs={true} 
        />
      )}
    </>
  );
}
