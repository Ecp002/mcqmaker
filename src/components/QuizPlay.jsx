import { useState, useEffect } from "react";
import { ChevronRight, RotateCcw, Home, CheckCircle2, XCircle, Info, Award } from "lucide-react";
import confetti from "canvas-confetti";
import { db, auth } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export default function QuizPlay({ quiz, onBackToDashboard }) {
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { questionIdx: optionIdx }
  const [isAnswered, setIsAnswered] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [savingAttempt, setSavingAttempt] = useState(false);

  const currentQuestion = quiz.questions[currentQuestionIdx];
  const totalQuestions = quiz.questions.length;

  const handleNext = () => {
    if (currentQuestionIdx < totalQuestions - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
      setIsAnswered(false);
    } else {
      setQuizFinished(true);
    }
  };

  // Handle Option Selection
  const handleSelectOption = (optionIdx) => {
    if (isAnswered) return;

    const updatedAnswers = { ...selectedAnswers, [currentQuestionIdx]: optionIdx };
    setSelectedAnswers(updatedAnswers);
    setIsAnswered(true);

    // Update score if correct
    if (optionIdx === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  // Keyboard Shortcuts (A, B, C, D)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (quizFinished) return;

      const key = e.key.toLowerCase();
      if (!isAnswered) {
        if (key === "a") handleSelectOption(0);
        else if (key === "b") handleSelectOption(1);
        else if (key === "c") handleSelectOption(2);
        else if (key === "d") handleSelectOption(3);
      } else {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleNext();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentQuestionIdx, isAnswered, quizFinished]);

  // Trigger Confetti on Perfect Score
  useEffect(() => {
    if (quizFinished && score === totalQuestions) {
      // Fire double confetti bursts
      const duration = 2.5 * 1000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 4,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ["#6366f1", "#a855f7", "#10b981"]
        });
        confetti({
          particleCount: 4,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ["#6366f1", "#a855f7", "#10b981"]
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    }
  }, [quizFinished]);

  // Save Quiz and Attempt to Firebase when quiz ends
  useEffect(() => {
    const recordQuizAttempt = async () => {
      if (!quizFinished) return;
      
      const user = auth.currentUser;
      if (!user) return;

      setSavingAttempt(true);
      try {
        // 1. Save reference of the quiz itself (if not already saved / contains ID)
        let savedQuizId = quiz.id;
        
        if (!savedQuizId) {
          const quizRef = await addDoc(collection(db, "quizzes"), {
            userId: user.uid,
            title: quiz.title || "Untitled Quiz",
            sourceType: quiz.sourceType || "custom",
            sourceContent: quiz.sourceContent || "",
            questions: quiz.questions,
            difficulty: quiz.difficulty || "Medium",
            style: quiz.style || "Multiple Choice",
            createdAt: serverTimestamp()
          });
          savedQuizId = quizRef.id;
        }

        // 2. Save the attempt records
        await addDoc(collection(db, "attempts"), {
          userId: user.uid,
          quizId: savedQuizId,
          quizTitle: quiz.title || "Untitled Quiz",
          score: score,
          maxScore: totalQuestions,
          userAnswers: selectedAnswers,
          difficulty: quiz.difficulty || "Medium",
          timestamp: serverTimestamp()
        });
      } catch (err) {
        console.warn("Firestore write blocked, syncing attempt locally:", err);
        
        try {
          const localQuizzes = JSON.parse(localStorage.getItem(`aura_quizzes_${user.uid}`) || "[]");
          let savedQuizId = quiz.id;
          
          if (!savedQuizId) {
            savedQuizId = `local_${Date.now()}`;
            const newQuiz = {
              id: savedQuizId,
              userId: user.uid,
              title: quiz.title || "Untitled Quiz",
              sourceType: quiz.sourceType || "custom",
              sourceContent: quiz.sourceContent || "",
              questions: quiz.questions,
              difficulty: quiz.difficulty || "Medium",
              style: quiz.style || "Multiple Choice",
              createdAt: Date.now() / 1000
            };
            localQuizzes.unshift(newQuiz);
            localStorage.setItem(`aura_quizzes_${user.uid}`, JSON.stringify(localQuizzes));
          }

          const localAttempts = JSON.parse(localStorage.getItem(`aura_attempts_${user.uid}`) || "[]");
          localAttempts.unshift({
            id: `attempt_${Date.now()}`,
            userId: user.uid,
            quizId: savedQuizId,
            quizTitle: quiz.title || "Untitled Quiz",
            score: score,
            maxScore: totalQuestions,
            userAnswers: selectedAnswers,
            difficulty: quiz.difficulty || "Medium",
            timestamp: Date.now() / 1000
          });
          localStorage.setItem(`aura_attempts_${user.uid}`, JSON.stringify(localAttempts));
        } catch (localErr) {
          console.error("Failed to write to LocalStorage fallback:", localErr);
        }
      } finally {
        setSavingAttempt(false);
      }
    };

    recordQuizAttempt();
  }, [quizFinished]);

  const handleRetry = () => {
    setCurrentQuestionIdx(0);
    setSelectedAnswers({});
    setIsAnswered(false);
    setQuizFinished(false);
    setScore(0);
  };

  const getPercentage = () => {
    return Math.round((score / totalQuestions) * 100);
  };

  const getScoreVerdict = (pct) => {
    if (pct === 100) return { title: "Absolute Mastery!", desc: "You answered every question perfectly. Keep up the brilliant study habits!", color: "verdict-perfect" };
    if (pct >= 80) return { title: "Excellent Score!", desc: "Superb comprehension of the notes material. You're fully prepared.", color: "verdict-excellent" };
    if (pct >= 50) return { title: "Good Effort!", desc: "A solid pass, but reviewing the details could plug some minor gaps.", color: "verdict-good" };
    return { title: "Needs Review", desc: "We recommend analyzing the detailed explanations below and retrying the quiz.", color: "verdict-needs-work" };
  };

  // Render Grading screen
  if (quizFinished) {
    const percentage = getPercentage();
    const verdict = getScoreVerdict(percentage);

    return (
      <div className="quiz-play-container animate-fade-in">
        <div className="verdict-card glassmorphism">
          <div className="verdict-header">
            <Award className={`verdict-icon-badge ${verdict.color}`} />
            <h2>{verdict.title}</h2>
            <p>{verdict.desc}</p>
          </div>

          <div className="score-radial-container">
            <div className="radial-circle-bg">
              <span className="score-text">
                {score} <span className="score-divider">/</span> {totalQuestions}
              </span>
              <span className="percent-label">{percentage}% Score</span>
            </div>
            {savingAttempt && <p className="saving-indicator animate-pulse">Saving results to cloud...</p>}
          </div>

          {/* Detailed explanations breakdown */}
          <div className="review-section">
            <h3>Detailed Review & Insights</h3>
            <div className="review-list">
              {quiz.questions.map((q, idx) => {
                const userAns = selectedAnswers[idx];
                const isCorrect = userAns === q.correctIndex;
                return (
                  <div key={idx} className={`review-item glassmorphism ${isCorrect ? "border-success" : "border-danger"}`}>
                    <div className="review-question-header">
                      <span className="review-num">Q{idx + 1}</span>
                      <h4>{q.question}</h4>
                    </div>
                    <div className="review-options-summary">
                      <div className="review-user-ans">
                        <span>Your Answer:</span>
                        <strong className={isCorrect ? "text-success" : "text-danger"}>
                          {userAns !== undefined ? q.options[userAns] : "No response"}
                        </strong>
                      </div>
                      {!isCorrect && (
                        <div className="review-correct-ans">
                          <span>Correct:</span>
                          <strong className="text-success">{q.options[q.correctIndex]}</strong>
                        </div>
                      )}
                    </div>
                    <div className="review-explanation glass-panel-inner">
                      <Info size={16} className="explanation-info-icon" />
                      <p>{q.explanation}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="action-buttons-group">
            <button onClick={handleRetry} className="glowing-border-btn">
              <RotateCcw size={16} />
              <span>Retry Quiz</span>
            </button>
            <button onClick={onBackToDashboard} className="glowing-gradient-btn">
              <Home size={16} />
              <span>Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const userAnswerIdx = selectedAnswers[currentQuestionIdx];

  return (
    <div className="quiz-play-container animate-fade-in">
      <div className="quiz-navbar glassmorphism">
        <span className="quiz-title-nav">{quiz.title}</span>
        <div className="quiz-progress-meta">
          <span>Question {currentQuestionIdx + 1} of {totalQuestions}</span>
          <button onClick={onBackToDashboard} className="exit-quiz-btn">Exit</button>
        </div>
      </div>

      <div className="progress-bar-container">
        <div 
          className="progress-bar-fill" 
          style={{ width: `${((currentQuestionIdx + 1) / totalQuestions) * 100}%` }}
        ></div>
      </div>

      <div className="question-card glassmorphism">
        <div className="question-header">
          <span className="question-badge">Question {currentQuestionIdx + 1}</span>
          <h2 className="question-text">{currentQuestion.question}</h2>
        </div>

        <div className="options-grid">
          {currentQuestion.options.map((option, idx) => {
            const letter = ["A", "B", "C", "D"][idx];
            let statusIcon = null;

            const optionClass = isAnswered
              ? (idx === currentQuestion.correctIndex
                  ? "correct"
                  : userAnswerIdx === idx
                  ? "wrong"
                  : "disabled")
              : "interactive";

            if (isAnswered) {
              if (idx === currentQuestion.correctIndex) {
                statusIcon = <CheckCircle2 className="option-status-icon text-success" />;
              } else if (userAnswerIdx === idx) {
                statusIcon = <XCircle className="option-status-icon text-danger" />;
              }
            }

            return (
              <button
                key={idx}
                type="button"
                className={`option-btn ${optionClass}`}
                onClick={() => handleSelectOption(idx)}
                disabled={isAnswered}
              >
                <div className="option-label-wrapper">
                  <span className="option-shortcut-badge">{letter}</span>
                  <span className="option-text-span">{option}</span>
                </div>
                {statusIcon}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className="explanation-box glassmorphism-inner animate-slide-in">
            <div className="explanation-title">
              <Info size={18} className="explanation-icon" />
              <h3>Explanatory Breakdown</h3>
            </div>
            <p className="explanation-text">{currentQuestion.explanation}</p>
          </div>
        )}

        {isAnswered && (
          <button onClick={handleNext} className="next-question-btn glowing-gradient-btn animate-pulse">
            <span>{currentQuestionIdx < totalQuestions - 1 ? "Next Question" : "View Results"}</span>
            <ChevronRight size={18} />
          </button>
        )}
      </div>

      <div className="keyboard-cheatsheet">
        <span>Press <kbd>A</kbd> <kbd>B</kbd> <kbd>C</kbd> <kbd>D</kbd> to select answer.</span>
        {isAnswered && <span>Press <kbd>Enter</kbd> or <kbd>Space</kbd> to continue.</span>}
      </div>
    </div>
  );
}
