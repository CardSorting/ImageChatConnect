import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, Upload, Sparkles, Image as ImageIcon, Palette, Wand2, MessageCircle } from "lucide-react";
import { useState, useCallback, useRef } from "react";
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

  const uploadMutation = useMutation({
    mutationFn: async ({ file, prompt }: { file: File; prompt: string }) => {
      if (!session?.id) throw new Error("No session available");
      
      const formData = new FormData();
      formData.append('image', file);
      formData.append('sessionId', session.id.toString());
      formData.append('prompt', prompt);

      const response = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Upload failed");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Upload successful!",
        description: "Your image is being processed with AI magic...",
      });
      setIsProcessing(true);
      
      // Invalidate chat messages cache to force refresh
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat/sessions"] });
      
      // Redirect to chat to see the result
      setTimeout(() => {
        setLocation("/chat");
      }, 1500);
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
      setIsProcessing(false);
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

      {/* AI Customization Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product Preview & Upload Area */}
        <div className="space-y-6">
          {/* Base Product Display */}
          <Card className="overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <Palette className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">Base Product</h3>
              </div>
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-auto object-cover rounded-lg mb-4"
                loading="lazy"
              />
              <p className="text-sm text-gray-600 dark:text-gray-400">
                This is your canvas - upload your design to see how it looks on this {product.name.toLowerCase()}
              </p>
            </CardContent>
          </Card>

          {/* Image Upload Area */}
          <Card className="overflow-hidden border-2 border-dashed border-gray-300 dark:border-gray-600 hover:border-primary transition-colors">
            <CardContent className="p-8">
              <div className="text-center">
                {imagePreview ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 justify-center mb-4">
                      <Sparkles className="h-5 w-5 text-green-500" />
                      <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                        Image Ready for AI Magic!
                      </span>
                    </div>
                    <div className="relative max-w-sm mx-auto">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-auto object-cover rounded-lg shadow-lg"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="absolute top-2 right-2 bg-white/90 hover:bg-white"
                        onClick={() => {
                          setSelectedImage(null);
                          setImagePreview(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                          }
                        }}
                      >
                        Change
                      </Button>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Perfect! Now describe how you want to customize it below.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="mx-auto w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                      <Upload className="h-8 w-8 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        Upload Your Design
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">
                        Upload an image to customize with AI or start with your own design
                      </p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                        id="image-upload"
                      />
                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                      >
                        <ImageIcon className="h-4 w-4 mr-2" />
                        Choose Image
                      </Button>
                      <p className="text-xs text-gray-500 mt-2">
                        PNG, JPG up to 10MB
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AI Customization Controls */}
        <div className="space-y-6">
          {/* Product Header */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">{category?.name}</Badge>
              <Badge variant="outline" className="bg-gradient-to-r from-purple-100 to-blue-100 dark:from-purple-900/30 dark:to-blue-900/30">
                <Wand2 className="h-3 w-3 mr-1" />
                AI Customizable
              </Badge>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              Customize Your {product.name}
            </h1>
            <div className="text-2xl font-bold text-primary mb-4">
              From ${product.price}
            </div>
            <p className="text-gray-600 dark:text-gray-300 text-lg leading-relaxed">
              Upload your design and let our AI transform it into the perfect custom {product.name.toLowerCase()}. 
              Describe your vision and watch it come to life!
            </p>
          </div>

          {/* AI Customization Form */}
          <Card className="border-2 border-primary/20">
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

          {/* AI Features */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white flex items-center gap-2">
                <Palette className="h-5 w-5 text-primary" />
                AI Capabilities
              </h3>
              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 bg-green-500 rounded-full"></div>
                  <span className="text-gray-600 dark:text-gray-300">Style transformation & artistic effects</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 bg-blue-500 rounded-full"></div>
                  <span className="text-gray-600 dark:text-gray-300">Color palette modification</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 bg-purple-500 rounded-full"></div>
                  <span className="text-gray-600 dark:text-gray-300">Background replacement & enhancement</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 bg-pink-500 rounded-full"></div>
                  <span className="text-gray-600 dark:text-gray-300">Creative element addition</span>
                </div>
              </div>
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