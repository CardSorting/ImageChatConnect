import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { X, MessageCircle, Sparkles, User, Settings } from "lucide-react";

interface ChatSession {
  id: number;
  title: string;
  userId: number;
  createdAt: string;
}

interface SidebarProps {
  session?: ChatSession;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ session, isOpen, onClose }: SidebarProps) {
  const SidebarContent = () => (
    <div className="h-full flex flex-col text-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flux-gradient w-7 h-7 rounded flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <h1 className="font-semibold text-white">DreamBeesArt</h1>
          </div>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white hover:bg-gray-800">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* New Chat Button */}
      <div className="p-4">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-gray-300 hover:text-white hover:bg-gray-800 border border-gray-600"
          onClick={() => {
            // Handle new chat functionality
          }}
        >
          <MessageCircle className="h-4 w-4 mr-2" />
          New chat
        </Button>
      </div>
      
      {/* Chat Sessions */}
      <div className="flex-1 px-4 pb-4 overflow-y-auto">
        <div className="space-y-1">
          {session && (
            <div className="p-3 bg-gray-800 rounded-lg border border-gray-700">
              <div className="flex items-center space-x-2">
                <MessageCircle className="h-3 w-3 text-gray-400" />
                <span className="text-sm text-gray-300 truncate">{session.title}</span>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* User Info */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full flex items-center justify-center">
            <User className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-white">Artist</p>
            <p className="text-xs text-gray-400">Creating magic</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 bg-gray-900 dark:bg-gray-950 flex-col">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="left" className="w-64 p-0 bg-gray-900 dark:bg-gray-950 border-gray-700">
          <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  );
}
