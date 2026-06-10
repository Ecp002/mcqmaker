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
    throw new Error("The AI returned a malformed response. Please try again.");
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
 * Generate MCQs from an uploaded image (base64)
 */
export async function generateQuizFromImage({ base64Image, count = 5, difficulty = "Medium", style = "Multiple Choice" }) {
  // Extract clean base64 data (remove data URI header if present)
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, "");

  const userPrompt = `You are a professional quiz generator. Analyze the text, formulas, diagrams, or notes shown in this image.
Generate exactly ${count} questions at "${difficulty}" difficulty based on the content in this image.
Format all questions as: ${style === "True/False" ? "True/False questions (options must be ['True', 'False', 'N/A', 'N/A'] with correct index being 0 or 1)" : "Standard 4-option MCQs"}.

You MUST return a valid JSON object containing an array of questions under the key "questions".
Each question must have:
- "question": string, the question.
- "options": array of exactly 4 strings.
- "correctIndex": number (0, 1, 2, or 3).
- "explanation": string, explanation of the correct answer.

Return ONLY this JSON object.`;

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
    response_format: { type: "json_object" },
    temperature: 0.5
  };

  return callGroqAPI(payload);
}
