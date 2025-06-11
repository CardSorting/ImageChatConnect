import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Download, Share2, Sparkles, User } from "lucide-react";
import ImagePreview from "./image-preview";
import { useIsMobile } from "@/hooks/use-mobile";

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
  const isMobile = useIsMobile();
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
    <div className={`group w-full message-enter ${isMobile ? 'px-2' : ''}`}>
      <div className={`flex items-start ${isMobile ? 'space-x-3' : 'space-x-4'} ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        {!isUser && (
          <div className={`flex-shrink-0 ${isMobile ? 'w-8 h-8' : 'w-10 h-10'} rounded-2xl flux-gradient flex items-center justify-center shadow-lg ring-2 ring-white dark:ring-gray-800 ${isMobile ? 'mt-1' : ''}`}>
            <Sparkles className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'} text-white`} />
          </div>
        )}
        {isUser && (
          <div className={`flex-shrink-0 ${isMobile ? 'w-8 h-8' : 'w-10 h-10'} rounded-2xl bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400 flex items-center justify-center shadow-lg ring-2 ring-white dark:ring-gray-800 ${isMobile ? 'mt-1' : ''}`}>
            <User className={`${isMobile ? 'h-4 w-4' : 'h-5 w-5'} text-white`} />
          </div>
        )}
        
        {/* Message Content */}
        <div className={`flex-1 space-y-3 ${isMobile ? 'max-w-[82%]' : 'max-w-[85%]'}`}>
          {isProcessing ? (
            <div className={`glass-effect ${isMobile ? 'rounded-2xl p-4' : 'rounded-3xl p-6'} border border-yellow-200/50 dark:border-yellow-700/50 scale-in`}>
              <div className={`flex items-center ${isMobile ? 'space-x-3' : 'space-x-4'}`}>
                <div className="flex space-x-2">
                  <div className={`${isMobile ? 'w-2 h-2' : 'w-3 h-3'} bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full animate-bounce`}></div>
                  <div className={`${isMobile ? 'w-2 h-2' : 'w-3 h-3'} bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full animate-bounce-delayed-1`}></div>
                  <div className={`${isMobile ? 'w-2 h-2' : 'w-3 h-3'} bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full animate-bounce-delayed-2`}></div>
                </div>
                <p className={`text-gray-700 dark:text-gray-300 font-medium ${isMobile ? 'text-sm' : ''}`}>{message.content}</p>
              </div>
            </div>
          ) : (
            <div className={`transition-all duration-300 hover:shadow-lg ${
              isUser 
                ? `bg-gradient-to-br from-gray-800 to-gray-900 dark:from-gray-700 dark:to-gray-800 text-white ${isMobile ? 'rounded-2xl rounded-tr-lg p-4' : 'rounded-3xl rounded-tr-lg p-5'} shadow-xl` 
                : 'text-gray-900 dark:text-gray-100'
            }`}>
              {/* Show original image for user messages */}
              {isUser && message.image?.originalUrl && (
                <div className={isMobile ? "mb-3" : "mb-4"}>
                  <ImagePreview
                    src={message.image.originalUrl}
                    alt="Original image"
                    className={`${isMobile ? 'rounded-xl' : 'rounded-2xl'} shadow-lg ring-1 ring-black/10 dark:ring-white/10`}
                  />
                </div>
              )}
              
              {/* Show AI response with edited image */}
              {!isUser && message.image?.editedUrl && (
                <div className={`${isMobile ? 'mb-4' : 'mb-6'} glass-effect ${isMobile ? 'rounded-2xl p-4' : 'rounded-3xl p-6'} border border-gray-200/30 dark:border-gray-700/30 shadow-xl`}>
                  <div className={isMobile ? "mb-3" : "mb-4"}>
                    <div className={`flex items-center space-x-2 ${isMobile ? 'mb-2' : 'mb-3'}`}>
                      <div className={`${isMobile ? 'w-1.5 h-1.5' : 'w-2 h-2'} bg-gradient-to-r from-green-400 to-emerald-500 rounded-full`}></div>
                      <span className={`${isMobile ? 'text-xs' : 'text-xs'} font-semibold text-green-600 dark:text-green-400 uppercase tracking-wide`}>
                        AI Creation Complete
                      </span>
                    </div>
                    <ImagePreview
                      src={message.image.editedUrl}
                      alt="Edited image"
                      onError={() => setImageError(true)}
                      className={`${isMobile ? 'rounded-xl' : 'rounded-2xl'} shadow-2xl ring-1 ring-black/10 dark:ring-white/10 hover:shadow-3xl transition-shadow duration-300`}
                    />
                  </div>
                  
                  {!imageError && (
                    <div className={`flex ${isMobile ? 'flex-col space-y-3' : 'items-center justify-between'} pt-3 border-t border-gray-200/50 dark:border-gray-600/50`}>
                      <div className={`flex ${isMobile ? 'justify-center' : ''} space-x-2`}>
                        <Button
                          variant="ghost"
                          size="sm"
                          className={`haptic-feedback ${isMobile ? 'text-xs px-4 py-2' : 'text-xs px-3 py-2'} text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl tap-target`}
                          onClick={() => handleDownload(message.image!.editedUrl!, 'dreambeesart-creation.jpg')}
                        >
                          <Download className={`${isMobile ? 'h-4 w-4 mr-2' : 'h-4 w-4 mr-2'}`} />
                          Download
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className={`haptic-feedback ${isMobile ? 'text-xs px-4 py-2' : 'text-xs px-3 py-2'} text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl tap-target`}
                          onClick={() => handleShare(message.image!.editedUrl!)}
                        >
                          <Share2 className={`${isMobile ? 'h-4 w-4 mr-2' : 'h-4 w-4 mr-2'}`} />
                          Share
                        </Button>
                      </div>
                      {!isMobile && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {formatTime(message.createdAt)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              
              <div className={`prose ${isMobile ? 'prose-sm' : 'prose-sm'} max-w-none leading-relaxed ${
                isUser 
                  ? 'prose-invert' 
                  : 'dark:prose-invert prose-gray dark:prose-gray'
              } ${isMobile ? 'text-sm' : ''}`}>
                {message.content}
              </div>
            </div>
          )}
          
          {!message.image?.editedUrl && (
            <div className={`flex items-center space-x-2 ${isUser ? 'justify-end' : 'justify-start'} ${isMobile ? 'mt-2' : 'mt-3'}`}>
              <p className={`${isMobile ? 'text-xs' : 'text-xs'} text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 ${isMobile ? 'px-2 py-1' : 'px-3 py-1'} rounded-full`}>
                {formatTime(message.createdAt)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
