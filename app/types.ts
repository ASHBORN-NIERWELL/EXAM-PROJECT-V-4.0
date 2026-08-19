// app/types.ts

export type Unit = {
  id: string;
  name: string;
  hours: number;
  testsTaken: number;
  avgScore: number;
  lastStudied: string;
};

export type Topic = {
  id: string;
  name: string;
  status: 'bad' | 'ok' | 'good'; // Literal type
};

export type Exam = {
  id: string;
  subject: string;
  date: string;
  time: string;
  credits: number;
  familiarity: number;
  history: { date: string; score: number }[];
  notes: string;
  units: Unit[];
  topics: Topic[];
};

export type SubjectDiagnostic = {
  subject: string;
  expectedGrade: string;
  readinessPercentage: number;
  riskLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  highYieldFocus: string;
  urgentGap: string;
};

export type ActionPrescription = {
  subject: string;
  recommendedMinutes: number;
  actionTitle: string;
  rationale: string;
};

export type PerformanceEvaluation = {
  overallHealthScore: number;
  overallStatus: 'Critical' | 'At Risk' | 'Moderate' | 'Strong' | 'Elite';
  executiveSummary: string;
  subjectDiagnostics: SubjectDiagnostic[];
  todayPrescription: ActionPrescription[];
  memoryDecayAlerts: string[];
  cognitiveStrategy: string;
  evaluatedAt: string;
};

export type AIFocusProtocol = {
  durationMinutes: number;
  modeName: string;
  intensity: 'Balanced' | 'High Intensity' | 'Hyperfocus';
  xpMultiplier: number;
  targetObjective: string;
  cognitiveRationale: string;
  suggestedTechnique: string;
};