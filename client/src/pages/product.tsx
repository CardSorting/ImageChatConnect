import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronRight, Palette, ShoppingCart } from "lucide-react";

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

  const category = allCategories?.find(c => c.id === product?.categoryId);

  // Create simplified breadcrumb navigation - show only main category levels
  const breadcrumbs = (() => {
    if (!category?.path) return [];
    
    const pathParts = category.path.split('/');
    // Skip "Catalog" and product name, focus on main categories
    const meaningfulParts = pathParts.slice(1).filter(part => part !== product?.name);
    
    // Limit to 2 levels maximum for cleaner navigation
    const simplifiedParts = meaningfulParts.slice(0, 2);
    
    return simplifiedParts.map((pathPart, index) => {
      // Build partial path starting from root
      const partialPath = ['Catalog', ...meaningfulParts.slice(0, index + 1)].join('/');
      const categoryForPath = allCategories?.find(c => c.path === partialPath);
      return {
        name: pathPart,
        slug: categoryForPath?.slug || '',
        isLast: index === simplifiedParts.length - 1
      };
    });
  })();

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
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300 mb-6">
        <Link href="/catalog" className="hover:text-primary">Catalog</Link>
        {breadcrumbs.map((crumb, index) => (
          <div key={index} className="flex items-center space-x-2">
            <ChevronRight className="h-4 w-4" />
            <Link href={`/catalog/${crumb.slug}`} className="hover:text-primary">
              {crumb.name}
            </Link>
          </div>
        ))}
        <ChevronRight className="h-4 w-4" />
        <span className="text-gray-900 dark:text-white font-medium">{product.name}</span>
      </nav>

      {/* Product Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Product Image */}
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-auto object-cover"
                loading="lazy"
              />
            </CardContent>
          </Card>
          
          {/* Additional Product Images Placeholder */}
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="overflow-hidden opacity-50">
                <CardContent className="p-0">
                  <img
                    src={product.image}
                    alt={`${product.name} view ${i + 1}`}
                    className="w-full h-16 object-cover filter grayscale"
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Product Information */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">{category?.name}</Badge>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              {product.name}
            </h1>
            <div className="text-3xl font-bold text-primary mb-4">
              ${product.price}
            </div>
            <p className="text-gray-600 dark:text-gray-300 text-lg leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Product Features */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Features:</h3>
            <ul className="space-y-2 text-gray-600 dark:text-gray-300">
              <li className="flex items-center gap-2">
                <div className="h-2 w-2 bg-primary rounded-full"></div>
                High-quality materials and construction
              </li>
              <li className="flex items-center gap-2">
                <div className="h-2 w-2 bg-primary rounded-full"></div>
                Customizable with your own designs
              </li>
              <li className="flex items-center gap-2">
                <div className="h-2 w-2 bg-primary rounded-full"></div>
                Professional printing and finishing
              </li>
              <li className="flex items-center gap-2">
                <div className="h-2 w-2 bg-primary rounded-full"></div>
                Fast and reliable shipping
              </li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="space-y-4">
            <Link href="/chat">
              <Button size="lg" className="w-full">
                <Palette className="h-5 w-5 mr-2" />
                Customize with AI
              </Button>
            </Link>
            
            <Button variant="outline" size="lg" className="w-full">
              <ShoppingCart className="h-5 w-5 mr-2" />
              Add to Cart
            </Button>
          </div>

          {/* Product Specifications */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
                Specifications
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">Material:</span>
                  <p className="text-gray-600 dark:text-gray-300">Premium quality</p>
                </div>
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">Customization:</span>
                  <p className="text-gray-600 dark:text-gray-300">Full color printing</p>
                </div>
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">Shipping:</span>
                  <p className="text-gray-600 dark:text-gray-300">3-5 business days</p>
                </div>
                <div>
                  <span className="font-medium text-gray-900 dark:text-white">Return Policy:</span>
                  <p className="text-gray-600 dark:text-gray-300">30-day guarantee</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Related Products */}
      <div className="mt-16">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
          More from this category
        </h2>
        <div className="text-center py-8">
          {(() => {
            // Find the parent category (not the product-specific one)
            const pathParts = category?.path.split('/') || [];
            const parentPath = pathParts.slice(0, -1).join('/');
            const parentCategory = allCategories?.find(c => c.path === parentPath);
            
            if (parentCategory) {
              return (
                <>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    Explore more products in the {parentCategory.name} category
                  </p>
                  <Link href={`/catalog/${parentCategory.slug}`}>
                    <Button variant="outline">
                      View All {parentCategory.name} Products
                    </Button>
                  </Link>
                </>
              );
            }
            
            return (
              <>
                <p className="text-gray-600 dark:text-gray-300 mb-4">
                  Explore more products in our catalog
                </p>
                <Link href="/catalog">
                  <Button variant="outline">
                    Browse Catalog
                  </Button>
                </Link>
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}