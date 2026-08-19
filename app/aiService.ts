// app/aiService.ts
'use client';

import { GoogleGenerativeAI } from '@google/generative-ai';
import { differenceInDays, parseISO } from 'date-fns';
import { Exam, PerformanceEvaluation, SubjectDiagnostic, ActionPrescription } from './types';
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
 * 1. High-Yield Performance Data Evaluation Engine
 */
export async function generatePerformanceEvaluation(exams: Exam[]): Promise<PerformanceEvaluation> {
  if (!exams || exams.length === 0) {
    return {
      overallHealthScore: 0,
      overallStatus: 'Critical',
      executiveSummary: 'No active subjects found. Add your upcoming exams to unlock full AI high-yield evaluation.',
      subjectDiagnostics: [],
      todayPrescription: [],
      memoryDecayAlerts: ['Add your syllabus to track Ebbinghaus forgetting curve decay.'],
      cognitiveStrategy: 'Start by importing your syllabus and scheduling focus blocks.',
      evaluatedAt: new Date().toISOString()
    };
  }

  // Pre-calculate quantitative metrics
  const telemetryData = exams.map(exam => {
    const prep = calculatePreparedness(exam);
    const urgency = calculateUrgency(exam);
    
    // Days left calculation
    let daysLeft = 99;
    if (exam.date) {
      try {
        daysLeft = Math.max(0, differenceInDays(parseISO(exam.date), new Date()));
      } catch (e) {
        daysLeft = 99;
      }
    }

    // Memory retention calculation (Ebbinghaus curve estimation)
    let retention = 0;
    let daysSinceLast = 999;
    if (exam.units && exam.units.length > 0) {
      const lastDates = exam.units.filter(u => u.lastStudied).map(u => new Date(u.lastStudied).getTime());
      if (lastDates.length > 0) {
        const mostRecent = Math.max(...lastDates);
        daysSinceLast = differenceInDays(new Date(), new Date(mostRecent));
        retention = Math.max(0, 100 - (daysSinceLast * 10));
      }
    }

    const totalHours = exam.units ? exam.units.reduce((acc, u) => acc + (u.hours || 0), 0) : 0;
    const avgTestScore = exam.units && exam.units.length > 0
      ? Math.round(exam.units.reduce((acc, u) => acc + (u.avgScore || 0), 0) / exam.units.length)
      : 0;

    const topicGaps = exam.topics ? exam.topics.filter(t => t.status === 'bad').map(t => t.name) : [];

    return {
      subject: exam.subject,
      credits: exam.credits || 3,
      daysLeft,
      preparednessPercentage: prep,
      familiarity: exam.familiarity,
      urgencyScore: urgency,
      memoryRetentionPercentage: retention,
      daysSinceLastStudied: daysSinceLast === 999 ? 'Never' : `${daysSinceLast} days ago`,
      totalHoursLogged: totalHours,
      averageTestScore: avgTestScore,
      unresolvedWeakTopics: topicGaps
    };
  });

  const prompt = `
You are an expert psychometrician, academic performance analyst, and cognitive science specialist.
Perform a deep, high-yield evaluation of this student's exam preparation metrics:

Telemetry Data:
${JSON.stringify(telemetryData, null, 2)}

Evaluate the data using:
- **Ebbinghaus Forgetting Curve**: Identify knowledge decay risks.
- **Cognitive Load & Urgency**: Prioritize low preparedness with near deadlines.
- **High-Yield Pareto Principle**: Pinpoint the 20% effort that yields 80% score increase.

Return ONLY a valid, raw JSON object with this exact structure (NO markdown code blocks, no backticks):
{
  "overallHealthScore": 72,
  "overallStatus": "Moderate",
  "executiveSummary": "2-sentence high-impact overview of their readiness, biggest strength, and highest vulnerability.",
  "subjectDiagnostics": [
    {
      "subject": "Subject Name",
      "expectedGrade": "Predicted Grade (e.g. A, B+, C-)",
      "readinessPercentage": 65,
      "riskLevel": "Low" | "Medium" | "High" | "Critical",
      "highYieldFocus": "Specific key area to focus on for biggest score bump",
      "urgentGap": "Main weakness or decay issue"
    }
  ],
  "todayPrescription": [
    {
      "subject": "Subject Name",
      "recommendedMinutes": 45,
      "actionTitle": "Specific study/practice action",
      "rationale": "High-yield cognitive rationale"
    }
  ],
  "memoryDecayAlerts": [
    "Alert 1 regarding memory decay or unstudied subjects"
  ],
  "cognitiveStrategy": "One tailored study technique (e.g., Active Recall, Feynman Technique, Interleaved Practice) suited for today's workload."
}
Ensure "overallStatus" is one of ["Critical", "At Risk", "Moderate", "Strong", "Elite"].
Ensure each subjectDiagnostic riskLevel is one of ["Low", "Medium", "High", "Critical"].
`;

  try {
    const text = await generateContentWithFallback(prompt);
    const cleanJson = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(cleanJson);
    return {
      ...parsed,
      evaluatedAt: new Date().toISOString()
    };
  } catch (err) {
    console.error('Failed to parse AI Performance Diagnostic JSON:', err);
    
    // Deterministic High-Yield Fallback
    const avgPrep = Math.round(telemetryData.reduce((acc, t) => acc + t.preparednessPercentage, 0) / telemetryData.length);
    const criticalSubject = telemetryData.sort((a, b) => b.urgencyScore - a.urgencyScore)[0];

    return {
      overallHealthScore: avgPrep,
      overallStatus: avgPrep > 75 ? 'Strong' : avgPrep > 50 ? 'Moderate' : 'At Risk',
      executiveSummary: `Current academic preparedness is tracked at ${avgPrep}%. ${criticalSubject ? `Top priority is ${criticalSubject.subject} with ${criticalSubject.daysLeft} days remaining.` : 'Maintain consistent revision cadence.'}`,
      subjectDiagnostics: telemetryData.map(t => ({
        subject: t.subject,
        expectedGrade: t.preparednessPercentage > 85 ? 'A' : t.preparednessPercentage > 70 ? 'B+' : t.preparednessPercentage > 50 ? 'B-' : 'C (At Risk)',
        readinessPercentage: t.preparednessPercentage,
        riskLevel: t.preparednessPercentage < 50 || t.daysLeft < 5 ? 'Critical' : t.preparednessPercentage < 70 ? 'Medium' : 'Low',
        highYieldFocus: t.unresolvedWeakTopics.length > 0 ? t.unresolvedWeakTopics.join(', ') : 'Practice unit test problems',
        urgentGap: t.memoryRetentionPercentage < 40 ? 'Severe memory decay - review needed' : `${100 - t.preparednessPercentage}% syllabus gap`
      })),
      todayPrescription: criticalSubject ? [
        {
          subject: criticalSubject.subject,
          recommendedMinutes: 50,
          actionTitle: `Active Recall & Unit Practice on ${criticalSubject.subject}`,
          rationale: 'Addresses highest urgency weight to prevent forgetting curve drop.'
        }
      ] : [],
      memoryDecayAlerts: telemetryData.filter(t => t.memoryRetentionPercentage < 40).map(t => `${t.subject} has reached critical memory decay (${t.memoryRetentionPercentage}% retention).`),
      cognitiveStrategy: 'Implement Active Recall and spaced Pomodoro blocks to maximize knowledge retention.',
      evaluatedAt: new Date().toISOString()
    };
  }
}

