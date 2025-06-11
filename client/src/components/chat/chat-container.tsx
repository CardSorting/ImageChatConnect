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
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  // Get all sessions
  const { data: sessions = [], isLoading: sessionsLoading } = useQuery<ChatSession[]>({
    queryKey: ["/api/chat/sessions"],
  });

  // Get current session (either selected or most recent)
  const { data: session, isLoading: sessionLoading } = useQuery<ChatSession>({
    queryKey: ["/api/chat/session"],
    enabled: !currentSessionId && sessions.length === 0,
  });

  // Use current session ID or fallback to session from default endpoint
  const activeSessionId = currentSessionId || session?.id;

  // Get messages with session ID
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ["/api/chat/messages", activeSessionId],
    queryFn: async () => {
      if (!activeSessionId) return [];
      const response = await apiRequest("GET", `/api/chat/messages/${activeSessionId}`);
      return await response.json();
    },
    enabled: !!activeSessionId,
    staleTime: 1000 * 5, // 5 seconds cache for messages
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });

  // Create new session mutation
  const createSessionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/chat/session");
    },
    onSuccess: async (response) => {
      const newSession = await response.json();
      setCurrentSessionId(newSession.id);
      queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions"] });
      toast({
        title: "New chat created",
        description: "Started a fresh conversation.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create new chat session.",
        variant: "destructive",
      });
    },
  });

  // Delete session mutation
  const deleteSessionMutation = useMutation({
    mutationFn: async (sessionId: number) => {
      return apiRequest("DELETE", `/api/chat/session/${sessionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      
      // Switch to another session or create new one if no sessions left
      const remainingSessions = sessions.filter(s => s.id !== activeSessionId);
      if (remainingSessions.length > 0) {
        setCurrentSessionId(remainingSessions[0].id);
      } else {
        setCurrentSessionId(null);
        createSessionMutation.mutate();
      }
      
      toast({
        title: "Chat deleted",
        description: "The chat session has been deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete chat session.",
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
    if (!Array.isArray(messages) || messages.length === 0) return;
    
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

  const handleDeleteSession = () => {
    if (!activeSessionId) return;
    if (window.confirm("Are you sure you want to delete this chat session?")) {
      deleteSessionMutation.mutate(activeSessionId);
    }
  };

  const handleNewChat = () => {
    createSessionMutation.mutate();
  };

  const handleSelectSession = (sessionId: number) => {
    setCurrentSessionId(sessionId);
    setSidebarOpen(false);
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

  const allMessages = [welcomeMessage, ...(Array.isArray(messages) ? messages : [])];

  const renderMobileProfile = () => (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8 fade-in">
      {/* Profile Header */}
      <div className="text-center space-y-4">
        <div className="relative">
          <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400 rounded-3xl flex items-center justify-center mx-auto shadow-2xl ring-4 ring-yellow-400/20">
            <User className="h-12 w-12 text-white" />
          </div>
          <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-400 rounded-full flex items-center justify-center shadow-lg">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Creative Artist</h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Crafting dreams with AI magic</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-effect rounded-2xl p-4 text-center border border-gray-200/30 dark:border-gray-700/30">
          <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{Array.isArray(messages) ? messages.length : 0}</div>
          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Creations</div>
        </div>
        <div className="glass-effect rounded-2xl p-4 text-center border border-gray-200/30 dark:border-gray-700/30">
          <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">Pro</div>
          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Artist Level</div>
        </div>
      </div>

      {/* Session Info */}
      <div className="glass-effect rounded-3xl p-6 border border-gray-200/30 dark:border-gray-700/30 shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">Active Session</h3>
        </div>
        {session && (
          <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-2xl">
            <MessageCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
            <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">{session.title}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="space-y-4">
        <Button
          variant="outline"
          className="w-full justify-start haptic-feedback p-4 h-auto rounded-2xl border-2 hover:border-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-950/30 transition-all duration-300"
          onClick={handleDeleteSession}
          disabled={deleteSessionMutation.isPending}
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
              <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
            <div className="text-left">
              <div className="font-medium text-gray-900 dark:text-gray-100">Clear History</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Start fresh with a new canvas</div>
            </div>
          </div>
        </Button>
        
        <Button 
          variant="outline" 
          className="w-full justify-start haptic-feedback p-4 h-auto rounded-2xl border-2 hover:border-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-950/30 transition-all duration-300"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
              <Settings className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="text-left">
              <div className="font-medium text-gray-900 dark:text-gray-100">Preferences</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Customize your studio experience</div>
            </div>
          </div>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen max-h-screen overflow-hidden bg-white dark:bg-gray-800">
      {/* Desktop Sidebar */}
      {!isMobile && (
        <Sidebar 
          sessions={sessions}
          currentSessionId={activeSessionId}
          onSelectSession={handleSelectSession}
          onNewChat={handleNewChat}
          onDeleteSession={handleDeleteSession}
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)} 
        />
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Mobile Header */}
        {isMobile && (
          <div className="glass-effect sticky top-0 z-50 slide-up">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center space-x-3">
                <div className="flux-gradient w-8 h-8 rounded-full flex items-center justify-center neural-pulse">
                  <Sparkles className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h1 className="font-bold text-gray-900 dark:text-gray-100">DreamBeesArt</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">AI Art Studio</p>
                </div>
              </div>
              {activeTab === 'chat' && (
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleNewChat}
                    disabled={createSessionMutation.isPending}
                    className="haptic-feedback text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleDeleteSession}
                    disabled={deleteSessionMutation.isPending}
                    className="haptic-feedback text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto momentum-scroll gpu-accelerated">
          {!isMobile || activeTab === 'chat' ? (
            <div className={`max-w-3xl mx-auto ${isMobile ? 'px-3 py-4' : 'px-4 py-8'}`}>
              {messagesLoading ? (
                <div className="flex items-center justify-center h-96">
                  <div className="text-center scale-in">
                    <div className="relative">
                      <div className="flux-gradient w-12 h-12 rounded-2xl mx-auto mb-4 neural-pulse flex items-center justify-center shadow-lg">
                        <Sparkles className="h-6 w-6 text-white" />
                      </div>
                      <div className="absolute inset-0 flux-gradient w-12 h-12 rounded-2xl mx-auto animate-ping opacity-20"></div>
                    </div>
                    <p className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Awakening the studio...</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Preparing your creative workspace</p>
                  </div>
                </div>
              ) : (
                <div className={`${isMobile ? 'space-y-6' : 'space-y-8'}`}>
                  {allMessages.map((message, index) => (
                    <div 
                      key={message.id} 
                      className="message-enter"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <MessageBubble message={message} />
                    </div>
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
                sessionId={activeSessionId} 
                onMessageSent={() => {
                  queryClient.invalidateQueries({ queryKey: ["/api/chat/messages", activeSessionId] });
                }} 
              />
            </div>
          </div>
        )}

        {/* Mobile Bottom Navigation */}
        {isMobile && (
          <div className="glass-effect border-t border-gray-200/20 dark:border-gray-700/20 pb-safe">
            <div className="relative flex items-center justify-around py-2">
              {/* Tab Indicator */}
              <div 
                className={`absolute top-0 left-0 h-1 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full tab-indicator ${
                  activeTab === 'chat' ? 'w-1/2 translate-x-0' : 'w-1/2 translate-x-full'
                }`}
              />
              
              <Button
                variant="ghost"
                className={`haptic-feedback flex-1 flex flex-col items-center py-3 space-y-1 rounded-2xl mx-2 transition-all duration-300 ${
                  activeTab === 'chat' 
                    ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 scale-105' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
                onClick={() => setActiveTab('chat')}
              >
                <div className={`transition-transform duration-200 ${activeTab === 'chat' ? 'scale-110' : ''}`}>
                  <MessageCircle className="h-5 w-5" />
                </div>
                <span className={`text-xs font-medium transition-all duration-200 ${
                  activeTab === 'chat' ? 'font-semibold' : ''
                }`}>
                  Studio
                </span>
              </Button>
              
              <Button
                variant="ghost"
                className={`haptic-feedback flex-1 flex flex-col items-center py-3 space-y-1 rounded-2xl mx-2 transition-all duration-300 ${
                  activeTab === 'profile' 
                    ? 'text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 scale-105' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
                onClick={() => setActiveTab('profile')}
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
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
