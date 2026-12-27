// import { Toaster } from "@/components/ui/toaster";
// import { Toaster as Sonner } from "@/components/ui/sonner";
// import { TooltipProvider } from "@/components/ui/tooltip";
// import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// import { HashRouter, Routes, Route } from "react-router-dom";
// import Index from "./pages/Index";
// import StatePage from "./pages/StatePage";
// import LocationPage from "./pages/LocationPage";
// import NotFound from "./pages/NotFound";

// const queryClient = new QueryClient();

// const App = () => (
//   <QueryClientProvider client={queryClient}>
//     <TooltipProvider>
//       <Toaster />
//       <Sonner />
//       <HashRouter>
//         <Routes>
//           <Route path="/" element={<Index />} />
//           <Route path="/state/:stateId" element={<StatePage />} />
//           <Route path="/state/:stateId/location/:locationId" element={<LocationPage />} />
//           {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
//           <Route path="*" element={<NotFound />} />
//         </Routes>
//       </BrowserRouter>
//     </TooltipProvider>
//   </QueryClientProvider>
// );

// export default App;
import TripPlanner from "./pages/TripPlanner";
import Chatbot from "./components/Chatbot";
import { API_BASE_URL } from "./lib/tripPlannerAPI";

import { HashRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";

import Index from "./pages/Index";
import StatePage from "./pages/StatePage";
import LocationPage from "./pages/LocationPage";
import NotFound from "./pages/NotFound";

// Scroll to top component
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function App() {
  // The free server sleeps when nobody uses it. Wake it now, so it's ready when the visitor needs it.
  useEffect(() => {
    fetch(`${API_BASE_URL}/health`).catch(() => {});
  }, []);

  return (
    <HashRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/planner" element={<TripPlanner />} />
        <Route path="/state/:stateName" element={<StatePage />} />
        <Route path="/state/:stateName/location/:locationName" element={<LocationPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {/* Chatbot Component - appears on all pages */}
      <Chatbot />
    </HashRouter>
  );
}

export default App;


