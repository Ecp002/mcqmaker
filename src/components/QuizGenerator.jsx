import React, { useState, useRef } from "react";
import { Upload, FileText, Image as ImageIcon, Sparkles, Sliders, Trash2, AlertCircle, Brain } from "lucide-react";
import { generateQuizFromText, generateQuizFromImage } from "../groq";

export default function QuizGenerator({ onQuizGenerated }) {
  const [activeTab, setActiveTab] = useState("text"); // text, doc, image
  const [notesText, setNotesText] = useState("");
  
  // Document state
  const [docFile, setDocFile] = useState(null);
  const [docContent, setDocContent] = useState("");
  
  // Image state
  const [imageFile, setImageFile] = useState(null);
  const [imageBase64, setImageBase64] = useState("");
  
  // Parameters
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState("Medium");
  const [quizStyle, setQuizStyle] = useState("Multiple Choice");

  // Loading / Error state
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState("");
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  // Setup timers for simulated neural status updates
  const startLoadingAnimation = () => {
    setLoading(true);
    const stages = [
      "Analyzing note structure...",
      "Extracting critical key concepts...",
      "Consulting Groq AI neural engine...",
      "Generating multiple-choice options...",
      "Validating answers and logic...",
      "Assembling final interactive quiz..."
    ];
    
    let currentStage = 0;
    setLoadingStage(stages[currentStage]);

    const interval = setInterval(() => {
      if (currentStage < stages.length - 1) {
        currentStage++;
        setLoadingStage(stages[currentStage]);
      }
    }, 2500);

    return interval;
  };

  // Handle file reader
  const handleDocChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith(".txt") && !file.name.endsWith(".md") && !file.name.endsWith(".json")) {
      setError("Please upload a text-based file (.txt, .md, or .json).");
      return;
    }

    setError("");
    setDocFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setDocContent(event.target.result);
    };
    reader.readAsText(file);
  };

  // Handle image reader (convert to base64 for Groq Vision)
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, JPEG, WEBP).");
      return;
    }

    setError("");
    setImageFile(file);

    const reader = new FileReader();
    reader.onload = (event) => {
      setImageBase64(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  // Generate Action
  const handleGenerate = async (e) => {
    e.preventDefault();
    setError("");
    
    let inputSource = "";
    if (activeTab === "text") {
      if (!notesText.trim() || notesText.trim().length < 20) {
        setError("Please enter notes content (minimum 20 characters) to generate a high-quality quiz.");
        return;
      }
      inputSource = notesText;
    } else if (activeTab === "doc") {
      if (!docContent) {
        setError("Please upload a text file with content.");
        return;
      }
      inputSource = docContent;
    } else if (activeTab === "image") {
      if (!imageBase64) {
        setError("Please upload an image containing study material/notes.");
        return;
      }
    }

    const intervalId = startLoadingAnimation();

    try {
      let quizData;
      if (activeTab === "image") {
        quizData = await generateQuizFromImage({
          base64Image: imageBase64,
          count: questionCount,
          difficulty,
          style: quizStyle
        });
      } else {
        quizData = await generateQuizFromText({
          text: inputSource,
          count: questionCount,
          difficulty,
          style: quizStyle
        });
      }

      clearInterval(intervalId);
      setLoading(false);

      if (!quizData?.questions || !Array.isArray(quizData.questions) || quizData.questions.length === 0) {
        throw new Error("No questions were generated. Please verify your input material.");
      }

      onQuizGenerated({
        questions: quizData.questions,
        difficulty,
        style: quizStyle,
        sourceType: activeTab,
        title: activeTab === "doc" ? docFile.name : activeTab === "image" ? imageFile.name : "Custom Text Notes",
        sourceContent: activeTab === "image" ? "[Image Uploaded]" : inputSource.substring(0, 150) + "..."
      });
    } catch (err) {
      clearInterval(intervalId);
      setLoading(false);
      console.error(err);
      setError(err.message || "An error occurred during quiz generation. Please verify your API Key and network connection.");
    }
  };

  const clearDoc = () => {
    setDocFile(null);
    setDocContent("");
  };

  const clearImage = () => {
    setImageFile(null);
    setImageBase64("");
  };

  return (
    <div className="generator-container">
      {loading && (
        <div className="fullscreen-loading-overlay">
          <div className="loading-card glassmorphism">
            <div className="neural-network-loader">
              <div className="pulse-circle"></div>
              <Brain className="loader-brain-icon" />
            </div>
            <h2 className="loading-title">Compiling Quiz Intelligence</h2>
            <p className="loading-stage animate-pulse">{loadingStage}</p>
            <div className="shimmer-bar-container">
              <div className="shimmer-bar-progress"></div>
            </div>
          </div>
        </div>
      )}

      <div className="form-card glassmorphism">
        <div className="form-header">
          <Sparkles className="header-glow-icon animate-pulse" />
          <div>
            <h2 className="section-title">Forge New MCQ Quiz</h2>
            <p className="section-subtitle">Select input format, configure preferences, and launch the Groq AI compiler.</p>
          </div>
        </div>

        {error && (
          <div className="form-error glassmorphism-error animate-slide-in">
            <AlertCircle className="error-icon" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleGenerate}>
          {/* Navigation tabs */}
          <div className="input-tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === "text" ? "active" : ""}`}
              onClick={() => { setActiveTab("text"); setError(""); }}
            >
              <FileText className="tab-icon" />
              <span>Paste Notes</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "doc" ? "active" : ""}`}
              onClick={() => { setActiveTab("doc"); setError(""); }}
            >
              <Upload className="tab-icon" />
              <span>Upload Document</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "image" ? "active" : ""}`}
              onClick={() => { setActiveTab("image"); setError(""); }}
            >
              <ImageIcon className="tab-icon" />
              <span>Upload Image</span>
            </button>
          </div>

          {/* Tab contents */}
          <div className="tab-content">
            {activeTab === "text" && (
              <div className="text-input-area">
                <textarea
                  className="premium-textarea"
                  placeholder="Paste your classroom lectures, code snippets, definitions, or textbook paragraphs here (minimum 20 characters)..."
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  maxLength={10000}
                />
                <div className="text-meta">
                  <span>Characters: {notesText.length} / 10000</span>
                  <span>Words: {notesText.split(/\s+/).filter(Boolean).length}</span>
                </div>
              </div>
            )}

            {activeTab === "doc" && (
              <div className="file-upload-zone">
                {!docFile ? (
                  <div 
                    className="drag-drop-area"
                    onClick={() => fileInputRef.current.click()}
                  >
                    <Upload className="upload-placeholder-icon" />
                    <h3>Drag & Drop or Click to Browse</h3>
                    <p>Supports plain text, markdown, or JSON (.txt, .md, .json)</p>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden-file-input"
                      accept=".txt,.md,.json"
                      onChange={handleDocChange}
                    />
                  </div>
                ) : (
                  <div className="file-preview-card glassmorphism">
                    <FileText className="preview-file-icon" />
                    <div className="file-info">
                      <h4>{docFile.name}</h4>
                      <p>{(docFile.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button type="button" className="icon-btn-danger" onClick={clearDoc}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === "image" && (
              <div className="file-upload-zone">
                {!imageBase64 ? (
                  <div 
                    className="drag-drop-area"
                    onClick={() => imageInputRef.current.click()}
                  >
                    <ImageIcon className="upload-placeholder-icon" />
                    <h3>Upload Study Screenshot / Image</h3>
                    <p>Supports JPEG, PNG, WEBP. We extract notes using Groq Vision</p>
                    <input
                      type="file"
                      ref={imageInputRef}
                      className="hidden-file-input"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </div>
                ) : (
                  <div className="image-preview-wrapper">
                    <img src={imageBase64} alt="Preview" className="image-preview" />
                    <div className="image-preview-overlay">
                      <div className="image-preview-info">
                        <h4>{imageFile.name}</h4>
                        <p>{(imageFile.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <button type="button" className="icon-btn-danger" onClick={clearImage}>
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Config options */}
          <div className="quiz-settings-panel glassmorphism">
            <div className="settings-header">
              <Sliders className="settings-icon" />
              <h3>Quiz Preferences</h3>
            </div>

            <div className="settings-grid">
              {/* Question count */}
              <div className="settings-control">
                <label className="control-label">
                  <span>Questions Quantity</span>
                  <span className="badge-value">{questionCount}</span>
                </label>
                <div className="slider-wrapper">
                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                    className="premium-slider"
                  />
                  <div className="slider-ticks">
                    <span>1</span>
                    <span>5</span>
                    <span>10</span>
                    <span>15</span>
                    <span>20</span>
                  </div>
                </div>
              </div>

              {/* Difficulty */}
              <div className="settings-control">
                <label className="control-label">Difficulty Level</label>
                <div className="pill-selector">
                  {["Easy", "Medium", "Hard"].map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={`pill-btn ${difficulty === level ? "active" : ""}`}
                      onClick={() => setDifficulty(level)}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quiz Style */}
              <div className="settings-control">
                <label className="control-label">Question Style</label>
                <div className="pill-selector">
                  {["Multiple Choice", "True/False"].map((styleOpt) => (
                    <button
                      key={styleOpt}
                      type="button"
                      className={`pill-btn ${quizStyle === styleOpt ? "active" : ""}`}
                      onClick={() => setQuizStyle(styleOpt)}
                    >
                      {styleOpt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="generate-submit-btn glowing-gradient-btn">
            <Sparkles className="submit-sparkle-icon" />
            <span>Compile AI MCQ Quiz</span>
          </button>
        </form>
      </div>
    </div>
  );
}
