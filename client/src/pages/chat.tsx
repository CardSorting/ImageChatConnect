import { useEffect } from "react";
import ChatContainer from "@/components/chat/chat-container";

export default function Chat() {
  useEffect(() => {
    document.title = "DreamBeesArt - AI Image Editor";
  }, []);

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-white dark:bg-gray-800">
      <ChatContainer />
    </div>
  );
}
