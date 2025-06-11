import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Download, Share2, Sparkles, User } from "lucide-react";
import ImagePreview from "./image-preview";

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

interface MessageBubbleProps {
  message: Message;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const [imageError, setImageError] = useState(false);
  const isUser = message.sender === "user";
  const isProcessing = message.type === "processing";

  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async (url: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'DreamBeesArt Creation',
          url: url,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(url);
    }
  };

  const formatTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'h:mm a');
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className={`flex items-start space-x-3 ${isUser ? 'justify-end' : ''}`}>
      {isUser && <div className="flex-1" />}
      
      {!isUser && (
        <div className="flux-gradient w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
      )}
      
      <div className={`flex-1 ${isUser ? 'max-w-lg' : ''}`}>
        <div
          className={`rounded-2xl p-4 ${
            isUser
              ? 'message-bubble-user text-white rounded-tr-md'
              : isProcessing
              ? 'flux-processing border rounded-tl-md'
              : 'message-bubble-ai rounded-tl-md'
          } ${isUser ? '' : 'max-w-lg'}`}
        >
          {isProcessing ? (
            <div className="flex items-center space-x-3">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce-delayed-1"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce-delayed-2"></div>
              </div>
              <p>{message.content}</p>
            </div>
          ) : (
            <>
              {/* Show original image for user messages */}
              {isUser && message.image?.originalUrl && (
                <ImagePreview
                  src={message.image.originalUrl}
                  alt="Original image"
                  className="mb-3"
                />
              )}
              
              {/* Show AI response with edited image */}
              {!isUser && message.image?.editedUrl && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-gray-600 mb-2">EDITED IMAGE:</p>
                  <ImagePreview
                    src={message.image.editedUrl}
                    alt="Edited image"
                    onError={() => setImageError(true)}
                  />
                  
                  {!imageError && (
                    <div className="flex items-center justify-between text-xs text-gray-500 mt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-1 text-xs hover:text-indigo-600"
                        onClick={() => handleDownload(message.image!.editedUrl!, 'dreambeesart-creation.jpg')}
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Download
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-1 text-xs hover:text-indigo-600"
                        onClick={() => handleShare(message.image!.editedUrl!)}
                      >
                        <Share2 className="h-3 w-3 mr-1" />
                        Share
                      </Button>
                    </div>
                  )}
                </div>
              )}
              
              <p className={isUser ? 'text-white' : 'text-gray-800'}>{message.content}</p>
            </>
          )}
        </div>
        
        <p className={`text-xs text-gray-500 mt-1 ${isUser ? 'text-right' : ''}`}>
          {formatTime(message.createdAt)}
        </p>
      </div>
      
      {isUser && (
        <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full flex items-center justify-center flex-shrink-0">
          <User className="h-4 w-4 text-white" />
        </div>
      )}
    </div>
  );
}
