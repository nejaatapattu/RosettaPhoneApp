import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import type { ReactElement } from "react";
import ChatApp from "./components/ChatApp";
import "./App.css";
import Settings from "./components/Settings";
import { SessionProvider, useSession } from "./context/SessionContext";
import Login from "./components/Login";
import Register from "./components/Register";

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
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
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
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </SessionProvider>
  );
}

export default App;
