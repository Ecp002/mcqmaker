import { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebase";
import { Brain, Sparkles, BookOpen, Layers, AlertCircle } from "lucide-react";

export default function AuthScreen({ onDevBypass }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Authentication Error:", err);
      if (err.code === "auth/popup-blocked") {
        setError("Sign-in popup was blocked. Please enable popups for this site.");
      } else if (err.code === "auth/cancelled-popup-request") {
        setError("Sign-in process was closed before completion.");
      } else {
        setError("Failed to sign in. Please verify your credentials or network.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card glassmorphism animate-fade-in">
        <div className="auth-header">
          <div className="logo-glow-wrapper">
            <div className="logo-icon-container">
              <Brain className="logo-icon" />
              <Sparkles className="logo-sparkle" />
            </div>
          </div>
          <h1 className="brand-title">AURA MCQ</h1>
          <p className="brand-tagline">AI-Powered Premium Quiz Intelligence</p>
        </div>

        <div className="features-grid">
          <div className="feature-item">
            <BookOpen className="feature-icon" />
            <div>
              <h3>Note Synthesis</h3>
              <p>Convert lengthy paragraphs and complex ideas into clean, challenging questions.</p>
            </div>
          </div>

          <div className="feature-item">
            <Layers className="feature-icon animate-pulse" />
            <div>
              <h3>Vision Processing</h3>
              <p>Upload screenshots, PDF pages, or textbook photos to instantly generate MCQs.</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="auth-error glassmorphism-error animate-slide-in">
            <AlertCircle className="error-icon" />
            <span>{error}</span>
          </div>
        )}

        <button 
          onClick={handleGoogleLogin} 
          disabled={loading}
          className="google-signin-btn glowing-border-btn"
          id="google-login-btn"
        >
          {loading ? (
            <div className="spinner"></div>
          ) : (
            <>
              <svg className="google-icon" viewBox="0 0 24 24" width="18" height="18">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </>
          )}
        </button>

        {import.meta.env.DEV && (
          <button
            type="button"
            onClick={onDevBypass}
            className="dev-bypass-btn"
            style={{
              marginTop: "12px",
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px dashed rgba(255, 255, 255, 0.2)",
              color: "var(--text-secondary)",
              padding: "10px",
              borderRadius: "8px",
              cursor: "pointer",
              width: "100%",
              fontSize: "0.85rem",
              transition: "all 0.2s"
            }}
          >
            Dev Bypass Authentication (Local Only)
          </button>
        )}

        <p className="auth-footer">
          Authorized domains only. Standard credentials saved securely in sandbox env.
        </p>
      </div>
    </div>
  );
}
