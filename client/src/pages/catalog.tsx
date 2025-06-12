import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, Grid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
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

export default function Catalog() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { data: categories, isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  // Get root categories (those without parents)
  const rootCategories = categories?.filter(cat => cat.parentId === null) || [];

  // Group products by category
  const productsByCategory = products?.reduce((acc, product) => {
    const categoryId = product.categoryId;
    if (!acc[categoryId]) {
      acc[categoryId] = [];
    }
    acc[categoryId].push(product);
    return acc;
  }, {} as Record<number, Product[]>) || {};

  if (categoriesLoading || productsLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <Skeleton className="h-8 w-48 mb-4" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 9 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-32 w-full mb-4" />
                <Skeleton className="h-4 w-24" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Product Catalog
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Discover our collection of customizable products
            </p>
          </div>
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
        </div>
        
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 mb-6">
          <Package className="h-4 w-4" />
          <span>{products?.length || 0} products across {rootCategories.length} categories</span>
        </div>
      </div>

      {/* Category Navigation */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Browse by Category</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {rootCategories.map((category) => {
            const categoryProducts = Object.entries(productsByCategory)
              .filter(([categoryId]) => {
                const cat = categories?.find(c => c.id === parseInt(categoryId));
                return cat?.path.startsWith(category.path);
              })
              .reduce((total, [, products]) => total + products.length, 0);

            return (
              <Link key={category.id} href={`/catalog/${category.slug}`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">{category.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="secondary" className="text-xs">
                      {categoryProducts} products
                    </Badge>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Featured Products */}
      <div>
        <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Featured Products</h2>
        {viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products?.slice(0, 12).map((product) => (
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
                          {categories?.find(c => c.id === product.categoryId)?.name}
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
            {products?.slice(0, 12).map((product) => (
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
                              {categories?.find(c => c.id === product.categoryId)?.name}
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
    </div>
  );
}