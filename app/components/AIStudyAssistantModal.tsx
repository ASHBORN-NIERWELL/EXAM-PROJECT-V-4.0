'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  BookOpen,
  HelpCircle,
  Calendar,
  MessageSquare,
  Key,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Send,
  RefreshCw,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { Exam } from '../types';
import {
  generateStudyNotes,
  generatePracticeQuiz,
  generateSmartStudyStrategy,
  askAITutor,
  getGeminiApiKey,
  saveCustomGeminiApiKey,
  QuizQuestion
} from '../aiService';
import { analyticsTracker } from '../analytics';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  exams: Exam[];
};

type AITab = 'notes' | 'quiz' | 'strategy' | 'tutor' | 'settings';

export default function AIStudyAssistantModal({ isOpen, onClose, exams }: Props) {
  const [activeTab, setActiveTab] = useState<AITab>('notes');
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [selectedUnitIndex, setSelectedUnitIndex] = useState<number | 'all'>('all');
  
  // Custom API key state
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);

  // Notes state
  const [notesOutput, setNotesOutput] = useState<string>('');
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [notesCopied, setNotesCopied] = useState(false);

  // Quiz state
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  // Strategy state
  const [strategyOutput, setStrategyOutput] = useState<string>('');
  const [isGeneratingStrategy, setIsGeneratingStrategy] = useState(false);

  // Tutor state
  const [tutorQuery, setTutorQuery] = useState('');
  const [tutorMessages, setTutorMessages] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
  const [isTutorThinking, setIsTutorThinking] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const key = getGeminiApiKey();
      setHasApiKey(Boolean(key));
      setApiKeyInput(localStorage.getItem('custom_gemini_api_key') || '');
      if (exams.length > 0 && !selectedExamId) {
        setSelectedExamId(exams[0].id);
      }
    }
  }, [isOpen, exams, selectedExamId]);

  if (!isOpen) return null;

  const currentExam = exams.find(e => e.id === selectedExamId) || exams[0];
  const currentUnits = currentExam?.units || [];
  const selectedUnit = selectedUnitIndex !== 'all' ? currentUnits[selectedUnitIndex] : null;

  const handleSaveApiKey = () => {
    saveCustomGeminiApiKey(apiKeyInput);
    setHasApiKey(Boolean(apiKeyInput.trim() || getGeminiApiKey()));
    setApiKeySaved(true);
    setTimeout(() => setApiKeySaved(false), 2000);
  };

  // 1. Generate Notes
  const handleGenerateNotes = async () => {
    if (!currentExam) return;
    setIsGeneratingNotes(true);
    setErrorMessage(null);
    setNotesOutput('');
    analyticsTracker.useAIAssistant('notes_summary', currentExam.subject);

    try {
      const unitName = selectedUnit ? selectedUnit.name : undefined;
      const topics = currentExam.topics?.map(t => t.name) || [];
      const notes = await generateStudyNotes(currentExam.subject, unitName, topics);
      setNotesOutput(notes);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to generate study notes. Check your API key or connection.');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  // 2. Generate Quiz
  const handleGenerateQuiz = async () => {
    if (!currentExam) return;
    setIsGeneratingQuiz(true);
    setErrorMessage(null);
    setQuizQuestions([]);
    setUserAnswers({});
    setShowResults(false);
    analyticsTracker.useAIAssistant('quiz_generator', currentExam.subject);

    try {
      const unitName = selectedUnit ? selectedUnit.name : undefined;
      const topics = currentExam.topics?.map(t => t.name) || [];
      const questions = await generatePracticeQuiz(currentExam.subject, unitName, topics, 4);
      setQuizQuestions(questions);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to generate quiz. Check your API key or connection.');
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  // 3. Generate Strategy
  const handleGenerateStrategy = async () => {
    if (exams.length === 0) return;
    setIsGeneratingStrategy(true);
    setErrorMessage(null);
    setStrategyOutput('');
    analyticsTracker.useAIAssistant('study_plan', 'All Subjects');

    try {
      const strategy = await generateSmartStudyStrategy(exams);
      setStrategyOutput(strategy);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to generate study strategy.');
    } finally {
      setIsGeneratingStrategy(false);
    }
  };

  // 4. Send Tutor Question
  const handleSendTutorMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!tutorQuery.trim() || isTutorThinking) return;

    const userText = tutorQuery.trim();
    setTutorQuery('');
    setErrorMessage(null);
    
    const newHistory = [...tutorMessages, { role: 'user' as const, text: userText }];
    setTutorMessages(newHistory);
    setIsTutorThinking(true);
    analyticsTracker.useAIAssistant('ai_tutor', currentExam?.subject);

    try {
      const reply = await askAITutor(currentExam?.subject || 'Exam Prep', userText, tutorMessages);
      setTutorMessages([...newHistory, { role: 'model' as const, text: reply }]);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to get answer from AI Tutor.');
    } finally {
      setIsTutorThinking(false);
    }
  };

  const copyNotesToClipboard = () => {
    if (notesOutput) {
      navigator.clipboard.writeText(notesOutput);
      setNotesCopied(true);
      setTimeout(() => setNotesCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-800 dark:text-slate-100">
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-indigo-50/50 via-purple-50/30 to-white dark:from-slate-800/80 dark:to-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-purple-600 text-white rounded-2xl shadow-md shadow-indigo-500/20">
              <Sparkles size={22} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 dark:from-indigo-400 dark:to-purple-300">
                  Firebase AI Study Copilot
                </h3>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  Free Tier (Gemini Flash)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                High-yield revision notes, instant practice quizzes, and 24/7 AI tutoring
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 px-6 bg-slate-50/50 dark:bg-slate-900/50 gap-2 overflow-x-auto">
          {[
            { id: 'notes' as const, label: 'Revision Notes', icon: BookOpen },
            { id: 'quiz' as const, label: 'Practice Quiz', icon: HelpCircle },
            { id: 'strategy' as const, label: 'Study Strategy', icon: Calendar },
            { id: 'tutor' as const, label: 'AI Tutor Chat', icon: MessageSquare },
            { id: 'settings' as const, label: 'AI Key / Settings', icon: Key },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMessage(null);
                }}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Global Error Banner */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3.5 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-semibold flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={() => setActiveTab('settings')}
              className="ml-3 underline font-bold hover:text-rose-800 dark:hover:text-rose-200 shrink-0"
            >
              Configure API Key →
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 flex-1 overflow-y-auto">
          
          {/* TAB 1: REVISION NOTES */}
          {activeTab === 'notes' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Select Subject
                  </label>
                  <select
                    value={selectedExamId}
                    onChange={(e) => {
                      setSelectedExamId(e.target.value);
                      setSelectedUnitIndex('all');
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.subject} ({exam.units?.length || 0} units)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Scope / Unit
                  </label>
                  <select
                    value={selectedUnitIndex}
                    onChange={(e) => setSelectedUnitIndex(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">Entire Subject Syllabus</option>
                    {currentUnits.map((unit, idx) => (
                      <option key={unit.id} value={idx}>
                        Unit {idx + 1}: {unit.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generates core formulas, high-yield exam takeaways, mnemonics, and common exam traps.
                </p>
                <button
                  onClick={handleGenerateNotes}
                  disabled={isGeneratingNotes || !currentExam}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-500/20 disabled:opacity-50 transition-all"
                >
                  {isGeneratingNotes ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  {isGeneratingNotes ? 'Synthesizing Notes...' : 'Generate Notes'}
                </button>
              </div>

              {notesOutput && (
                <div className="mt-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 relative">
                  <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-200 dark:border-slate-700">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Generated High-Yield Notes
                    </span>
                    <button
                      onClick={copyNotesToClipboard}
                      className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-200 hover:bg-slate-100 transition-colors"
                    >
                      {notesCopied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      {notesCopied ? 'Copied!' : 'Copy Markdown'}
                    </button>
                  </div>
                  <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap text-slate-700 dark:text-slate-200 font-sans leading-relaxed text-sm">
                    {notesOutput}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PRACTICE QUIZ */}
          {activeTab === 'quiz' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Select Subject
                  </label>
                  <select
                    value={selectedExamId}
                    onChange={(e) => {
                      setSelectedExamId(e.target.value);
                      setSelectedUnitIndex('all');
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {exams.map((exam) => (
                      <option key={exam.id} value={exam.id}>
                        {exam.subject}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Scope
                  </label>
                  <select
                    value={selectedUnitIndex}
                    onChange={(e) => setSelectedUnitIndex(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="all">Entire Subject</option>
                    {currentUnits.map((unit, idx) => (
                      <option key={unit.id} value={idx}>
                        Unit {idx + 1}: {unit.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tests active recall with exam-style questions, instant feedback, and explanations.
                </p>
                <button
                  onClick={handleGenerateQuiz}
                  disabled={isGeneratingQuiz || !currentExam}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-500/20 disabled:opacity-50 transition-all"
                >
                  {isGeneratingQuiz ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  {isGeneratingQuiz ? 'Creating Quiz...' : 'Create Practice Quiz'}
                </button>
              </div>

              {quizQuestions.length > 0 && (
                <div className="space-y-4 mt-6">
                  {quizQuestions.map((q, qIndex) => {
                    const selectedOpt = userAnswers[qIndex];
                    const isAnswered = selectedOpt !== undefined;
                    const isCorrect = isAnswered && selectedOpt === q.correctAnswerIndex;

                    return (
                      <div
                        key={qIndex}
                        className="p-5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-3"
                      >
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                            Question {qIndex + 1} ({q.difficulty})
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                          {q.question}
                        </h4>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {q.options.map((opt, optIndex) => {
                            const isSelected = selectedOpt === optIndex;
                            let btnStyle = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400';
                            
                            if (showResults || isAnswered) {
                              if (optIndex === q.correctAnswerIndex) {
                                btnStyle = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-bold';
                              } else if (isSelected && !isCorrect) {
                                btnStyle = 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-800 dark:text-rose-200';
                              }
                            }

                            return (
                              <button
                                key={optIndex}
                                onClick={() => {
                                  setUserAnswers(prev => ({ ...prev, [qIndex]: optIndex }));
                                }}
                                className={`text-left p-3 rounded-xl border text-xs font-medium transition-all flex items-center justify-between ${btnStyle}`}
                              >
                                <span>{opt}</span>
                                {showResults && optIndex === q.correctAnswerIndex && (
                                  <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                                )}
                                {showResults && isSelected && !isCorrect && (
                                  <XCircle size={16} className="text-rose-500 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {(showResults || isAnswered) && (
                          <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-xl text-xs text-slate-600 dark:text-slate-300 border border-indigo-100 dark:border-indigo-900/50 mt-2">
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">Explanation: </span>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setShowResults(!showResults)}
                      className="px-5 py-2.5 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors"
                    >
                      {showResults ? 'Hide Full Explanations' : 'Reveal All Answers & Scores'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SMART STUDY STRATEGY */}
          {activeTab === 'strategy' && (
            <div className="space-y-5">
              <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                    AI Revision & Urgency Optimizer
                  </h4>
                  <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80">
                    Cross-analyzes all {exams.length} subjects, exam dates, preparedness gaps, and cognitive fatigue.
                  </p>
                </div>
                <button
                  onClick={handleGenerateStrategy}
                  disabled={isGeneratingStrategy || exams.length === 0}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-md shadow-indigo-500/20 disabled:opacity-50 transition-all shrink-0 ml-4"
                >
                  {isGeneratingStrategy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                  {isGeneratingStrategy ? 'Analyzing Workload...' : 'Optimize Schedule'}
                </button>
              </div>

              {strategyOutput && (
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-5">
                  <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap text-slate-700 dark:text-slate-200 font-sans leading-relaxed text-sm">
                    {strategyOutput}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: AI TUTOR CHAT */}
          {activeTab === 'tutor' && (
            <div className="flex flex-col h-[480px]">
              <div className="flex-1 overflow-y-auto space-y-4 p-2">
                {tutorMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                    <MessageSquare size={36} className="mb-2 text-indigo-400/60" />
                    <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">Ask the Exam Tutor Anything</h4>
                    <p className="text-xs max-w-sm mt-1">
                      Stuck on a tricky formula, theorem, or study technique? Ask below for instant structured explanations!
                    </p>
                  </div>
                ) : (
                  tutorMessages.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-indigo-600 text-white rounded-br-none'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))
                )}
                {isTutorThinking && (
                  <div className="flex items-center gap-2 text-xs text-slate-400 p-2">
                    <Loader2 size={14} className="animate-spin text-indigo-500" />
                    <span>AI Tutor is thinking...</span>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendTutorMessage} className="mt-4 flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <input
                  type="text"
                  value={tutorQuery}
                  onChange={(e) => setTutorQuery(e.target.value)}
                  placeholder="Ask a question about your exam topics or concepts..."
                  className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={!tutorQuery.trim() || isTutorThinking}
                  className="px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center disabled:opacity-50 transition-all shadow-md shadow-indigo-500/20"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          )}

          {/* TAB 5: SETTINGS / API KEY */}
          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-xl mx-auto py-4">
              <div className="text-center space-y-2">
                <div className="inline-flex p-3 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-2xl mb-1">
                  <Key size={28} />
                </div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  Google Gemini AI Configuration
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Google provides a 100% free tier for Gemini Flash with 15 requests per minute and 1,500 daily requests.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/70 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                    Gemini API Key
                  </label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    Get a Free Key from Google AI Studio <ExternalLink size={12} />
                  </a>

                  <button
                    onClick={handleSaveApiKey}
                    className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-indigo-500/20 transition-all"
                  >
                    {apiKeySaved ? <Check size={14} /> : null}
                    {apiKeySaved ? 'Saved!' : 'Save Key'}
                  </button>
                </div>
              </div>

              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                  <span className="font-bold">Active Status: </span>
                  {hasApiKey ? 'Ready! Your AI features are active and available.' : 'Not configured yet. Add your key above to enable AI note generation & tutoring.'}
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
