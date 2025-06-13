import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Navigation from "@/components/navigation";
import MobileNavigation from "@/components/mobile-navigation";
import NotFound from "@/pages/not-found";
import Chat from "@/pages/chat";
import Catalog from "@/pages/catalog";
import CategoryPage from "@/pages/category";
import ProductPage from "@/pages/product";
import { useIsMobile } from "@/hooks/use-mobile";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const isMobile = useIsMobile();
  const [location] = useLocation();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-8 h-8 bg-gradient-to-br from-yellow-400 via-orange-400 to-red-400 rounded-full mx-auto mb-4 animate-pulse"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Show landing page for unauthenticated users
  if (!isAuthenticated) {
    return <Landing />;
  }

  // Check if we're on chat routes (which have their own mobile navigation)
  const isChatRoute = location === "/" || location === "/chat";
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/chat" component={Home} />
        <Route path="/catalog">
          <Navigation />
          <div className={isMobile ? "pb-20" : ""}>
            <Catalog />
          </div>
          {isMobile && <MobileNavigation />}
        </Route>
        <Route path="/catalog/:slug">
          <Navigation />
          <div className={isMobile ? "pb-20" : ""}>
            <CategoryPage />
          </div>
          {isMobile && <MobileNavigation />}
        </Route>
        <Route path="/products/:slug">
          <Navigation />
          <div className={isMobile ? "pb-20" : ""}>
            <ProductPage />
          </div>
          {isMobile && <MobileNavigation />}
        </Route>
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
