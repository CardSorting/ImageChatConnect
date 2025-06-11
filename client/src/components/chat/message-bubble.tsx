import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Download, Share2, Sparkles, User, Heart, Copy, MoreHorizontal } from "lucide-react";
import ImagePreview from "./image-preview";
import { useGestures, useProgressiveReveal } from "@/hooks/use-gestures";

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
  const [isLiked, setIsLiked] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const isUser = message.sender === "user";
  const isProcessing = message.type === "processing";
  const { ref, isVisible } = useProgressiveReveal();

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

  const handleCopyText = () => {
    navigator.clipboard.writeText(message.content);
  };

  const gestureHandlers = useGestures({
    onSwipeLeft: () => !isUser && setShowActions(true),
    onSwipeRight: () => setShowActions(false),
    onLongPress: () => setShowActions(!showActions),
  });

  const { onTouchStart, onTouchMove, onTouchEnd } = gestureHandlers;

  return (
    <div 
      ref={ref}
      className={`group w-full ${isVisible ? 'progressive-reveal' : 'opacity-0'}`}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div className={`flex items-start space-x-4 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        {!isUser && (
          <div className="flex-shrink-0 w-10 h-10 rounded-2xl flux-gradient flex items-center justify-center shadow-lg ring-2 ring-white dark:ring-gray-800">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
        )}
        {isUser && (
          <div className="flex-shrink-0 w-10 h-10 rounded-2xl bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400 flex items-center justify-center shadow-lg ring-2 ring-white dark:ring-gray-800">
            <User className="h-5 w-5 text-white" />
          </div>
        )}
        
        {/* Message Content */}
        <div className="flex-1 space-y-3 max-w-[85%]">
          {isProcessing ? (
            <div className="glass-effect rounded-3xl p-6 border border-yellow-200/50 dark:border-yellow-700/50 scale-in">
              <div className="flex items-center space-x-4">
                <div className="flex space-x-2">
                  <div className="w-3 h-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full animate-bounce"></div>
                  <div className="w-3 h-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full animate-bounce-delayed-1"></div>
                  <div className="w-3 h-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full animate-bounce-delayed-2"></div>
                </div>
                <p className="text-gray-700 dark:text-gray-300 font-medium">{message.content}</p>
              </div>
            </div>
          ) : (
            <div className={`transition-all duration-300 hover:shadow-lg ${
              isUser 
                ? 'bg-gradient-to-br from-gray-800 to-gray-900 dark:from-gray-700 dark:to-gray-800 text-white rounded-3xl rounded-tr-lg p-5 shadow-xl' 
                : 'text-gray-900 dark:text-gray-100'
            }`}>
              {/* Show original image for user messages */}
              {isUser && message.image?.originalUrl && (
                <div className="mb-4">
                  <ImagePreview
                    src={message.image.originalUrl}
                    alt="Original image"
                    className="rounded-2xl shadow-lg ring-1 ring-black/10 dark:ring-white/10"
                  />
                </div>
              )}
              
              {/* Show AI response with edited image */}
              {!isUser && message.image?.editedUrl && (
                <div className="mb-6 glass-effect rounded-3xl p-6 border border-gray-200/30 dark:border-gray-700/30 shadow-xl">
                  <div className="mb-4">
                    <div className="flex items-center space-x-2 mb-3">
                      <div className="w-2 h-2 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full"></div>
                      <span className="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wide">
                        AI Creation Complete
                      </span>
                    </div>
                    <ImagePreview
                      src={message.image.editedUrl}
                      alt="Edited image"
                      onError={() => setImageError(true)}
                      className="rounded-2xl shadow-2xl ring-1 ring-black/10 dark:ring-white/10 hover:shadow-3xl transition-shadow duration-300"
                    />
                  </div>
                  
                  {!imageError && (
                    <div className="flex items-center justify-between pt-4 border-t border-gray-200/50 dark:border-gray-600/50">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className={`elastic-scale context-hover surface-1 text-xs hover:surface-2 rounded-2xl px-4 py-2 transition-all duration-300 ${
                            isLiked ? 'text-red-500 bg-red-50 dark:bg-red-950/30' : 'text-gray-600 dark:text-gray-400'
                          }`}
                          onClick={() => setIsLiked(!isLiked)}
                        >
                          <Heart className={`h-4 w-4 mr-2 ${isLiked ? 'fill-current' : ''}`} />
                          {isLiked ? 'Loved' : 'Love'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="elastic-scale context-hover surface-1 text-xs text-gray-600 dark:text-gray-400 hover:surface-2 rounded-2xl px-4 py-2 transition-all duration-300"
                          onClick={() => handleDownload(message.image!.editedUrl!, 'dreambeesart-creation.jpg')}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Save
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="elastic-scale context-hover surface-1 text-xs text-gray-600 dark:text-gray-400 hover:surface-2 rounded-2xl px-4 py-2 transition-all duration-300"
                          onClick={() => handleShare(message.image!.editedUrl!)}
                        >
                          <Share2 className="h-4 w-4 mr-2" />
                          Share
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="elastic-scale context-hover surface-1 text-xs text-gray-600 dark:text-gray-400 hover:surface-2 rounded-2xl p-2 transition-all duration-300"
                          onClick={() => setShowActions(!showActions)}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">
                        {formatTime(message.createdAt)}
                      </div>
                    </div>
                  )}

                  {/* Extended Actions Panel */}
                  {showActions && !imageError && (
                    <div className="mt-3 p-3 glass-effect rounded-2xl border border-gray-200/30 dark:border-gray-700/30 slide-up">
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="elastic-scale justify-start text-xs h-10 rounded-xl"
                          onClick={handleCopyText}
                        >
                          <Copy className="h-4 w-4 mr-2" />
                          Copy prompt
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="elastic-scale justify-start text-xs h-10 rounded-xl"
                        >
                          <User className="h-4 w-4 mr-2" />
                          Remix style
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <div className={`prose prose-sm max-w-none leading-relaxed ${
                isUser 
                  ? 'prose-invert' 
                  : 'dark:prose-invert prose-gray dark:prose-gray'
              }`}>
                {message.content}
              </div>
            </div>
          )}
          
          {!message.image?.editedUrl && (
            <div className={`flex items-center space-x-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
              <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">
                {formatTime(message.createdAt)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
