import { useNavigate } from "react-router-dom";
import "./Intro.css"; // Create this file for styling

const Intro = () => {
  const navigate = useNavigate();

  return (
    <div className="intro-page">
      <div className="intro-card">
        <h1> Rosetta Phone</h1>
        <p>
          Break the language barrier. <br />
          Chat across languages with instant tone-aware translations.
        </p>
        <button onClick={() => navigate("/chat?me=Elio&chat=Grandpa")}>
           Start Chatting
        </button>
      </div>
    </div>
  );
};

export default Intro;