/**
 * 2. Generate High-Yield Study Summary & Revision Notes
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
 * 3. Generate Interactive Practice Quiz Questions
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
  const cleanJson = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleanJson);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch (e) {
    console.error('Failed to parse AI quiz JSON:', cleanJson, e);
  }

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
 * 4. Generate Personalized AI Study Strategy & Revision Schedule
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
 * 5. Ask AI Academic Tutor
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

/**
 * 6. Calculate Adaptive AI Focus Protocol Parameters based on Subject Telemetry
 */
export function calculateAIFocusProtocol(exam?: Exam): import('./types').AIFocusProtocol {
  if (!exam) {
    return {
      durationMinutes: 25,
      modeName: 'Standard Pomodoro Flow',
      intensity: 'Balanced',
      xpMultiplier: 1.0,
      targetObjective: 'General Focused Review',
      cognitiveRationale: 'Standard 25-minute baseline for sustained cognitive endurance.',
      suggestedTechnique: 'Active Recall & Summary Note Taking'
    };
  }

  const prep = calculatePreparedness(exam);
  const urgency = calculateUrgency(exam);

  let daysLeft = 99;
  if (exam.date) {
    try {
      daysLeft = Math.max(0, differenceInDays(parseISO(exam.date), new Date()));
    } catch (e) {
      daysLeft = 99;
    }
  }

  // Memory retention calculation
  let retention = 100;
  if (exam.units && exam.units.length > 0) {
    const lastDates = exam.units.filter(u => u.lastStudied).map(u => new Date(u.lastStudied).getTime());
    if (lastDates.length > 0) {
      const mostRecent = Math.max(...lastDates);
      const daysSince = differenceInDays(new Date(), new Date(mostRecent));
      retention = Math.max(0, 100 - (daysSince * 10));
    } else {
      retention = 20;
    }
  }

  const unstudiedUnit = exam.units?.find(u => !u.lastStudied || u.hours === 0);
  const weakTopic = exam.topics?.find(t => t.status === 'bad');

  // Decision Logic:
  // 1. Critical Memory Decay (< 40% retention): Rapid Blitz to restore forgetting curve
  if (retention < 40) {
    return {
      durationMinutes: 20,
      modeName: '⚡ Active Recall Recovery Blitz',
      intensity: 'High Intensity',
      xpMultiplier: 2.0,
      targetObjective: weakTopic?.name || unstudiedUnit?.name || `Core Foundations of ${exam.subject}`,
      cognitiveRationale: `Memory retention has dropped to ${retention}%. A rapid 20-minute retrieval burst triggers synaptic consolidation before memory trace decay.`,
      suggestedTechnique: 'Blurting Method (write everything from memory, then check notes)'
    };
  }

  // 2. High Urgency with Approaching Exam (<= 4 days and prep < 70%): Deep Immersion
  if (daysLeft <= 4 && prep < 70) {
    return {
      durationMinutes: 45,
      modeName: '🔥 High-Yield Exam Immersion',
      intensity: 'Hyperfocus',
      xpMultiplier: 2.5,
      targetObjective: weakTopic?.name || unstudiedUnit?.name || `High-Frequency Exam Problems in ${exam.subject}`,
      cognitiveRationale: `Only ${daysLeft} days until exam with ${100 - prep}% preparation gap. 45-minute deep work block maximizes problem-solving throughput.`,
      suggestedTechnique: 'Past Exam Problem Sets under timed conditions'
    };
  }

  // 3. Moderate Urgency & Syllabus Expansion: 35-min Concept Sprints
  if (prep < 50 || (exam.credits && exam.credits >= 4)) {
    return {
      durationMinutes: 35,
      modeName: '🎯 Deep Concept Mastery Sprint',
      intensity: 'High Intensity',
      xpMultiplier: 1.6,
      targetObjective: unstudiedUnit?.name || weakTopic?.name || `Complex Unit Concepts in ${exam.subject}`,
      cognitiveRationale: `High credit course weight (${exam.credits || 4} credits). 35 minutes provides optimal balance of conceptual depth and cognitive stamina.`,
      suggestedTechnique: 'Feynman Technique (explain complex concepts aloud simply)'
    };
  }

  // 4. Well-Prepared / Spaced Maintenance (> 75% prep): 25-min Maintenance Flow
  if (prep >= 75) {
    return {
      durationMinutes: 25,
      modeName: '🛡️ Spaced Repetition Maintenance',
      intensity: 'Balanced',
      xpMultiplier: 1.2,
      targetObjective: `Fine-tuning & Flashcards for ${exam.subject}`,
      cognitiveRationale: `Strong foundation (${prep}% preparedness). 25 minutes of spaced retrieval prevents forgetting curve erosion.`,
      suggestedTechnique: 'Flashcard Drills & Micro Practice Tests'
    };
  }

  // Default Standard Flow
  return {
    durationMinutes: 30,
    modeName: '✨ AI Adaptive Focus Flow',
    intensity: 'Balanced',
    xpMultiplier: 1.4,
    targetObjective: weakTopic?.name || unstudiedUnit?.name || `Key Chapters in ${exam.subject}`,
    cognitiveRationale: 'AI calibrated duration based on balanced cognitive load and syllabus trajectory.',
    suggestedTechnique: 'Active Reading & Practice Questions'
  };
}

/**
 * 7. Generate Real-time AI Focus Mission Briefing
 */
export async function generateAIFocusMissionBrief(subject: string, targetObjective: string, minutes: number): Promise<string> {
  const prompt = `
You are an elite academic deep-work coach.
The student is starting an AI-prescribed ${minutes}-minute focus session on:
Subject: ${subject}
Target Objective: ${targetObjective}

Provide a 2-sentence laser-focused mission brief:
- Sentence 1: Specific high-yield objective to accomplish in this ${minutes}m block.
- Sentence 2: One mental pitfall to avoid (e.g. passive reading, getting stuck on details).
Keep it inspiring, concise, and actionable without markdown headings.
`;

  try {
    return await generateContentWithFallback(prompt);
  } catch (e) {
    return `Focus exclusively on mastering ${targetObjective} through active problem solving. Avoid passive reading; test your recall after every section.`;
  }
}

