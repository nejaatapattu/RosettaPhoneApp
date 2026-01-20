import { useSearchParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./Settings.css"; 

const Settings = () => {
  const [searchParams] = useSearchParams();
  const myName = searchParams.get("me") ?? "";
  const navigate = useNavigate();

  const [language, setLanguage] = useState("English");

  useEffect(() => {
    if (myName) {
      const saved = localStorage.getItem(`inputLanguage:${myName}`);
      if (saved) setLanguage(saved);
    }
  }, [myName]);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const lang = e.target.value;
    setLanguage(lang);
    if (myName) {
      localStorage.setItem(`inputLanguage:${myName}`, lang);
    }
  };

  if (!myName) {
    return (
      <div className="settings-page">
        <div className="settings-card error">
          <h2>Error</h2>
          <p>Please add <code>?me=YourName</code> to the URL to edit your settings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-page">
      <div className="settings-card">
        <button className="back-button" onClick={() => navigate(-1)}>← Back</button> 
        <h1>Settings</h1>
        <p>
          <strong>User:</strong> <span className="username">{myName}</span>
        </p>
        <label htmlFor="language-select">Choose your input language:</label>
        <select id="language-select" value={language} onChange={handleChange}>
          <option value="English">English</option>
          <option value="German">German</option>
          <option value="French">French</option>
          <option value="Japanese">Japanese</option>
        </select>
      </div>
    </div>
  );
};

export default Settings;
