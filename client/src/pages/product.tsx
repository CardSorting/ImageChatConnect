import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, Upload, Sparkles, Palette, Wand2 } from "lucide-react";
import { useState, useCallback, useRef } from "react";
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

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [customPrompt, setCustomPrompt] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { data: product, isLoading: productLoading } = useQuery<Product>({
    queryKey: ["/api/products", slug],
    queryFn: async () => {
      const response = await fetch(`/api/products/${slug}`);
      if (!response.ok) throw new Error("Product not found");
      return response.json();
    },
    enabled: !!slug,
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

  // Create chat session and redirect for customization
  const createChatAndCustomize = useMutation({
    mutationFn: async ({ file, prompt }: { file: File; prompt: string }) => {
      if (!product) throw new Error("Product not found");
      
      // First create a new chat session
      const sessionResponse = await fetch("/api/chat/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      
      if (!sessionResponse.ok) throw new Error("Failed to create chat session");
      const session = await sessionResponse.json();
      
      // Then upload the image with product context to the chat
      const formData = new FormData();
      formData.append('image', file);
      formData.append('prompt', `${prompt}\n\nProduct context: Customizing "${product.name}" - ${product.description}`);
      formData.append('sessionId', session.id.toString());
      formData.append('productId', product.id.toString());

      const uploadResponse = await fetch("/api/chat/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadResponse.ok) throw new Error("Upload failed");
      
      return { sessionId: session.id };
    },
    onSuccess: (data) => {
      toast({
        title: "Redirecting to Chat",
        description: "Your customization request has been started in a new chat session.",
      });
      
      // Redirect to chat page
      setLocation('/chat');
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to start customization",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = useCallback((file: File) => {
    setSelectedImage(file);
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
      createChatAndCustomize.mutate({ file: selectedImage, prompt: customPrompt });
    }
  }, [selectedImage, customPrompt, createChatAndCustomize]);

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

      {/* AI Customization Interface */}
      <div className="max-w-4xl mx-auto">
        {/* Main Product Display with Drag & Drop */}
        <div className="relative">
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
                      {selectedImage ? 'Choose a style below to start customization' : 'Or click to browse files'}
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
        </div>

        {/* Product Information */}
        <div className="mt-8 text-center">
          <h1 className="text-3xl font-bold mb-2">{product.name}</h1>
          <p className="text-xl text-primary font-semibold mb-4">{product.price}</p>
          <p className="text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">{product.description}</p>
        </div>

        {/* Customization Options - Only show when image is uploaded */}
        {selectedImage && (
          <div className="mt-8 space-y-6">
            <div className="text-center">
              <h3 className="text-xl font-semibold mb-2">Start AI Customization</h3>
              <p className="text-gray-600 dark:text-gray-400">Choose a style or create your own custom prompt</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button
                variant="outline"
                size="lg"
                className="h-20 flex-col"
                onClick={() => {
                  setCustomPrompt(`Place my uploaded design centered on this ${product.name} in a natural, professional way`);
                  handleCustomizeClick();
                }}
                disabled={createChatAndCustomize.isPending}
              >
                <Wand2 className="h-6 w-6 mb-2" />
                <span>Center Design</span>
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                className="h-20 flex-col"
                onClick={() => {
                  setCustomPrompt(`Seamlessly blend my design with this ${product.name} as if it was originally printed on the product`);
                  handleCustomizeClick();
                }}
                disabled={createChatAndCustomize.isPending}
              >
                <Sparkles className="h-6 w-6 mb-2" />
                <span>Seamless Blend</span>
              </Button>
              
              <Button
                variant="outline"
                size="lg"
                className="h-20 flex-col"
                onClick={() => {
                  setCustomPrompt(`Create a repeating pattern using my design across this ${product.name}`);
                  handleCustomizeClick();
                }}
                disabled={createChatAndCustomize.isPending}
              >
                <Palette className="h-6 w-6 mb-2" />
                <span>Pattern Design</span>
              </Button>
            </div>
            
            {/* Custom Instructions */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
              <h4 className="font-medium mb-3">Custom Instructions</h4>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder={`How should your design be customized on this ${product.name}?`}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <Button
                  onClick={handleCustomizeClick}
                  disabled={!customPrompt.trim() || createChatAndCustomize.isPending}
                >
                  {createChatAndCustomize.isPending ? 'Starting...' : 'Start Chat'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}