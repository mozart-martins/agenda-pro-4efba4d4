import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ClinicProvider } from "@/contexts/ClinicContext";
import Dashboard from "./pages/Dashboard";
import Schedule from "./pages/Schedule";
import Patients from "./pages/Patients";
import Professionals from "./pages/Professionals";
import Settings from "./pages/Settings";
import MedicalRecord from "./pages/MedicalRecord";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ClinicProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/agenda" element={<Schedule />} />
            <Route path="/pacientes" element={<Patients />} />
            <Route path="/profissionais" element={<Professionals />} />
            <Route path="/configuracoes" element={<Settings />} />
            <Route path="/prontuario/:patientId" element={<MedicalRecord />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ClinicProvider>
  </QueryClientProvider>
);

export default App;
