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
    <div className="group w-full">
      <div className={`flex items-start space-x-4 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        {!isUser && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full flux-gradient flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
        )}
        {isUser && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-yellow-400 to-orange-400 flex items-center justify-center">
            <User className="h-4 w-4 text-white" />
          </div>
        )}
        
        {/* Message Content */}
        <div className="flex-1 space-y-2">
          {isProcessing ? (
            <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-bounce-delayed-1"></div>
                  <div className="w-2 h-2 bg-yellow-500 rounded-full animate-bounce-delayed-2"></div>
                </div>
                <p className="text-gray-700 dark:text-gray-300">{message.content}</p>
              </div>
            </div>
          ) : (
            <div className={`${
              isUser 
                ? 'bg-gray-800 dark:bg-gray-700 text-white rounded-2xl p-4' 
                : 'text-gray-900 dark:text-gray-100'
            }`}>
              {/* Show original image for user messages */}
              {isUser && message.image?.originalUrl && (
                <div className="mb-3">
                  <ImagePreview
                    src={message.image.originalUrl}
                    alt="Original image"
                    className="rounded-lg"
                  />
                </div>
              )}
              
              {/* Show AI response with edited image */}
              {!isUser && message.image?.editedUrl && (
                <div className="mb-4 bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <ImagePreview
                    src={message.image.editedUrl}
                    alt="Edited image"
                    onError={() => setImageError(true)}
                    className="rounded-lg"
                  />
                  
                  {!imageError && (
                    <div className="flex items-center space-x-2 mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                        onClick={() => handleDownload(message.image!.editedUrl!, 'dreambeesart-creation.jpg')}
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Download
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
                        onClick={() => handleShare(message.image!.editedUrl!)}
                      >
                        <Share2 className="h-3 w-3 mr-1" />
                        Share
                      </Button>
                    </div>
                  )}
                </div>
              )}
              
              <div className="prose prose-sm dark:prose-invert max-w-none">
                {message.content}
              </div>
            </div>
          )}
          
          <p className={`text-xs text-gray-500 dark:text-gray-400 ${isUser ? 'text-right' : ''}`}>
            {formatTime(message.createdAt)}
          </p>
        </div>
      </div>
    </div>
  );
}
