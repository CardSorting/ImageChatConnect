import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Navigation from "@/components/navigation";
import MobileNavigation from "@/components/mobile-navigation";
import NotFound from "@/pages/not-found";
import Chat from "@/pages/chat";
import Catalog from "@/pages/catalog";
import CategoryPage from "@/pages/category";
import ProductPage from "@/pages/product";
import { useIsMobile } from "@/hooks/use-mobile";

function Router() {
  const isMobile = useIsMobile();
  const [location] = useLocation();
  
  // Check if we're on chat routes (which have their own mobile navigation)
  const isChatRoute = location === "/" || location === "/chat";
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      <div className={isMobile && !isChatRoute ? "pb-20" : ""}>
        <Switch>
          <Route path="/" component={Chat} />
          <Route path="/chat" component={Chat} />
          <Route path="/catalog" component={Catalog} />
          <Route path="/catalog/:slug" component={CategoryPage} />
          <Route path="/products/:slug" component={ProductPage} />
          <Route component={NotFound} />
        </Switch>
      </div>
      {/* Show global mobile navigation only for non-chat routes */}
      {isMobile && !isChatRoute && <MobileNavigation />}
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
