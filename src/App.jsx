// ============================================================================
// App.jsx – Root Entry Point for NOVA React Application
// ----------------------------------------------------------------------------
// Author: Eknoor Goraya (NOVA Team 9)
// Project: NOVA – Smart Attendance and Monitoring System
// ----------------------------------------------------------------------------
// Purpose:
//    Defines the root React component that initializes the NOVA web application.
//    Manages navigation state and renders pages based on current route.
//
// Description:
//    • Wraps all pages inside the <AppTheme> provider for consistent dark mode.
//    • Uses <AppLayout> to apply sidebar + top navbar structure globally.
//    • Implements state-based navigation without external routing libraries.
//    • Displays <Dashboard> as the default landing page.
//
// Notes for Developers:
//    - Uses simple state-based navigation for multi-page support.
//    - Current pages: Dashboard, UserManagement, TapMonitor
//    - Navigation is handled via AppLayout and SideMenu components.
//
// Example Usage:
//    import App from "./App";
//    ReactDOM.createRoot(document.getElementById("root")).render(<App />);
//
// Last Updated: October 2025
// ============================================================================

import { useState, useEffect } from "react";
import { Box, CircularProgress } from "@mui/material";
import AppTheme from "./theme/AppTheme.jsx";
import AppLayout from "./layout/AppLayout.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Home from "./pages/Home.jsx";
import Analytics from "./pages/Analytics.jsx";
import UserManagement from "./pages/UserManagement.jsx";
import TapMonitor from "./pages/TapMonitor.jsx";
import { TapMonitorProvider } from "./context/TapMonitorContext.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";

function AppContent() {
  const { isAuthenticated, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState("Home");
  const [showRegister, setShowRegister] = useState(false);

  // Handle hash routing for login/register
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === "#register") {
        setShowRegister(true);
      } else if (window.location.hash === "#login") {
        setShowRegister(false);
      }
    };
    handleHashChange();
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Show login/register if not authenticated
  if (!loading && !isAuthenticated) {
    // Ensure we show login page (not register) unless hash says otherwise
    if (showRegister) {
      return <Register />;
    }
    // Always show login if not authenticated
    return <Login />;
  }

  // Show loading while checking auth
  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
        <CircularProgress />
      </Box>
    );
  }

  // Show main app if authenticated
  const renderPage = () => {
    switch (currentPage) {
      case "Home":
        return <Home />;
      case "Analytics":
        return <Analytics />;
      case "User Management":
        return <UserManagement />;
      case "Tap Monitor":
        return <TapMonitor />;
      default:
        return <Home />;
    }
  };

  return (
    <TapMonitorProvider>
      <AppLayout currentPage={currentPage} setCurrentPage={setCurrentPage}>
        {renderPage()}
      </AppLayout>
    </TapMonitorProvider>
  );
}

export default function App() {
  return (
    <AppTheme>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </AppTheme>
  );
}
