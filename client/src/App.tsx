import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { StackHandler } from "@stackframe/stack";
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
      {/* Show navigation on desktop for all routes */}
      {!isMobile && <Navigation />}
      
      <Switch>
        <Route path="/handler/:rest*">
          <StackHandler fullPage />
        </Route>
        <Route path="/">
          <div className={!isMobile ? "pt-16" : ""}>
            <Home />
          </div>
        </Route>
        <Route path="/chat">
          <div className={!isMobile ? "pt-16" : ""}>
            <Home />
          </div>
        </Route>
        <Route path="/catalog">
          {isMobile && <Navigation />}
          <div className={isMobile ? "pb-20" : !isMobile ? "pt-16" : ""}>
            <Catalog />
          </div>
          {isMobile && <MobileNavigation />}
        </Route>
        <Route path="/catalog/:slug">
          {isMobile && <Navigation />}
          <div className={isMobile ? "pb-20" : !isMobile ? "pt-16" : ""}>
            <CategoryPage />
          </div>
          {isMobile && <MobileNavigation />}
        </Route>
        <Route path="/products/:slug">
          {isMobile && <Navigation />}
          <div className={isMobile ? "pb-20" : !isMobile ? "pt-16" : ""}>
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
