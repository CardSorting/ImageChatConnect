import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package, Grid, List, ChevronRight } from "lucide-react";
import { useState } from "react";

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

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { data: category, isLoading: categoryLoading } = useQuery<Category>({
    queryKey: ["/api/categories", slug],
    queryFn: async () => {
      const response = await fetch(`/api/categories/${slug}`);
      if (!response.ok) throw new Error("Category not found");
      return response.json();
    }
  });

  const { data: subcategories, isLoading: subcategoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories", category?.id, "subcategories"],
    queryFn: async () => {
      if (!category?.id) return [];
      const response = await fetch(`/api/categories/${category.id}/subcategories`);
      return response.json();
    },
    enabled: !!category?.id
  });

  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/categories", category?.id, "products"],
    queryFn: async () => {
      if (!category?.id) return [];
      const response = await fetch(`/api/categories/${category.id}/products`);
      return response.json();
    },
    enabled: !!category?.id
  });

  const { data: allCategories } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  // Create simplified breadcrumb navigation
  const breadcrumbs = (() => {
    if (!category?.path) return [];
    
    const pathParts = category.path.split('/');
    // Skip "Catalog" for cleaner navigation, limit depth
    const meaningfulParts = pathParts.slice(1);
    
    // Show maximum 3 levels to prevent excessive nesting
    const simplifiedParts = meaningfulParts.slice(0, 3);
    
    return simplifiedParts.map((pathPart, index) => {
      const partialPath = ['Catalog', ...meaningfulParts.slice(0, index + 1)].join('/');
      const categoryForPath = allCategories?.find(c => c.path === partialPath);
      return {
        name: pathPart,
        slug: categoryForPath?.slug || '',
        isLast: index === simplifiedParts.length - 1
      };
    });
  })();

  if (categoryLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-4 w-96 mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Category Not Found</h1>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          The category you're looking for doesn't exist.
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
            {crumb.isLast ? (
              <span className="text-gray-900 dark:text-white font-medium">{crumb.name}</span>
            ) : (
              <Link href={`/catalog/${crumb.slug}`} className="hover:text-primary">
                {crumb.name}
              </Link>
            )}
          </div>
        ))}
      </nav>

      {/* Category Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {category.name}
            </h1>
            <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-300">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4" />
                <span>{products?.length || 0} products</span>
              </div>
              {subcategories && subcategories.length > 0 && (
                <span>{subcategories.length} subcategories</span>
              )}
            </div>
          </div>
          {products && products.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("grid")}
              >
                <Grid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="sm"
                onClick={() => setViewMode("list")}
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Subcategories */}
      {subcategories && subcategories.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Subcategories</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {subcategories.map((subcat) => (
              <Link key={subcat.id} href={`/catalog/${subcat.slug}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">{subcat.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="secondary" className="text-xs">
                      View Products
                    </Badge>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Products */}
      {productsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : products && products.length > 0 ? (
        <div>
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Products</h2>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => (
                <Link key={product.id} href={`/products/${product.slug}`}>
                  <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                    <CardContent className="p-0">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-48 object-cover rounded-t-lg"
                        loading="lazy"
                      />
                      <div className="p-4">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                          {product.name}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-2">
                          {product.description}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold text-primary">
                            ${product.price}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            Customize
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {products.map((product) => (
                <Link key={product.id} href={`/products/${product.slug}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-0">
                      <div className="flex">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-32 h-32 object-cover rounded-l-lg"
                          loading="lazy"
                        />
                        <div className="p-4 flex-1">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                                {product.name}
                              </h3>
                              <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                                {product.description}
                              </p>
                              <Badge variant="outline" className="text-xs">
                                Customize
                              </Badge>
                            </div>
                            <span className="text-lg font-bold text-primary ml-4">
                              ${product.price}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12">
          <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            No products in this category
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Check back later for new products or explore other categories.
          </p>
          <Link href="/catalog">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Catalog
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}