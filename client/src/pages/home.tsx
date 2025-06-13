import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { LogOut, User } from "lucide-react";
import ChatContainer from "@/components/chat/chat-container";

interface AuthUser {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
}

export default function Home() {
  const { user } = useAuth() as { user: AuthUser | null };

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <div className="h-screen">
      <ChatContainer />
    </div>
  );
}