import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "./sidebar";
import MessageBubble from "./message-bubble";
import ChatInput from "./chat-input";
import { Button } from "@/components/ui/button";
import { Menu, Settings, Trash2, MessageCircle, Sparkles, User, Package } from "lucide-react";
import { Link } from "wouter";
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

interface ChatContainerProps {
  activeTab?: 'chat' | 'sessions' | 'profile';
  onTabChange?: (tab: 'chat' | 'sessions' | 'profile') => void;
}

export default function ChatContainer({ 
  activeTab = 'chat', 
  onTabChange 
}: ChatContainerProps = {}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Initialize session ID from localStorage for persistence across refreshes
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(() => {
    const saved = localStorage.getItem('currentSessionId');
    return saved ? parseInt(saved) : null;
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isMobile = useIsMobile();

  // Save current session ID to localStorage whenever it changes
  useEffect(() => {
    if (currentSessionId) {
      localStorage.setItem('currentSessionId', currentSessionId.toString());
    } else {
      localStorage.removeItem('currentSessionId');
    }
  }, [currentSessionId]);

  // Get all sessions
  const { data: sessions = [], isLoading: sessionsLoading } = useQuery<ChatSession[]>({
    queryKey: ["/api/chat/sessions"],
    staleTime: 1000 * 30, // Cache for 30 seconds
    gcTime: 1000 * 60 * 5, // Keep in cache for 5 minutes
  });

  // Get current session (either selected or most recent)
  const { data: session, isLoading: sessionLoading } = useQuery<ChatSession>({
    queryKey: ["/api/chat/session"],
    enabled: !currentSessionId && sessions.length === 0,
  });

  // Use current session ID or fallback to session from default endpoint
  const activeSessionId = currentSessionId || session?.id;

  // Auto-switch to newest session when sessions change (e.g., from product customization)
  useEffect(() => {
    if (sessions.length > 0) {
      const mostRecentSession = sessions[0]; // Sessions are ordered by createdAt desc
      
      // If we don't have a current session selected, use the most recent one
      if (!currentSessionId) {
        console.log(`Setting initial session: ${mostRecentSession.id}`);
        setCurrentSessionId(mostRecentSession.id);
        return;
      }
      
      // Check if our current session still exists in the sessions list
      const currentSessionExists = sessions.find(s => s.id === currentSessionId);
      if (!currentSessionExists) {
        console.log(`Current session ${currentSessionId} no longer exists, switching to: ${mostRecentSession.id}`);
        setCurrentSessionId(mostRecentSession.id);
        return;
      }
      
      // Check for newer sessions only if we're in a product customization flow
      // (determined by checking if there's a much newer session within the last minute)
      const currentSession = sessions.find(s => s.id === currentSessionId);
      if (currentSession && mostRecentSession.id !== currentSessionId) {
        const timeDiff = new Date(mostRecentSession.createdAt).getTime() - new Date(currentSession.createdAt).getTime();
        const oneMinute = 60 * 1000;
        
        if (timeDiff > 0 && timeDiff < oneMinute) {
          console.log(`Switching to new session from product customization: ${mostRecentSession.id}`);
          setCurrentSessionId(mostRecentSession.id);
        }
      }
    }
  }, [sessions, currentSessionId]);

  // Get messages with session ID
  const { data: messages = [], isLoading: messagesLoading, refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ["/api/chat/messages", activeSessionId],
    queryFn: async () => {
      if (!activeSessionId) return [];
      const response = await apiRequest("GET", `/api/chat/messages/${activeSessionId}`);
      return await response.json();
    },
    enabled: !!activeSessionId,
    staleTime: 1000 * 15, // Cache for 15 seconds
    refetchOnWindowFocus: false,
    refetchInterval: false, // Disable automatic refetching
  });

  // WebSocket connection for real-time updates
  useEffect(() => {
    if (!activeSessionId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname;
    const port = window.location.port || (protocol === "wss:" ? "443" : "80");
    const wsUrl = `${protocol}//${host}:${port}/ws`;
    
    console.log(`Attempting WebSocket connection to: ${wsUrl}`);
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log("WebSocket connected");
      // Subscribe to session updates
      socket.send(JSON.stringify({
        type: 'subscribe',
        sessionId: activeSessionId
      }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'ai_processing_complete') {
          console.log("AI processing complete for session", data.sessionId);
          
          // If it's for the current session, refresh messages
          if (data.sessionId === activeSessionId) {
            console.log("Refreshing messages for current session");
            queryClient.invalidateQueries({ queryKey: ["/api/chat/messages", activeSessionId] });
          } else {
            // If it's for a different session, switch to that session automatically
            console.log("Switching to session with completed processing:", data.sessionId);
            setCurrentSessionId(data.sessionId);
            // Also refresh sessions list to ensure it's up to date
            queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions"] });
            queryClient.invalidateQueries({ queryKey: ["/api/chat/messages", data.sessionId] });
            
            // Show notification about the automatic switch
            toast({
              title: "AI Processing Complete!",
              description: "Switched to show your completed customization.",
            });
          }
        } else if (data.type === 'new_session_created') {
          console.log("New session created:", data.sessionId);
          
          // Refresh sessions list to show the new session
          queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions"] });
          
          // Switch to the new session automatically
          setCurrentSessionId(data.sessionId);
          
          // Show notification
          toast({
            title: "New Chat Created",
            description: data.session?.title || "Ready for your next creation!",
          });
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    };

    socket.onclose = () => {
      console.log("WebSocket disconnected");
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    return () => {
      socket.close();
    };
  }, [activeSessionId, queryClient]);

  // Create new session mutation
  const createSessionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/chat/session");
    },
    onSuccess: async (response) => {
      const newSession = await response.json();
      
      // Optimistically update the sessions list
      queryClient.setQueryData<ChatSession[]>(["/api/chat/sessions"], (oldSessions) => {
        return oldSessions ? [newSession, ...oldSessions] : [newSession];
      });
      
      setCurrentSessionId(newSession.id);
      
      if (!isMobile) {
        toast({
          title: "New chat created",
          description: newSession.title,
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create new chat session.",
        variant: "destructive",
      });
    },
    retry: false,
  });

  // Delete session mutation
  const deleteSessionMutation = useMutation({
    mutationFn: async (sessionId: number) => {
      return apiRequest("DELETE", `/api/chat/session/${sessionId}`);
    },
    onSuccess: async (_, sessionId) => {
      // Optimistically update the sessions list
      queryClient.setQueryData<ChatSession[]>(["/api/chat/sessions"], (oldSessions) => {
        return oldSessions ? oldSessions.filter(s => s.id !== sessionId) : [];
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      
      // Switch to another session or create new one if no sessions left
      const remainingSessions = sessions.filter(s => s.id !== sessionId);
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

  // Poll for message updates only when there are processing messages and we're the active session
  useEffect(() => {
    if (!Array.isArray(messages) || messages.length === 0 || !activeSessionId) return;
    
    const hasProcessingMessages = messages.some(
      (msg) => msg.type === "processing" || msg.image?.status === "processing"
    );

    if (hasProcessingMessages) {
      // Only poll if this is the current active session to avoid conflicts
      const interval = setInterval(() => {
        // Double-check we're still the active session before polling
        if (activeSessionId === currentSessionId) {
          refetchMessages();
        }
      }, 15000); // Increased to 15 seconds to reduce server load

      return () => clearInterval(interval);
    }
  }, [messages, refetchMessages, activeSessionId, currentSessionId]);

  const handleDeleteSession = (sessionId: number) => {
    deleteSessionMutation.mutate(sessionId);
  };

  const handleNewChat = () => {
    if (!createSessionMutation.isPending) {
      createSessionMutation.mutate();
    }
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

  const renderMobileSessions = () => (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6 fade-in">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-400 via-purple-400 to-pink-400 rounded-2xl flex items-center justify-center shadow-lg">
            <MessageCircle className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Chat Sessions</h2>
        </div>
        <p className="text-gray-600 dark:text-gray-400">Manage your creative conversations</p>
      </div>

      {/* New Chat Button */}
      <Button
        className="w-full haptic-feedback p-4 h-auto rounded-2xl bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleNewChat}
        disabled={createSessionMutation.isPending}
      >
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <MessageCircle className="h-5 w-5 text-white" />
          </div>
          <div className="text-left">
            <div className="font-medium">New Chat Session</div>
            <div className="text-xs opacity-90">Start a fresh creative conversation</div>
          </div>
        </div>
      </Button>

      {/* Sessions List */}
      <div className="space-y-3">
        {sessions.map((session) => (
          <div 
            key={session.id}
            className={`glass-effect rounded-2xl p-4 border transition-all duration-300 cursor-pointer ${
              currentSessionId === session.id 
                ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 scale-[1.02]' 
                : 'border-gray-200/30 dark:border-gray-700/30 hover:border-yellow-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
            }`}
            onClick={() => {
              setCurrentSessionId(session.id);
              onTabChange?.('chat');
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 flex-1">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  currentSessionId === session.id 
                    ? 'bg-yellow-100 dark:bg-yellow-900/30' 
                    : 'bg-gray-100 dark:bg-gray-800'
                }`}>
                  <MessageCircle className={`h-5 w-5 ${
                    currentSessionId === session.id 
                      ? 'text-yellow-600 dark:text-yellow-400' 
                      : 'text-gray-600 dark:text-gray-400'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`font-medium truncate ${
                    currentSessionId === session.id 
                      ? 'text-gray-900 dark:text-gray-100' 
                      : 'text-gray-700 dark:text-gray-300'
                  }`}>
                    {session.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(session.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-red-500 p-2"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteSession(session.id);
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        
        {sessions.length === 0 && (
          <div className="text-center text-gray-400 mt-12">
            <MessageCircle className="h-16 w-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">No chat sessions yet</p>
            <p className="text-sm mt-2">Create your first chat to get started</p>
          </div>
        )}
      </div>
    </div>
  );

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
          onClick={() => activeSessionId && handleDeleteSession(activeSessionId)}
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
    <div className={`flex h-full max-h-full overflow-hidden ${
      isMobile ? 'bg-white dark:bg-gray-900' : 'bg-white dark:bg-gray-800'
    }`}>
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
          <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-50">
            <div className={`flex items-center justify-between ${
              isMobile ? 'px-4 py-3' : 'p-4'
            }`}>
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
                  <Link href="/catalog">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="haptic-feedback text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl"
                    >
                      <Package className="h-4 w-4" />
                    </Button>
                  </Link>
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
                    onClick={() => activeSessionId && handleDeleteSession(activeSessionId)}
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
          {!isMobile ? (
            <div className="max-w-3xl mx-auto px-4 py-8">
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
                <div className="space-y-8">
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
            <>
              {activeTab === 'chat' && (
                <div className="px-0">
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
                    <div className="space-y-3 px-3 py-2">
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
              )}
              {activeTab === 'sessions' && renderMobileSessions()}
              {activeTab === 'profile' && renderMobileProfile()}
            </>
          )}
        </div>

        {/* Chat Input (only show on chat tab for mobile) */}
        {(!isMobile || activeTab === 'chat') && (
          <div className={`border-t border-gray-200 dark:border-gray-700 ${
            isMobile ? 'bg-white dark:bg-gray-900' : 'bg-white dark:bg-gray-800'
          }`}>
            <div className={isMobile ? '' : 'max-w-3xl mx-auto'}>
              <ChatInput 
                sessionId={activeSessionId} 
                onMessageSent={() => {
                  queryClient.invalidateQueries({ queryKey: ["/api/chat/messages", activeSessionId] });
                }} 
              />
            </div>
          </div>
        )}


      </div>
    </div>
  );
}
