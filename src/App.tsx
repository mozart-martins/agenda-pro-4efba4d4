import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Schedule from "./pages/Schedule";
import Patients from "./pages/Patients";
import Professionals from "./pages/Professionals";
import Settings from "./pages/Settings";
import MedicalRecord from "./pages/MedicalRecord";
import Login from "./pages/Login";
import Register from "./pages/Register";
import SystemAdmin from "./pages/SystemAdmin";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/cadastro" element={<Register />} />
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/agenda" element={<ProtectedRoute><Schedule /></ProtectedRoute>} />
            <Route path="/pacientes" element={<ProtectedRoute><Patients /></ProtectedRoute>} />
            <Route path="/profissionais" element={<ProtectedRoute requireAdmin><Professionals /></ProtectedRoute>} />
            <Route path="/configuracoes" element={<ProtectedRoute requireAdmin><Settings /></ProtectedRoute>} />
            <Route path="/prontuario/:patientId" element={<ProtectedRoute requireProfessional><MedicalRecord /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute requireSystemAdmin><SystemAdmin /></ProtectedRoute>} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
