import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import AuthScreen from "./components/AuthScreen";
import Dashboard from "./components/Dashboard";
import QuizPlay from "./components/QuizPlay";
import ParticleBackground from "./components/ParticleBackground";
import { Brain } from "lucide-react";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeQuiz, setActiveQuiz] = useState(null); // quiz object

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="fullscreen-loading-overlay">
        <ParticleBackground />
        <div className="loading-card glassmorphism">
          <div className="neural-network-loader">
            <div className="pulse-circle"></div>
            <Brain className="loader-brain-icon" />
          </div>
          <h2 className="loading-title">AURA MCQ</h2>
          <p className="loading-stage animate-pulse">Establishing secure handshake...</p>
        </div>
      </div>
    );
  }

  const handleDevBypass = () => {
    setUser({
      uid: "dev-mock-user-123",
      displayName: "Developer Guest",
      email: "developer@mcqmaker.local",
      photoURL: null
    });
  };

  return (
    <div className="app-viewport">
      <ParticleBackground />
      {!user ? (
        <AuthScreen onDevBypass={handleDevBypass} />
      ) : activeQuiz ? (
        <QuizPlay 
          quiz={activeQuiz} 
          onBackToDashboard={() => setActiveQuiz(null)} 
        />
      ) : (
        <Dashboard 
          onPlayQuiz={(quizObj) => setActiveQuiz(quizObj)} 
        />
      )}
    </div>
  );
}
