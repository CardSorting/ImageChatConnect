import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "./sidebar";
import MessageBubble from "./message-bubble";
import ChatInput from "./chat-input";
import { Button } from "@/components/ui/button";
import { Menu, Settings, Trash2, Plus } from "lucide-react";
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
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get all chat sessions
  const { data: sessions = [], isLoading: sessionsLoading } = useQuery<ChatSession[]>({
    queryKey: ["/api/chat/sessions"],
  });

  // Get current session (either selected or first available)
  const currentSession = currentSessionId 
    ? sessions.find(s => s.id === currentSessionId) 
    : sessions[0];

  // Set current session ID when sessions load
  useEffect(() => {
    if (sessions.length > 0 && !currentSessionId) {
      setCurrentSessionId(sessions[0].id);
    }
  }, [sessions, currentSessionId]);

  // Get messages for current session
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ["/api/chat/messages", currentSession?.id],
    enabled: !!currentSession?.id,
  });

  // Create new session mutation
  const createSessionMutation = useMutation({
    mutationFn: async (): Promise<ChatSession> => {
      return apiRequest("POST", "/api/chat/session", {
        title: `DreamBeesArt Studio ${new Date().toLocaleDateString()}`
      });
    },
    onSuccess: (newSession: ChatSession) => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions"] });
      setCurrentSessionId(newSession.id);
      toast({
        title: "New studio created",
        description: "Ready for your next artistic creation.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create new studio.",
        variant: "destructive",
      });
    },
  });

  // Clear chat mutation
  const clearChatMutation = useMutation({
    mutationFn: async () => {
      if (!currentSession) throw new Error("No session");
      return apiRequest("DELETE", `/api/chat/session/${currentSession.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      toast({
        title: "Studio cleared",
        description: "Your chat history has been cleared.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to clear studio.",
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

  const handleCreateNewSession = () => {
    createSessionMutation.mutate();
  };

  const handleSelectSession = (sessionId: number) => {
    setCurrentSessionId(sessionId);
    setSidebarOpen(false);
  };

  if (sessionsLoading) {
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
    sessionId: currentSession?.id || 0,
    type: "text",
    content: "Welcome to DreamBeesArt! 🎨 Upload any image and describe your creative vision. I can add magical elements, transform scenes, change colors, or bring your wildest artistic dreams to life!",
    sender: "ai",
    createdAt: new Date().toISOString(),
  };

  const allMessages = [welcomeMessage, ...messages];

  return (
    <div className="flex h-screen max-h-screen overflow-hidden">
      {/* Sidebar */}
      <Sidebar 
        sessions={sessions}
        currentSession={currentSession}
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        onSelectSession={handleSelectSession}
        onCreateSession={handleCreateNewSession}
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Chat Header */}
        <div className="p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div>
                <h2 className="font-semibold text-gray-900">DreamBeesArt</h2>
                <p className="text-sm text-gray-500">Transform your images with AI magic</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCreateNewSession}
                disabled={createSessionMutation.isPending}
                title="Create new studio"
              >
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearChat}
                disabled={clearChatMutation.isPending}
                title="Clear current studio"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messagesLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="flux-gradient w-6 h-6 rounded-full mx-auto mb-2 animate-pulse"></div>
                <p className="text-sm text-muted-foreground">Loading messages...</p>
              </div>
            </div>
          ) : (
            <>
              {allMessages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Chat Input */}
        <ChatInput 
          sessionId={session?.id} 
          onMessageSent={() => {
            queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
          }} 
        />
      </div>
    </div>
  );
}
