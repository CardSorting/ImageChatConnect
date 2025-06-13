import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, Upload, Sparkles, Image as ImageIcon, Palette, Wand2, MessageCircle } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ImagePreview from "@/components/chat/image-preview";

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
    }
  });

  const { data: allCategories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Get current chat session for AI customization
  const { data: session } = useQuery({
    queryKey: ["/api/chat/session"],
    queryFn: async () => {
      const response = await fetch("/api/chat/session");
      return response.json();
    }
  });

  const category = allCategories?.find(c => c.id === product?.categoryId);

  // Simplified breadcrumb - just show main category
  const mainCategory = (() => {
    if (!category?.path) return null;
    const pathParts = category.path.split('/');
    // Get the first meaningful category after "Catalog"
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

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      handleFileSelect(file);
    }
  }, [handleFileSelect, toast]);

  const handleCustomizeClick = () => {
    if (!selectedImage || !customPrompt.trim()) {
      toast({
        title: "Missing requirements",
        description: "Please upload an image and enter a customization prompt",
        variant: "destructive",
      });
      return;
    }

    const finalPrompt = `Customize this ${product?.name || 'product'} with: ${customPrompt.trim()}`;
    uploadMutation.mutate({ file: selectedImage, prompt: finalPrompt });
  };

  if (productLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-6 w-96 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="h-96 w-full" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-48" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Product Not Found</h1>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          The product you're looking for doesn't exist.
        </p>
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
      {/* Simplified Breadcrumb Navigation */}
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
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    AI Customization Studio
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Powered by advanced AI image processing
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {/* Customization Prompt */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
                    Describe your customization vision
                  </label>
                  <textarea
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="e.g., Add a mystical forest background with glowing fireflies, change colors to deep purple and gold, make it look magical and dreamy..."
                    className="w-full h-24 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none"
                    disabled={isProcessing}
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Be specific about colors, styles, effects, or themes you want
                  </p>
                </div>

                {/* AI Processing Button */}
                <Button
                  onClick={handleCustomizeClick}
                  disabled={!selectedImage || !customPrompt.trim() || uploadMutation.isPending || isProcessing}
                  size="lg"
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white border-0"
                >
                  {uploadMutation.isPending || isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Processing with AI...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-5 w-5 mr-2" />
                      Transform with AI Magic
                    </>
                  )}
                </Button>

                {/* Quick Action Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/chat">
                    <Button variant="outline" size="sm" className="w-full">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Chat Studio
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCustomPrompt("Transform this into a vibrant, artistic masterpiece with beautiful colors and creative effects");
                    }}
                    disabled={isProcessing}
                  >
                    <Sparkles className="h-4 w-4 mr-2" />
                    Quick Magic
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Customization Presets */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                <Wand2 className="h-5 w-5 text-primary" />
                Quick AI Styles
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto p-3 text-left"
                  onClick={() => setCustomPrompt("Transform into a vibrant watercolor painting with soft brush strokes and flowing colors")}
                  disabled={!selectedImage || isProcessing}
                >
                  <div>
                    <div className="font-medium text-sm">Watercolor Art</div>
                    <div className="text-xs text-gray-500">Soft & artistic</div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto p-3 text-left"
                  onClick={() => setCustomPrompt("Convert to anime/manga style with bold outlines, cel shading, and vibrant colors")}
                  disabled={!selectedImage || isProcessing}
                >
                  <div>
                    <div className="font-medium text-sm">Anime Style</div>
                    <div className="text-xs text-gray-500">Bold & colorful</div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto p-3 text-left"
                  onClick={() => setCustomPrompt("Create a vintage retro aesthetic with warm tones, film grain, and nostalgic feeling")}
                  disabled={!selectedImage || isProcessing}
                >
                  <div>
                    <div className="font-medium text-sm">Vintage Retro</div>
                    <div className="text-xs text-gray-500">Nostalgic vibe</div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-auto p-3 text-left"
                  onClick={() => setCustomPrompt("Transform into cyberpunk style with neon colors, futuristic elements, and dark atmosphere")}
                  disabled={!selectedImage || isProcessing}
                >
                  <div>
                    <div className="font-medium text-sm">Cyberpunk</div>
                    <div className="text-xs text-gray-500">Neon futuristic</div>
                  </div>
                </Button>
              </div>
              
              {selectedImage && !isProcessing && (
                <div className="mt-4 pt-4 border-t">
                  <Button
                    onClick={handleCustomizeClick}
                    disabled={!customPrompt.trim()}
                    className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
                  >
                    <Wand2 className="h-4 w-4 mr-2" />
                    Apply AI Customization
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* AI Customization Examples */}
      <div className="mt-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            See AI Magic in Action
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Get inspired by these amazing transformations created by our AI. Upload your own image and let the magic begin!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
          {/* Example 1 */}
          <Card className="overflow-hidden hover:shadow-xl transition-shadow">
            <CardContent className="p-0">
              <div className="relative">
                <div className="aspect-square bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 flex items-center justify-center">
                  <div className="text-center p-6">
                    <Sparkles className="h-12 w-12 text-purple-500 mx-auto mb-3" />
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Style Transfer</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Transform any image into artistic masterpieces with different styles and effects
                    </p>
                  </div>
                </div>
                <div className="absolute top-3 right-3">
                  <Badge className="bg-green-500 text-white">Popular</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Example 2 */}
          <Card className="overflow-hidden hover:shadow-xl transition-shadow">
            <CardContent className="p-0">
              <div className="relative">
                <div className="aspect-square bg-gradient-to-br from-green-100 to-teal-100 dark:from-green-900/30 dark:to-teal-900/30 flex items-center justify-center">
                  <div className="text-center p-6">
                    <Palette className="h-12 w-12 text-teal-500 mx-auto mb-3" />
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Color Magic</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Change colors, add gradients, and create stunning color combinations automatically
                    </p>
                  </div>
                </div>
                <div className="absolute top-3 right-3">
                  <Badge className="bg-blue-500 text-white">Trending</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Example 3 */}
          <Card className="overflow-hidden hover:shadow-xl transition-shadow">
            <CardContent className="p-0">
              <div className="relative">
                <div className="aspect-square bg-gradient-to-br from-pink-100 to-orange-100 dark:from-pink-900/30 dark:to-orange-900/30 flex items-center justify-center">
                  <div className="text-center p-6">
                    <Wand2 className="h-12 w-12 text-orange-500 mx-auto mb-3" />
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Background Magic</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Replace backgrounds, add scenic elements, or create fantasy environments
                    </p>
                  </div>
                </div>
                <div className="absolute top-3 right-3">
                  <Badge className="bg-purple-500 text-white">Amazing</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Call to Action */}
        <div className="text-center bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-2xl p-8">
          <div className="max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              Ready to Create Something Amazing?
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Join thousands of creators who are already using AI to bring their visions to life. Upload your image above and start customizing!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/chat">
                <Button size="lg" className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600">
                  <MessageCircle className="h-5 w-5 mr-2" />
                  Try AI Chat Studio
                </Button>
              </Link>
              {mainCategory && (
                <Link href={`/catalog/${mainCategory.slug}`}>
                  <Button variant="outline" size="lg">
                    Browse More {mainCategory.name}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}