import React, { useState } from "react";
import { PlusCircle, History, LogOut } from "lucide-react";
import { auth } from "../firebase";
import QuizGenerator from "./QuizGenerator";
import HistoryPanel from "./HistoryPanel";

export default function Dashboard({ onPlayQuiz }) {
  const [activeTab, setActiveTab] = useState("create"); // create, history
  const user = auth.currentUser;

  const handleSignOut = async () => {
    try {
      await auth.signOut();
    } catch (err) {
      console.error("Sign-out failed:", err);
    }
  };

  return (
    <div className="dashboard-wrapper">
      {/* Header Panel */}
      <header className="dashboard-header glassmorphism">
        <div className="header-branding">
          <div className="brand-logo-glow"></div>
          <h1 className="header-title">AURA MCQ</h1>
        </div>

        {/* Profile Card */}
        {user && (
          <div className="profile-section">
            <div className="profile-card">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="user-avatar" />
              ) : (
                <div className="user-avatar-placeholder">
                  {user.displayName ? user.displayName.charAt(0) : "S"}
                </div>
              )}
              <div className="profile-text">
                <span className="profile-name">{user.displayName || "Student"}</span>
                <span className="profile-email">{user.email}</span>
              </div>
            </div>
            
            <button onClick={handleSignOut} className="signout-btn" title="Sign Out">
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </div>
        )}
      </header>

      {/* Primary Section */}
      <main className="dashboard-content-area animate-fade-in">
        {/* Navigation Tabs */}
        <div className="dashboard-navigation glassmorphism">
          <button
            onClick={() => setActiveTab("create")}
            className={`nav-tab-btn ${activeTab === "create" ? "active" : ""}`}
          >
            <PlusCircle size={18} className="nav-tab-icon" />
            <span>Generate Quiz</span>
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`nav-tab-btn ${activeTab === "history" ? "active" : ""}`}
          >
            <History size={18} className="nav-tab-icon" />
            <span>Quiz History</span>
          </button>
        </div>

        {/* Dynamic Panel */}
        <div className="dynamic-panel">
          {activeTab === "create" && (
            <QuizGenerator onQuizGenerated={onPlayQuiz} />
          )}
          {activeTab === "history" && (
            <HistoryPanel onPlayQuiz={onPlayQuiz} />
          )}
        </div>
      </main>
    </div>
  );
}
