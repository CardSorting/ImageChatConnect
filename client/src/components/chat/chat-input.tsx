import { useState, useRef, useCallback, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { apiRequest } from "@/lib/queryClient";
import { Image, Send, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ChatInputProps {
  sessionId?: number;
  onMessageSent: () => void;
}

export default function ChatInput({ sessionId, onMessageSent }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  const adjustTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const scrollHeight = textarea.scrollHeight;
      const maxHeight = 120; // Max 5 lines approximately
      textarea.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(e.target.value);
    adjustTextareaHeight();
  };

  // Adjust height on mount and when message is cleared
  useEffect(() => {
    adjustTextareaHeight();
  }, [adjustTextareaHeight]);

  // Reset height when message is cleared after sending
  useEffect(() => {
    if (message === '') {
      const textarea = textareaRef.current;
      if (textarea) {
        textarea.style.height = '56px';
      }
    }
  }, [message]);
  const { toast } = useToast();

  // Send text message mutation
  const sendTextMutation = useMutation({
    mutationFn: async (content: string) => {
      if (!sessionId) throw new Error("No session");
      return apiRequest("POST", "/api/chat/message", {
        sessionId,
        type: "text",
        content,
        sender: "user",
      });
    },
    onSuccess: () => {
      onMessageSent();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message.",
        variant: "destructive",
      });
    },
  });

  // Upload image mutation
  const uploadMutation = useMutation({
    mutationFn: async ({ file, prompt }: { file: File; prompt: string }) => {
      if (!sessionId) throw new Error("No session");
      
      const formData = new FormData();
      formData.append("image", file);
      formData.append("sessionId", sessionId.toString());
      formData.append("prompt", prompt);

      const response = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Upload failed");
      }

      return response.json();
    },
    onSuccess: () => {
      setSelectedFile(null);
      setFilePreview(null);
      setMessage("");
      onMessageSent();
      toast({
        title: "Image uploaded",
        description: "Creating your artistic masterpiece...",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image under 10MB.",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setFilePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Simulate upload progress
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 20;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
      }
      setUploadProgress(progress);
    }, 100);
  }, [toast]);

  const handleSend = () => {
    const content = message.trim();
    if (!content || !sessionId) return;

    if (selectedFile) {
      uploadMutation.mutate({ file: selectedFile, prompt: content });
    } else {
      sendTextMutation.mutate(content);
      setMessage("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setUploadProgress(0);
  };

  const isLoading = sendTextMutation.isPending || uploadMutation.isPending;

  return (
    <div
      className="p-4 bg-white dark:bg-gray-800"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-8 m-4 max-w-md w-full text-center">
            <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mx-auto mb-4">
              <Image className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">Drop your image here</h3>
            <p className="text-gray-600 dark:text-gray-400">Release to upload and create your dream art</p>
          </div>
        </div>
      )}

      {/* File Preview */}
      {selectedFile && filePreview && (
        <div className="mb-6 slide-up">
          <div className="glass-effect rounded-3xl p-4 border border-yellow-200/50 dark:border-yellow-700/50 shadow-lg">
            <div className="flex items-center space-x-4">
              <div className="relative group">
                <img 
                  src={filePreview} 
                  alt="Preview" 
                  className="w-16 h-16 object-cover rounded-2xl shadow-lg ring-2 ring-yellow-400/30" 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{selectedFile.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • Ready for transformation
                </p>
                <div className="flex items-center space-x-2 mt-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                    Image loaded successfully
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={removeFile}
                disabled={isLoading}
                className="haptic-feedback text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            {uploadProgress > 0 && uploadProgress < 100 && (
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                  <span className="font-medium">Preparing your masterpiece...</span>
                  <span className="font-semibold">{Math.round(uploadProgress)}%</span>
                </div>
                <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Input Container */}
      <div className="relative group">
        <div className="relative glass-effect rounded-3xl border-2 border-gray-200 dark:border-gray-700 focus-within:border-yellow-400 dark:focus-within:border-yellow-400 focus-within:ring-4 focus-within:ring-yellow-400/20 transition-all duration-300 shadow-lg focus-within:shadow-xl">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={
              selectedFile
                ? "Describe your creative vision..."
                : "Upload an image to begin your artistic journey..."
            }
            className="w-full resize-none border-0 bg-transparent py-5 pl-6 pr-20 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-0 focus:outline-none font-medium overflow-hidden"
            style={{ height: '56px', minHeight: '56px' }}
            disabled={isLoading}
          />
          
          {/* Attachment and Send buttons */}
          <div className="absolute bottom-2 right-2 flex items-center space-x-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="haptic-feedback h-10 w-10 p-0 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-200"
            >
              <Image className="h-5 w-5" />
            </Button>
            <Button
              onClick={handleSend}
              disabled={!message.trim() || !sessionId || isLoading}
              className={`haptic-feedback h-10 w-10 p-0 rounded-xl transition-all duration-300 ${
                message.trim() && sessionId && !isLoading
                  ? 'floating-action flux-gradient text-white shadow-lg hover:shadow-xl scale-100'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 scale-95'
              }`}
              size="sm"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Send className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
