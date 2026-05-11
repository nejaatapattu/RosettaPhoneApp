/**
 * Legacy intro entrypoint that now redirects directly to the login screen.
 */
import { Navigate } from "react-router-dom";

const Intro = () => {
  return <Navigate to="/login" replace />;
};

export default Intro;
