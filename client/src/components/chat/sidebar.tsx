import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { X, MessageCircle, Sparkles, User } from "lucide-react";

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
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="flux-gradient w-8 h-8 rounded-lg flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-gray-900">DreamBeesArt</h1>
            <p className="text-xs text-gray-500">AI Image Magic</p>
          </div>
        </div>
      </div>
      
      {/* Chat Sessions */}
      <div className="flex-1 p-4">
        <div className="space-y-2">
          {session && (
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
              <div className="flex items-center space-x-3">
                <MessageCircle className="h-4 w-4 text-indigo-600" />
                <span className="font-medium text-indigo-900">Current Chat</span>
              </div>
              <p className="text-sm text-indigo-600 mt-1">{session.title}</p>
            </div>
          )}
        </div>
      </div>
      
      {/* User Info */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full flex items-center justify-center">
            <User className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-gray-900">Artist</p>
            <p className="text-xs text-gray-500">Creating magic</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:w-64 bg-white border-r border-gray-200 flex-col">
        <SidebarContent />
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  );
}
