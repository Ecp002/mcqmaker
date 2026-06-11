const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

/**
 * Helper to fetch from Groq API
 */
async function callGroqAPI(payload) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("Groq API Key is not configured. Please check your .env file.");
  }

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error?.message || `HTTP error! status: ${response.status}`;
    throw new Error(message);
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No content received from Groq AI.");
  }

  try {
    return JSON.parse(content);
  } catch (e) {
    console.error("Failed to parse JSON from response:", content);
    throw new Error("The AI returned a malformed response. Please try again.", { cause: e });
  }
}

/**
 * Generate MCQs from text notes
 */
export async function generateQuizFromText({ text, count = 5, difficulty = "Medium", style = "Multiple Choice" }) {
  const systemPrompt = `You are a professional quiz generator. Your task is to analyze the provided notes and create a multiple-choice quiz.
You MUST output ONLY a valid JSON object. Do not wrap the JSON in markdown code blocks.
The JSON object must contain an array under the key "questions".
Each question must be an object with:
- "question": string, the question.
- "options": array of exactly 4 strings.
- "correctIndex": number (0, 1, 2, or 3), the zero-based index of the correct option.
- "explanation": string, detailed reasoning why this answer is correct and why other options are incorrect.

Ensure the questions are challenging, technically accurate, and align with the "${difficulty}" difficulty level.
Format all questions as: ${style === "True/False" ? "True/False questions (options must be ['True', 'False', 'N/A', 'N/A'] with correct index being 0 or 1)" : "Standard 4-option MCQs"}.
Generate exactly ${count} questions.`;

  const userPrompt = `Notes content:
"""
${text}
"""

Generate exactly ${count} questions at ${difficulty} difficulty level based on the above notes.`;

  const payload = {
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    response_format: { type: "json_object" },
    temperature: 0.5
  };

  return callGroqAPI(payload);
}

/**
 * Extract text from an image (base64) using Groq Vision
 */
export async function extractTextFromImage({ base64Image }) {
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");

  const userPrompt = `You are a professional OCR and document analysis AI. Your task is to extract and transcribe all readable text, notes, equations, lists, and study materials from the uploaded image.
Output ONLY the raw extracted text. Do not summarize, explain, or add any introductory/concluding commentary. Preserve the formatting, headings, and structure of the notes as closely as possible.`;

  const payload = {
    model: "llama-3.2-11b-vision-preview",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: userPrompt
          },
          {
            type: "image_url",
            image_url: {
              url: `data:image/jpeg;base64,${base64Data}`
            }
          }
        ]
      }
    ],
    temperature: 0.1
  };

  const apiKey = import.meta.env.VITE_GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("Groq API Key is not configured. Please check your .env file.");
  }

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error?.message || `HTTP error! status: ${response.status}`;
    throw new Error(message);
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("No text could be extracted from the image.");
  }

  return content;
}

/**
 * Generate MCQs from an uploaded image (base64) by first extracting text, then using text MCQ generation
 */
export async function generateQuizFromImage({ base64Image, count = 5, difficulty = "Medium", style = "Multiple Choice" }) {
  const extractedText = await extractTextFromImage({ base64Image });
  return generateQuizFromText({ text: extractedText, count, difficulty, style });
}
