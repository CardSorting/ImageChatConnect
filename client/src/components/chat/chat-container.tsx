import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "./sidebar";
import MessageBubble from "./message-bubble";
import ChatInput from "./chat-input";
import { Button } from "@/components/ui/button";
import { Menu, Settings, Trash2, MessageCircle, Sparkles, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";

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
  const [activeTab, setActiveTab] = useState<'chat' | 'profile'>('chat');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isMobile = useIsMobile();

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

  const renderMobileProfile = () => (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Profile Header */}
      <div className="text-center">
        <div className="w-20 h-20 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="h-10 w-10 text-white" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Artist</h2>
        <p className="text-gray-600 dark:text-gray-400">Creating magic with DreamBeesArt</p>
      </div>

      {/* Session Info */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
        <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Current Session</h3>
        {session && (
          <div className="flex items-center space-x-2">
            <MessageCircle className="h-4 w-4 text-gray-500 dark:text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-300">{session.title}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="space-y-3">
        <Button
          variant="outline"
          className="w-full justify-start"
          onClick={handleClearChat}
          disabled={clearChatMutation.isPending}
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Clear Chat History
        </Button>
        <Button variant="outline" className="w-full justify-start">
          <Settings className="h-4 w-4 mr-2" />
          Settings
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen max-h-screen overflow-hidden bg-white dark:bg-gray-800">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <Sidebar 
          session={session} 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)} 
        />
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Mobile Header */}
        {isMobile && (
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <div className="flex items-center space-x-3">
              <div className="flux-gradient w-8 h-8 rounded-full flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <h1 className="font-semibold text-gray-900 dark:text-gray-100">DreamBeesArt</h1>
            </div>
            {activeTab === 'chat' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearChat}
                disabled={clearChatMutation.isPending}
                className="text-gray-600 dark:text-gray-400"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto">
          {!isMobile || activeTab === 'chat' ? (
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
          ) : (
            renderMobileProfile()
          )}
        </div>

        {/* Chat Input (only show on chat tab for mobile) */}
        {(!isMobile || activeTab === 'chat') && (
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
        )}

        {/* Mobile Bottom Navigation */}
        {isMobile && (
          <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-around py-2">
              <Button
                variant="ghost"
                className={`flex-1 flex flex-col items-center py-3 space-y-1 ${
                  activeTab === 'chat' 
                    ? 'text-yellow-600 dark:text-yellow-400' 
                    : 'text-gray-600 dark:text-gray-400'
                }`}
                onClick={() => setActiveTab('chat')}
              >
                <MessageCircle className="h-5 w-5" />
                <span className="text-xs font-medium">Chat</span>
              </Button>
              <Button
                variant="ghost"
                className={`flex-1 flex flex-col items-center py-3 space-y-1 ${
                  activeTab === 'profile' 
                    ? 'text-yellow-600 dark:text-yellow-400' 
                    : 'text-gray-600 dark:text-gray-400'
                }`}
                onClick={() => setActiveTab('profile')}
              >
                <User className="h-5 w-5" />
                <span className="text-xs font-medium">Profile</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
