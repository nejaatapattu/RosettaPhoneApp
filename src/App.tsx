/**
 * Top-level app router that wires public pages, protected routes, and session-aware redirects.
 */
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import type { ReactElement } from "react";
import ChatApp from "./components/ChatApp";
import "./App.css";
import Settings from "./components/Settings";
import { SessionProvider } from "./context/SessionContext";
import { useSession } from "./context/useSession";
import Login from "./components/Login";
import Register from "./components/Register";

// Blocks protected routes until Firebase finishes restoring the session.
const RequireAuth = ({ children }: { children: ReactElement }) => {
  const { currentUser, loading } = useSession();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Sends the user to the right landing page based on auth state.
const HomeRedirect = () => {
  const { currentUser, loading } = useSession();

  if (loading) {
    return <div>Loading...</div>;
  }

  return <Navigate to={currentUser ? "/chat" : "/login"} replace />;
};

function App() {
  return (
    <SessionProvider>
      <BrowserRouter>
        <Routes>
          {/* Public entry points */}
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected app pages */}
          <Route
            path="/chat/*"
            element={
              <RequireAuth>
                <ChatApp />
              </RequireAuth>
            }
          />
          <Route
            path="/settings"
            element={
              <RequireAuth>
                <Settings />
              </RequireAuth>
            }
          />

          {/* Fallback for unknown routes */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  );
}

export default App;
