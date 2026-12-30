import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import Hero from "./components/Hero";
import LoadingSkeleton from "./components/ui/LoadingSkeleton";
import UpdatePrompt from "./components/ui/UpdatePrompt";
import { legalPages } from "./data/legalPages";

// Lazy load secciones pesadas para mejor rendimiento inicial
const Projects = lazy(() => import("./components/Projects"));
const Contact = lazy(() => import("./components/Contact"));
const Servicios = lazy(() => import("./components/Servicios"));
const CustomerAssistant = lazy(() => import("./components/CustomerAssistant"));
const LegalPage = lazy(() => import("./components/LegalPage"));

// Lazy load componentes de administración
const Dashboard = lazy(() => import("./components/admin/Dashboard"));
const ProjectForm = lazy(() => import("./components/admin/ProjectForm"));
const PrivateRoute = lazy(() => import("./components/admin/PrivateRoute"));

const ProjectsDebug = lazy(() => import("./components/ProjectsDebug"));

function ScrollToHomeSection() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id && id !== 'hero') document.getElementById(id)?.scrollIntoView();
  }, []);
  return null;
}

function HomePage() {
  return (
    <Layout>
      <Hero />
      <Suspense fallback={<LoadingSkeleton label="Cargando proyectos y servicios" className="mx-auto min-h-[60vh] max-w-[1400px] px-4 py-8 md:px-6" />}>
        <Projects title="Proyectos" id="projects" gradientClass="bg-radial-gradient-right" />
        <Servicios title="Servicios" id="servicios" gradientClass="bg-radial-gradient-left" />
        <Contact title="Contacto" id="contact" />
        <CustomerAssistant />
        <ScrollToHomeSection />
      </Suspense>
    </Layout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<LoadingSkeleton label="Cargando página" className="mx-auto max-w-6xl px-4 py-24" />}>
          <Routes>
            {/* Ruta principal */}
            <Route path="/" element={<HomePage />} />
            {Object.entries(legalPages).map(([page, { path }]) => (
              <Route key={page} path={path} element={<LegalPage page={page} />} />
            ))}

            {/* Rutas de administración */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route
              path="/admin/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/projects/new"
              element={
                <PrivateRoute>
                  <ProjectForm />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/projects/edit/:id"
              element={
                <PrivateRoute>
                  <ProjectForm />
                </PrivateRoute>
              }
            />

            {/* Diagnóstico de la carga de proyectos, solo para administración */}
            <Route
              path="/debug/projects"
              element={
                <PrivateRoute>
                  <ProjectsDebug />
                </PrivateRoute>
              }
            />

            {/* Redirección para rutas no encontradas */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <UpdatePrompt />

        {/* Toast notifications */}
        <ToastContainer
          position="bottom-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="colored"
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
