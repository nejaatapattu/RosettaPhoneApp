/**
 * User settings screen for viewing the active account and updating language preference.
 */
import { useNavigate, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useSession } from "../context/useSession";
import { getUserProfile, updateUserLanguage } from "../services/api";
import "./Settings.css";

const Settings = () => {
  const navigate = useNavigate();
  const { currentUser } = useSession();
  const [language, setLanguage] = useState("English");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!currentUser) return;
      try {
        const profile = await getUserProfile(currentUser);
        setLanguage(profile.inputLanguage);
      } catch (error) {
        console.error("Failed to load user profile", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [currentUser]);

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!currentUser) return;

    const lang = e.target.value;
    setLanguage(lang);

    try {
      await updateUserLanguage(currentUser, lang);
    } catch (error) {
      console.error("Failed to update language", error);
    }
  };

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="settings-page">
      <div className="settings-card">
        <button className="back-button" onClick={() => navigate("/chat")}>← Back</button>
        <h1>Settings</h1>
        <p>
          <strong>User:</strong> <span className="username">{currentUser}</span>
        </p>
        <label htmlFor="language-select">Choose your input language:</label>
        <select id="language-select" value={language} onChange={handleChange} disabled={loading}>
          <option value="English">English</option>
          <option value="German">German</option>
          <option value="French">French</option>
          <option value="Japanese">Japanese</option>
          <option value="Spanish">Spanish</option>
        </select>
      </div>
    </div>
  );
};

export default Settings;
