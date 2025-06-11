import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "./sidebar";
import MessageBubble from "./message-bubble";
import ChatInput from "./chat-input";
import { Button } from "@/components/ui/button";
import { Menu, Settings, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ChatSession {
  id: number;
  title: string;
  userId: number;
  createdAt: string;
}

interface Message {
  id: number;
  sessionId: number;
  type: "text" | "image" | "processing";
  content: string;
  sender: "user" | "ai";
  metadata?: any;
  createdAt: string;
  image?: {
    id: number;
    originalUrl?: string;
    editedUrl?: string;
    prompt?: string;
    status: "uploading" | "processing" | "completed" | "error";
  };
}

export default function ChatContainer() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get chat session
  const { data: session, isLoading: sessionLoading } = useQuery<ChatSession>({
    queryKey: ["/api/chat/session"],
  });

  // Get messages
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ["/api/chat/messages", session?.id],
    enabled: !!session?.id,
  });

  // Clear chat mutation
  const clearChatMutation = useMutation({
    mutationFn: async () => {
      if (!session) throw new Error("No session");
      return apiRequest("DELETE", `/api/chat/session/${session.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/session"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      toast({
        title: "Chat cleared",
        description: "Your chat history has been cleared.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to clear chat.",
        variant: "destructive",
      });
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Poll for message updates every 2 seconds when there are processing messages
  useEffect(() => {
    const hasProcessingMessages = messages.some(
      (msg) => msg.type === "processing" || msg.image?.status === "processing"
    );

    if (hasProcessingMessages) {
      const interval = setInterval(() => {
        refetchMessages();
      }, 2000);

      return () => clearInterval(interval);
    }
  }, [messages, refetchMessages]);

  const handleClearChat = () => {
    if (window.confirm("Are you sure you want to clear the chat?")) {
      clearChatMutation.mutate();
    }
  };

  if (sessionLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <div className="flux-gradient w-8 h-8 rounded-full mx-auto mb-4 animate-pulse"></div>
          <p className="text-muted-foreground">Loading chat...</p>
        </div>
      </div>
    );
  }

  const welcomeMessage: Message = {
    id: 0,
    sessionId: session?.id || 0,
    type: "text",
    content: "Welcome to DreamBeesArt! 🎨 Upload any image and describe your creative vision. I can add magical elements, transform scenes, change colors, or bring your wildest artistic dreams to life!",
    sender: "ai",
    createdAt: new Date().toISOString(),
  };

  const allMessages = [welcomeMessage, ...messages];

  return (
    <div className="flex h-screen max-h-screen overflow-hidden bg-white dark:bg-gray-800">
      {/* Sidebar */}
      <Sidebar 
        session={session} 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Mobile menu button */}
        <div className="lg:hidden absolute top-4 left-4 z-10">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            className="bg-white dark:bg-gray-800 shadow-md"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-3xl mx-auto px-4 py-8">
            {messagesLoading ? (
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <div className="flux-gradient w-6 h-6 rounded-full mx-auto mb-2 animate-pulse"></div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Loading messages...</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {allMessages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Chat Input */}
        <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <div className="max-w-3xl mx-auto">
            <ChatInput 
              sessionId={session?.id} 
              onMessageSent={() => {
                queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
              }} 
            />
          </div>
        </div>
      </div>
    </div>
  );
}
