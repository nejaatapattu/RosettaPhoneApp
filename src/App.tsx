import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Intro from "./components/Intro";
import ChatApp from "./components/ChatApp"; // Contains sidebar + contact routing
import './App.css';
import Settings from "./components/Settings";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Intro />} />
        <Route path="/chat/*" element={<ChatApp />} />
        <Route path="*" element={<Navigate to="/" />} />
        <Route path="/settings" element={<Settings />} />
        
        
      </Routes>
    </BrowserRouter>
  );
}

export default App;
