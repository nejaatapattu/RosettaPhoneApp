/**
 * Registration screen for creating a new user account and validating usernames.
 */
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useSession } from "../context/useSession";
import "./Auth.css";

const Register = () => {
  const navigate = useNavigate();
  const { register, currentUser, loading } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValidUsername = (value: string) => /^[a-zA-Z0-9_]{3,20}$/.test(value);

  if (!loading && currentUser) {
    return <Navigate to="/chat" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const username = displayName.trim();
    if (!isValidUsername(username)) {
      setError("Username must be 3-20 characters and only use letters, numbers, or underscore.");
      setIsSubmitting(false);
      return;
    }

    try {
      await register(email, password, username);
      navigate("/chat", { replace: true });
    } catch (err) {
      console.error(err);
      setError("Unable to create account. Try a different email.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create Account</h1>
        <p>Register for Rosetta Phone</p>

        <label htmlFor="name">Username</label>
        <input
          id="name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="nejaatapattu"
          required
        />

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>

        <p className="auth-link-row">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
