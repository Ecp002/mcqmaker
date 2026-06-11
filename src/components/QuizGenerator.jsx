import { useState, useRef } from "react";
import { Upload, FileText, Image as ImageIcon, Sparkles, Sliders, Trash2, AlertCircle, Brain } from "lucide-react";
import { generateQuizFromText, extractTextFromImage } from "../groq";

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
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  // Setup timers for simulated neural status updates
  const startLoadingAnimation = (customStages) => {
    setLoading(true);
    const stages = customStages || [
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

    return {
      intervalId: interval,
      updateStage: (stageName) => {
        setLoadingStage(stageName);
      }
    };
  };

  // Helper to clean extracted text
  const cleanText = (text) => {
    if (!text) return "";
    return text
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+/g, " ")
      .split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join("\n");
  };

  // CDN loaders for PDF and DOCX extraction
  const loadPdfJS = () => {
    return new Promise((resolve, reject) => {
      if (window.pdfjsLib) {
        resolve(window.pdfjsLib);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
      script.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";
        resolve(window.pdfjsLib);
      };
      script.onerror = () => reject(new Error("Failed to load PDF.js engine."));
      document.head.appendChild(script);
    });
  };

  const extractTextFromPDF = async (file) => {
    const pdfjsLib = await loadPdfJS();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target.result;
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
          let fullText = "";
          
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(" ");
            fullText += pageText + "\n";
          }
          resolve(fullText);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Failed to read file buffer."));
      reader.readAsArrayBuffer(file);
    });
  };

  const loadMammoth = () => {
    return new Promise((resolve, reject) => {
      if (window.mammoth) {
        resolve(window.mammoth);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js";
      script.onload = () => resolve(window.mammoth);
      script.onerror = () => reject(new Error("Failed to load DOCX parsing engine."));
      document.head.appendChild(script);
    });
  };

  const extractTextFromDOCX = async (file) => {
    const mammothLib = await loadMammoth();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target.result;
          const result = await mammothLib.extractRawText({ arrayBuffer });
          resolve(result.value);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(new Error("Failed to read file buffer."));
      reader.readAsArrayBuffer(file);
    });
  };

  // Document file processor helper
  const processDocumentFile = (file) => {
    const extension = file.name.split('.').pop().toLowerCase();
    const allowedExtensions = ["txt", "md", "json", "pdf", "docx"];

    if (!allowedExtensions.includes(extension)) {
      setError("Please upload a valid document (.txt, .md, .json, .pdf, or .docx).");
      return;
    }

    setError("");
    setDocFile(file);

    if (extension === "pdf") {
      setDocContent("[Extracting text from PDF in browser...]");
      extractTextFromPDF(file).then(text => {
        const cleaned = cleanText(text);
        if (!cleaned || cleaned.length < 20) {
          setError("Warning: Could not extract sufficient text from the PDF.");
        }
        setDocContent(cleaned);
      }).catch(err => {
        console.error(err);
        setError("Failed to parse PDF in browser: " + err.message);
        setDocContent("");
      });
    } else if (extension === "docx") {
      setDocContent("[Extracting text from DOCX in browser...]");
      extractTextFromDOCX(file).then(text => {
        const cleaned = cleanText(text);
        if (!cleaned || cleaned.length < 20) {
          setError("Warning: Could not extract sufficient text from the DOCX.");
        }
        setDocContent(cleaned);
      }).catch(err => {
        console.error(err);
        setError("Failed to parse DOCX in browser: " + err.message);
        setDocContent("");
      });
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        setDocContent(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  // Image file processor helper
  const processImageFile = (file) => {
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

  // Handle file reader from picker
  const handleDocChange = (e) => {
    const file = e.target.files[0];
    if (file) processDocumentFile(file);
  };

  // Handle image reader from picker
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) processImageFile(file);
  };

  // Drag and drop events handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDocDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processDocumentFile(e.dataTransfer.files[0]);
    }
  };

  const handleImageDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  // Generate Action
  const handleGenerate = async (e) => {
    e.preventDefault();
    setError("");
    
    if (activeTab === "text") {
      if (!notesText.trim() || notesText.trim().length < 20) {
        setError("Please enter notes content (minimum 20 characters) to generate a high-quality quiz.");
        return;
      }
    } else if (activeTab === "doc") {
      if (!docContent) {
        setError("Please upload a document.");
        return;
      }
    } else if (activeTab === "image") {
      if (!imageBase64) {
        setError("Please upload an image containing study material/notes.");
        return;
      }
    }

    let animation;

    if (activeTab === "image") {
      animation = startLoadingAnimation([
        "Uploading image to Groq Vision...",
        "Running AI OCR to extract notes & diagrams...",
        "Analyzing transcribed note structure...",
        "Consulting Groq AI neural engine...",
        "Generating multiple-choice options...",
        "Assembling final interactive quiz..."
      ]);
    } else {
      animation = startLoadingAnimation();
    }

    try {
      let finalNotesText = "";
      let quizData;

      if (activeTab === "text") {
        finalNotesText = notesText;
      } else if (activeTab === "doc") {
        if (docContent.startsWith("[Extracting text")) {
          throw new Error("Document text extraction is still in progress in your browser. Please wait a moment.");
        }
        finalNotesText = docContent;
      } else if (activeTab === "image") {
        animation.updateStage("Running AI OCR to extract notes & diagrams...");
        finalNotesText = await extractTextFromImage({ base64Image: imageBase64 });
        animation.updateStage("Analyzing transcribed note structure...");
      }

      if (!finalNotesText || finalNotesText.trim().length < 20) {
        throw new Error("The extracted text content is too short (minimum 20 characters) to generate a high-quality quiz.");
      }

      animation.updateStage("Consulting Groq AI neural engine...");

      quizData = await generateQuizFromText({
        text: finalNotesText,
        count: questionCount,
        difficulty,
        style: quizStyle
      });

      clearInterval(animation.intervalId);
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
        sourceContent: finalNotesText.substring(0, 150) + "..."
      });
    } catch (err) {
      if (animation?.intervalId) {
        clearInterval(animation.intervalId);
      }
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
                    className={`drag-drop-area ${dragActive ? "drag-active" : ""}`}
                    onClick={() => fileInputRef.current.click()}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDocDrop}
                  >
                    <Upload className="upload-placeholder-icon" />
                    <h3>Drag & Drop or Click to Browse</h3>
                    <p>Supports PDF, DOCX, text, markdown, or JSON (.pdf, .docx, .txt, .md, .json)</p>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden-file-input"
                      accept=".pdf,.docx,.txt,.md,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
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
                    className={`drag-drop-area ${dragActive ? "drag-active" : ""}`}
                    onClick={() => imageInputRef.current.click()}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleImageDrop}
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
