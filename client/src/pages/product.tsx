import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, Upload, Sparkles, ImageIcon, Palette, Wand2 } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

interface Category {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  path: string;
  createdAt: string;
}

interface Product {
  id: number;
  name: string;
  slug: string;
  categoryId: number;
  image: string;
  price: string;
  description: string;
  createdAt: string;
}

interface ChatSession {
  id: number;
  title: string;
  userId: number;
  createdAt: string;
}

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>("");
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [customizationId, setCustomizationId] = useState<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: product, isLoading: productLoading } = useQuery<Product>({
    queryKey: ["/api/products", slug],
    queryFn: async () => {
      const response = await fetch(`/api/products/${slug}`);
      if (!response.ok) throw new Error("Product not found");
      return response.json();
    },
  });

  const { data: session } = useQuery<ChatSession>({
    queryKey: ["/api/chat/session"],
  });

  const { data: allCategories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Get main category for breadcrumb
  const mainCategory = (() => {
    if (!product || !allCategories) return null;
    const category = allCategories.find(c => c.id === product.categoryId);
    if (!category?.path) return null;
    const pathParts = category.path.split('/');
    if (pathParts.length < 2) return null;
    const mainCategoryName = pathParts[1];
    return allCategories?.find(c => c.path === `Catalog/${mainCategoryName}`);
  })();

  // WebSocket connection for real-time customization updates
  useEffect(() => {
    if (!customizationId) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log("WebSocket connected for product customization");
      socket.send(JSON.stringify({
        type: 'subscribe',
        sessionId: customizationId
      }));
      setWs(socket);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'ai_processing_complete' && data.customizationId === customizationId) {
          setProcessedImage(data.imageUrl);
          setIsProcessing(false);
          setProcessingStatus("Customization complete!");
          
          toast({
            title: "AI Customization Complete!",
            description: "Your personalized design is ready.",
          });
        } else if (data.type === 'ai_processing_error' && data.customizationId === customizationId) {
          setIsProcessing(false);
          setProcessingStatus("Processing failed");
          
          toast({
            title: "Customization Failed",
            description: "Please try again with a different image or prompt.",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("WebSocket message error:", error);
      }
    };

    socket.onclose = () => {
      console.log("WebSocket disconnected");
      setWs(null);
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    return () => {
      socket.close();
      setWs(null);
    };
  }, [customizationId, toast]);

  const uploadMutation = useMutation({
    mutationFn: async ({ file, prompt }: { file: File; prompt: string }) => {
      if (!product) throw new Error("Product not found");
      
      const formData = new FormData();
      formData.append('image', file);
      formData.append('prompt', prompt);
      formData.append('productId', product.id.toString());

      const response = await fetch("/api/product/customize", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Customization failed");
      return response.json();
    },
    onSuccess: (data) => {
      setCustomizationId(data.customizationId);
      setIsProcessing(true);
      setProcessingStatus("Processing your design with AI...");
      setProcessedImage(null);
      
      toast({
        title: "Processing Started",
        description: "AI is customizing your design. Please wait...",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Customization failed",
        description: error.message,
        variant: "destructive",
      });
      setIsProcessing(false);
      setProcessingStatus("");
    },
  });

  const handleFileSelect = useCallback((file: File) => {
    setSelectedImage(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        handleFileSelect(file);
      }
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleCustomizeClick = useCallback(() => {
    if (selectedImage && customPrompt.trim()) {
      uploadMutation.mutate({ file: selectedImage, prompt: customPrompt });
    }
  }, [selectedImage, customPrompt, uploadMutation]);

  if (productLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
          <div className="h-8 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
        <Link href="/catalog">
          <Button>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Catalog
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300 mb-6">
        <Link href="/catalog" className="hover:text-primary">Catalog</Link>
        {mainCategory && (
          <>
            <ChevronRight className="h-4 w-4" />
            <Link href={`/catalog/${mainCategory.slug}`} className="hover:text-primary">
              {mainCategory.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-4 w-4" />
        <span className="text-gray-900 dark:text-white font-medium">{product.name}</span>
      </nav>

      {/* Simplified AI Customization Interface */}
      <div className="max-w-4xl mx-auto">
        {/* Main Product Display with Drag & Drop */}
        <div className="relative">
          {processedImage ? (
            /* Processed Result */
            <div className="text-center space-y-6">
              <div className="relative inline-block">
                <img
                  src={processedImage}
                  alt="AI Customized Design"
                  className="max-w-full h-auto rounded-lg shadow-xl"
                  loading="lazy"
                />
                <Badge className="absolute top-4 right-4 bg-green-500 text-white">
                  <Wand2 className="h-3 w-3 mr-1" />
                  AI Enhanced
                </Badge>
              </div>
              <div className="flex gap-4 justify-center">
                <Button 
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = processedImage;
                    link.download = `customized-${product.name.toLowerCase().replace(/\s+/g, '-')}.jpg`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  size="lg"
                >
                  Download Design
                </Button>
                <Button 
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    setProcessedImage(null);
                    setSelectedImage(null);
                    setImagePreview(null);
                    setCustomPrompt("");
                    setCustomizationId(null);
                    setIsProcessing(false);
                    setProcessingStatus("");
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                    if (ws) {
                      ws.close();
                      setWs(null);
                    }
                  }}
                >
                  Create New
                </Button>
              </div>
            </div>
          ) : isProcessing ? (
            /* Processing State */
            <div className="text-center space-y-6 py-16">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent mx-auto"></div>
              <div>
                <h3 className="text-xl font-semibold text-purple-700 dark:text-purple-300">AI Processing</h3>
                <p className="text-gray-600 dark:text-gray-400">{processingStatus}</p>
              </div>
            </div>
          ) : (
            /* Upload State */
            <div 
              className={`relative border-2 border-dashed rounded-lg transition-colors cursor-pointer ${
                isDragOver
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/10'
                  : selectedImage 
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/10' 
                    : 'border-gray-300 dark:border-gray-600 hover:border-purple-500'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="relative">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-auto rounded-lg"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black bg-opacity-40 rounded-lg flex items-center justify-center">
                  <div className="text-center text-white space-y-4">
                    <div className="mx-auto w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                      <Upload className="h-8 w-8" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-2">
                        {selectedImage ? 'Image Ready!' : 'Drop Your Design Here'}
                      </h3>
                      <p className="text-sm opacity-90">
                        {selectedImage ? 'Choose a style below to transform' : 'Or click to browse files'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect(file);
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Style Transformation Buttons - Only show when image is uploaded */}
        {selectedImage && !isProcessing && !processedImage && (
          <div className="mt-8 space-y-6">
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Choose Your Style</h3>
              <p className="text-gray-600 dark:text-gray-400">Apply instant AI transformations to your design</p>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button
                variant="outline"
                size="lg"
                className="h-20 flex-col"
                onClick={() => {
                  setCustomPrompt("Transform into a vibrant watercolor painting with soft brush strokes and flowing colors");
                  handleCustomizeClick();
                }}
              >
                <Palette className="h-6 w-6 mb-2" />
                <span>Watercolor</span>
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                className="h-20 flex-col"
                onClick={() => {
                  setCustomPrompt("Convert to anime/manga style with bold outlines, cel shading, and vibrant colors");
                  handleCustomizeClick();
                }}
              >
                <Sparkles className="h-6 w-6 mb-2" />
                <span>Anime Style</span>
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                className="h-20 flex-col"
                onClick={() => {
                  setCustomPrompt("Create a vintage retro aesthetic with warm tones, film grain, and nostalgic feeling");
                  handleCustomizeClick();
                }}
              >
                <ImageIcon className="h-6 w-6 mb-2" />
                <span>Vintage</span>
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                className="h-20 flex-col"
                onClick={() => {
                  setCustomPrompt("Transform into cyberpunk style with neon colors, futuristic elements, and dark atmosphere");
                  handleCustomizeClick();
                }}
              >
                <Wand2 className="h-6 w-6 mb-2" />
                <span>Cyberpunk</span>
              </Button>
            </div>
            
            {/* Custom Prompt Option */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
              <h4 className="font-medium mb-3">Custom Transformation</h4>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Describe your custom transformation..."
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <Button
                  onClick={handleCustomizeClick}
                  disabled={!customPrompt.trim()}
                >
                  Transform
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}