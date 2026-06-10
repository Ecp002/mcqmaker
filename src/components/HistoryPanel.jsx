import React, { useState, useEffect } from "react";
import { Clock, Play, BarChart2, BookOpen, Calendar, Award, AlertTriangle } from "lucide-react";
import { db, auth } from "../firebase";
import { collection, getDocs, query, where } from "firebase/firestore";

export default function HistoryPanel({ onPlayQuiz }) {
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLocalFallback, setIsLocalFallback] = useState(false);
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    totalAttempts: 0,
    averagePercentage: 0,
    perfectScores: 0
  });

  const processHistoryData = (quizzesData, attemptsData) => {
    // Sort client-side to avoid Firebase Index requirements
    quizzesData.sort((a, b) => {
      const aTime = a.createdAt?.seconds || a.createdAt || 0;
      const bTime = b.createdAt?.seconds || b.createdAt || 0;
      return bTime - aTime;
    });
    setQuizzes(quizzesData);

    attemptsData.sort((a, b) => {
      const aTime = a.timestamp?.seconds || a.timestamp || 0;
      const bTime = b.timestamp?.seconds || b.timestamp || 0;
      return bTime - aTime;
    });
    setAttempts(attemptsData);

    // Calculate statistics
    const totalQ = quizzesData.length;
    const totalA = attemptsData.length;
    let perfectS = 0;
    let totalPct = 0;

    attemptsData.forEach(att => {
      if (att.score === att.maxScore && att.maxScore > 0) {
        perfectS++;
      }
      if (att.maxScore > 0) {
        totalPct += (att.score / att.maxScore) * 100;
      }
    });

    const avgPct = totalA > 0 ? Math.round(totalPct / totalA) : 0;

    setStats({
      totalQuizzes: totalQ,
      totalAttempts: totalA,
      averagePercentage: avgPct,
      perfectScores: perfectS
    });
  };

  useEffect(() => {
    const fetchHistoryData = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        // Fetch Quizzes
        const quizzesQuery = query(collection(db, "quizzes"), where("userId", "==", user.uid));
        const quizzesSnapshot = await getDocs(quizzesQuery);
        const quizzesData = quizzesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        // Fetch Attempts
        const attemptsQuery = query(collection(db, "attempts"), where("userId", "==", user.uid));
        const attemptsSnapshot = await getDocs(attemptsQuery);
        const attemptsData = attemptsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setIsLocalFallback(false);
        processHistoryData(quizzesData, attemptsData);
      } catch (err) {
        console.warn("Firestore is blocked/uninitialized, loading from LocalStorage:", err);
        setIsLocalFallback(true);

        const localQuizzes = JSON.parse(localStorage.getItem(`aura_quizzes_${user.uid}`) || "[]");
        const localAttempts = JSON.parse(localStorage.getItem(`aura_attempts_${user.uid}`) || "[]");
        processHistoryData(localQuizzes, localAttempts);
      } finally {
        setLoading(false);
      }
    };

    fetchHistoryData();
  }, []);

  const formatDate = (timestamp) => {
    if (!timestamp) return "Just now";
    const date = new Date(timestamp.seconds * 1000);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  if (loading) {
    return (
      <div className="history-loading-container">
        <div className="spinner"></div>
        <p>Syncing credentials and loading scores...</p>
      </div>
    );
  }

  return (
    <div className="history-container animate-fade-in">
      {isLocalFallback && (
        <div className="form-error glassmorphism-error animate-slide-in" style={{ marginBottom: "24px", display: "flex", gap: "16px", padding: "16px 20px" }}>
          <AlertTriangle className="error-icon" style={{ flexShrink: 0, marginTop: "2px" }} />
          <div style={{ textAlign: "left" }}>
            <strong style={{ display: "block", fontSize: "0.95rem" }}>Cloud Firestore Unconfigured</strong>
            <p style={{ fontSize: "0.8rem", marginTop: "4px", color: "var(--text-secondary)", lineHeight: "1.4" }}>
              To save quizzes in the cloud: (1) Go to your <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer" style={{ color: "var(--primary)", textDecoration: "underline" }}>Firebase Console</a>, (2) Enable <strong>Firestore Database</strong> in your project, and (3) Update security rules to allow read/write.
              <br />
              <em style={{ color: "var(--warning)", marginTop: "4px", display: "inline-block" }}>Running on Local Fallback: quizzes are temporarily saved on this device.</em>
            </p>
          </div>
        </div>
      )}
      {/* Stats Display Dashboard */}
      <div className="stats-dashboard">
        <div className="stat-card glassmorphism">
          <BookOpen className="stat-icon text-indigo" />
          <div className="stat-info">
            <span className="stat-num">{stats.totalQuizzes}</span>
            <span className="stat-label">Quizzes Generated</span>
          </div>
        </div>

        <div className="stat-card glassmorphism">
          <Clock className="stat-icon text-purple" />
          <div className="stat-info">
            <span className="stat-num">{stats.totalAttempts}</span>
            <span className="stat-label">Total Attempts</span>
          </div>
        </div>

        <div className="stat-card glassmorphism">
          <BarChart2 className="stat-icon text-emerald" />
          <div className="stat-info">
            <span className="stat-num">{stats.averagePercentage}%</span>
            <span className="stat-label">Average Accuracy</span>
          </div>
        </div>

        <div className="stat-card glassmorphism">
          <Award className="stat-icon text-gold" />
          <div className="stat-info">
            <span className="stat-num">{stats.perfectScores}</span>
            <span className="stat-label">Perfect Scores</span>
          </div>
        </div>
      </div>

      <div className="history-grid-split">
        {/* Available Quizzes list */}
        <div className="history-section-wrapper glassmorphism">
          <div className="section-title-wrap">
            <Play className="section-title-icon text-indigo" />
            <h3>Your Quizzes</h3>
          </div>
          {quizzes.length === 0 ? (
            <div className="empty-history-placeholder">
              <p>No generated quizzes found. Go to Create Quiz to compile your first set!</p>
            </div>
          ) : (
            <div className="history-scroll-list">
              {quizzes.map((q) => (
                <div key={q.id} className="history-item-card glass-panel-inner">
                  <div className="item-meta-info">
                    <h4>{q.title}</h4>
                    <div className="badge-row">
                      <span className="badge-capsule diff">{q.difficulty}</span>
                      <span className="badge-capsule style">{q.style}</span>
                      <span className="badge-capsule count">{q.questions.length} Qs</span>
                    </div>
                    <span className="item-date">
                      <Calendar size={12} className="inline-icon" />
                      {formatDate(q.createdAt)}
                    </span>
                  </div>
                  <button 
                    onClick={() => onPlayQuiz(q)} 
                    className="play-item-btn glowing-gradient-btn"
                  >
                    <Play size={14} />
                    <span>Launch</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quiz Attempts stats */}
        <div className="history-section-wrapper glassmorphism">
          <div className="section-title-wrap">
            <Clock className="section-title-icon text-purple" />
            <h3>Attempt History</h3>
          </div>
          {attempts.length === 0 ? (
            <div className="empty-history-placeholder">
              <p>No quiz attempts logged yet. Launch a quiz and submit answers to record a score!</p>
            </div>
          ) : (
            <div className="history-scroll-list">
              {attempts.map((att) => {
                const pct = Math.round((att.score / att.maxScore) * 100);
                let scoreColor = "text-danger";
                if (pct >= 80) scoreColor = "text-success";
                else if (pct >= 50) scoreColor = "text-warning";

                return (
                  <div key={att.id} className="history-item-card glass-panel-inner">
                    <div className="item-meta-info">
                      <h4>{att.quizTitle}</h4>
                      <div className="attempt-badge-row">
                        <span className="badge-capsule diff">{att.difficulty}</span>
                        <span className={`score-stat-text ${scoreColor}`}>
                          Marks: {att.score}/{att.maxScore} ({pct}%)
                        </span>
                      </div>
                      <span className="item-date">
                        <Calendar size={12} className="inline-icon" />
                        {formatDate(att.timestamp)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
