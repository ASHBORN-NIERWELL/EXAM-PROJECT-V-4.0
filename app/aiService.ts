// app/aiService.ts
'use client';

import { GoogleGenerativeAI } from '@google/generative-ai';
import { Exam } from './types';
import { calculatePreparedness, calculateUrgency } from './utils';

// Priority order for Gemini models with auto-fallback
const GEMINI_MODELS = ['gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-flash-latest'];

// Helper to get active Gemini API key from env or localStorage
export function getGeminiApiKey(): string {
  if (typeof window !== 'undefined') {
    const customKey = localStorage.getItem('custom_gemini_api_key');
    if (customKey && customKey.trim().length > 0) {
      return customKey.trim();
    }
  }
  return process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';
}

export function saveCustomGeminiApiKey(key: string) {
  if (typeof window !== 'undefined') {
    if (key.trim()) {
      localStorage.setItem('custom_gemini_api_key', key.trim());
    } else {
      localStorage.removeItem('custom_gemini_api_key');
    }
  }
}

export function formatGeminiError(err: any): string {
  const msg = err?.message || String(err);
  if (msg.includes('API_KEY_SERVICE_BLOCKED') || msg.includes('403')) {
    return 'Your API key does not have Generative Language permissions enabled. Please generate a free key from Google AI Studio (aistudio.google.com/app/apikey) and paste it in the "AI Key / Settings" tab.';
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('400')) {
    return 'Invalid Gemini API key. Please verify your key in the "AI Key / Settings" tab.';
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return 'Rate limit reached. Please wait a moment before trying again.';
  }
  return msg || 'An error occurred while communicating with Gemini AI.';
}

/**
 * Execute a generation call with automatic fallback across available Flash models
 */
async function generateContentWithFallback(prompt: string): Promise<string> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'Gemini API Key is missing. Please click the "AI Key / Settings" tab to paste your free Google AI Studio key (or add NEXT_PUBLIC_GEMINI_API_KEY to .env.local).'
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError: any = null;

  for (const modelName of GEMINI_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      if (text) return text;
    } catch (err: any) {
      console.warn(`[Gemini] Model ${modelName} failed, attempting next model...`, err?.message);
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to generate response with all available Gemini Flash models.');
}

/**
 * 1. Generate High-Yield Study Summary & Revision Notes
 */
export async function generateStudyNotes(subject: string, unitName?: string, topics: string[] = []): Promise<string> {
  const topicsList = topics.length > 0 ? topics.join(', ') : 'All key syllabus topics';
  const unitContext = unitName ? `Unit/Chapter: "${unitName}"` : 'Complete Subject Overview';

  const prompt = `
You are an expert academic tutor and exam coach.
Generate high-yield, structured revision notes for an upcoming exam.

Subject: ${subject}
${unitContext}
Topics to cover: ${topicsList}

Please format your response in clear, beautiful Markdown with:
1. 📌 **Key Core Concepts & Definitions** (Simple, intuitive explanations)
2. ⚡ **High-Yield Exam Points** (What professors love to test)
3. 📐 **Important Formulas / Rules / Theorems** (if applicable, with brief explanation of terms)
4. ⚠️ **Common Mistakes & Pitfalls to Avoid**
5. 💡 **Memory Hacks & Mnemonics** to remember difficult terms quickly

Keep the explanations clear, concise, and optimized for rapid student revision.
`;

  return generateContentWithFallback(prompt);
}

/**
 * 2. Generate Interactive Practice Quiz Questions
 */
export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export async function generatePracticeQuiz(
  subject: string,
  unitName?: string,
  topics: string[] = [],
  count: number = 4
): Promise<QuizQuestion[]> {
  const topicsList = topics.length > 0 ? topics.join(', ') : 'Subject syllabus';
  const unitContext = unitName ? `Unit: "${unitName}"` : 'General Subject';

  const prompt = `
You are an exam test creator.
Create ${count} multiple-choice practice questions to test a student's preparedness for an exam on:
Subject: ${subject}
${unitContext}
Topics: ${topicsList}

Return ONLY a valid, raw JSON array of objects matching this exact structure without markdown backticks:
[
  {
    "question": "Question text here",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswerIndex": 0,
    "explanation": "Why this answer is correct and key takeaway.",
    "difficulty": "Medium"
  }
]
Ensure each question has exactly 4 options and difficulty is one of ["Easy", "Medium", "Hard"].
`;

  const text = await generateContentWithFallback(prompt);
  
  // Clean JSON output in case markdown code fences are present
  const cleanJson = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleanJson);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (e) {
    console.error('Failed to parse AI quiz JSON:', cleanJson, e);
  }

  // Fallback if parsing fails
  return [
    {
      question: `Which fundamental principle is most critical for ${subject}?`,
      options: ['Core conceptual understanding', 'Memorizing without context', 'Skipping practice problems', 'Guessing on tests'],
      correctAnswerIndex: 0,
      explanation: 'Deep conceptual understanding helps solve both standard and unexpected exam problems.',
      difficulty: 'Easy'
    }
  ];
}

/**
 * 3. Generate Personalized AI Study Strategy & Revision Schedule
 */
export async function generateSmartStudyStrategy(exams: Exam[]): Promise<string> {
  const examSummaries = exams.map(e => {
    const prep = calculatePreparedness(e);
    const urgency = calculateUrgency(e);
    const totalUnits = e.units?.length || 0;
    const studiedUnits = e.units?.filter(u => u.hours > 0).length || 0;
    return `- **${e.subject}**: Exam Date: ${e.date || 'Not set'}, Preparedness: ${prep}%, Studied Units: ${studiedUnits}/${totalUnits}, Urgency Score: ${urgency}`;
  }).join('\n');

  const prompt = `
You are an elite academic productivity coach and study planner.
Analyze this student's upcoming exams and current progress:

${examSummaries}

Provide an actionable, realistic, and inspiring study strategy in Markdown:
1. 🎯 **Priority Ranking**: Which subject needs the most attention today and why.
2. ⏱️ **Recommended Daily Time Allocation** (e.g. Percentage or hours split).
3. 🗓️ **3-Day Focus Action Plan**: Specific next steps for the urgent gaps.
4. 🧠 **Cognitive Technique Tip**: Recommend an effective study method (e.g. Feynman Technique, Active Recall, Blurting, Spaced Repetition) tailored to their workload.
5. 🚀 **Motivational Boost**: A short encouragement to keep them focused.
`;

  return generateContentWithFallback(prompt);
}

/**
 * 4. Ask AI Academic Tutor
 */
export async function askAITutor(
  subject: string,
  userQuestion: string,
  chatHistory: { role: 'user' | 'model'; text: string }[] = []
): Promise<string> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      'Gemini API Key is missing. Please click the "AI Key / Settings" tab to paste your free Google AI Studio key (or add NEXT_PUBLIC_GEMINI_API_KEY to .env.local).'
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError: any = null;

  for (const modelName of GEMINI_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const chat = model.startChat({
        history: chatHistory.map(h => ({
          role: h.role,
          parts: [{ text: h.text }]
        })),
        generationConfig: {
          maxOutputTokens: 1000,
        }
      });

      const prompt = `[Subject Context: ${subject || 'Academic Studies'}]
Question: ${userQuestion}

Please provide a clear, easy-to-understand explanation with steps and intuitive examples if helpful.`;

      const result = await chat.sendMessage(prompt);
      return result.response.text();
    } catch (err: any) {
      console.warn(`[Gemini Tutor] Model ${modelName} failed, attempting next model...`, err?.message);
      lastError = err;
    }
  }

  throw lastError || new Error('Failed to get response from AI Tutor.');
}
