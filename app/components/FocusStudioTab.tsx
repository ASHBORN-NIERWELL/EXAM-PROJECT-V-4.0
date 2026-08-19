'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Target,
  Zap,
  Sparkles,
  Brain,
  Flame,
  Shield,
  Clock,
  Volume2,
  VolumeX,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  Sliders,
  Award
} from 'lucide-react';
import { Exam, AIFocusProtocol } from '../types';
import confetti from 'canvas-confetti';
import { analyticsTracker } from '../analytics';
import { calculateAIFocusProtocol, generateAIFocusMissionBrief, generatePracticeQuiz } from '../aiService';
import { cn } from '../utils';

type Props = {
  exams: Exam[];
  onSessionComplete: (examId: string, minutes: number, xpBonus?: number) => void;
  initialExamId?: string;
  initialMinutes?: number;
  initialRationale?: string;
  initialTargetTopic?: string;
};

export default function FocusStudioTab({
  exams,
  onSessionComplete,
  initialExamId,
  initialMinutes,
  initialRationale,
  initialTargetTopic
}: Props) {
  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId || exams[0]?.id || '');
  
  // AI Dynamic Protocol
  const [aiProtocol, setAiProtocol] = useState<AIFocusProtocol | null>(null);
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState<number>(25);
  const [isAIManaged, setIsAIManaged] = useState<boolean>(true);
  const [missionBrief, setMissionBrief] = useState<string>('');
  const [isLoadingBrief, setIsLoadingBrief] = useState(false);

  // Timer State
  const [isActive, setIsActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60); 
  const [totalSecondsElapsed, setTotalSecondsElapsed] = useState(0);
  
  // Ambient Sound / Flow State
  const [isAmbientSoundOn, setIsAmbientSoundOn] = useState(false);
  const [ambientAudio, setAmbientAudio] = useState<any>(null);

  // Post-Session Active Recall Micro-Quiz
  const [completedSessionData, setCompletedSessionData] = useState<{ examId: string; subject: string; minutes: number; xpEarned: number } | null>(null);
  const [microQuiz, setMicroQuiz] = useState<any[]>([]);
  const [isGeneratingMicroQuiz, setIsGeneratingMicroQuiz] = useState(false);
  const [selectedQuizAnswer, setSelectedQuizAnswer] = useState<number | null>(null);
  const [showQuizResult, setShowQuizResult] = useState(false);

  const startTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Selected Exam Object
  const currentExam = exams.find(e => e.id === selectedExamId) || exams[0];

  // Re-calculate AI Protocol when subject changes or initial parameters arrive
  useEffect(() => {
    if (currentExam) {
      const protocol = calculateAIFocusProtocol(currentExam);
      
      // Override with initial parameters if provided
      if (initialMinutes && selectedExamId === initialExamId) {
        protocol.durationMinutes = initialMinutes;
        if (initialRationale) protocol.cognitiveRationale = initialRationale;
        if (initialTargetTopic) protocol.targetObjective = initialTargetTopic;
      }

      setAiProtocol(protocol);

      if (isAIManaged) {
        setSessionDurationMinutes(protocol.durationMinutes);
        setSecondsLeft(protocol.durationMinutes * 60);
      }
      setTotalSecondsElapsed(0);
      setIsActive(false);

      // Load Mission Brief
      setIsLoadingBrief(true);
      generateAIFocusMissionBrief(currentExam.subject, protocol.targetObjective, protocol.durationMinutes)
        .then(brief => setMissionBrief(brief))
        .finally(() => setIsLoadingBrief(false));
    }
  }, [selectedExamId, currentExam?.id, initialExamId, initialMinutes, isAIManaged]);

  // Sync Timer on Active
  useEffect(() => {
    if (isActive) {
      startTimeRef.current = Date.now() - (totalSecondsElapsed * 1000);
      
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const elapsed = Math.floor((now - (startTimeRef.current || 0)) / 1000);
        
        const newSecondsLeft = Math.max(0, (sessionDurationMinutes * 60) - elapsed);
        setSecondsLeft(newSecondsLeft);
        setTotalSecondsElapsed(elapsed);

        // Auto-complete when timer hits 0
        if (newSecondsLeft === 0) {
          handleFinish();
        }
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isActive, sessionDurationMinutes]);

  // Ambient sound oscillator (Web Audio API synthetic white noise / alpha wave)
  const toggleAmbientSound = () => {
    if (typeof window === 'undefined') return;
    if (isAmbientSoundOn) {
      if (ambientAudio) ambientAudio.stop();
      setIsAmbientSoundOn(false);
    } else {
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(108, ctx.currentTime); // 108Hz Alpha-wave resonance
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setAmbientAudio(osc);
        setIsAmbientSoundOn(true);
      } catch (e) {
        console.debug('Audio context not permitted without direct interaction');
      }
    }
  };

  const toggleTimer = () => {
    if (!selectedExamId) return;
    const nextState = !isActive;
    setIsActive(nextState);
    if (nextState) {
      analyticsTracker.startFocusSession(currentExam?.subject || 'General Study', sessionDurationMinutes);
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setSecondsLeft(sessionDurationMinutes * 60);
    setTotalSecondsElapsed(0);
  };

  const triggerConfetti = () => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 6,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#6366f1', '#a855f7', '#ec4899', '#10b981']
      });
      confetti({
        particleCount: 6,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#6366f1', '#a855f7', '#ec4899', '#10b981']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  };

  const handleFinish = () => {
    setIsActive(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (isAmbientSoundOn && ambientAudio) {
      ambientAudio.stop();
      setIsAmbientSoundOn(false);
    }

    triggerConfetti();

    const actualMinutes = Math.max(1, Math.ceil(totalSecondsElapsed / 60));
    const multiplier = aiProtocol?.xpMultiplier || 1.0;
    const basePoints = 5;
    const totalXp = Math.round(basePoints * multiplier);

    onSessionComplete(selectedExamId, actualMinutes, totalXp);

    setCompletedSessionData({
      examId: selectedExamId,
      subject: currentExam?.subject || 'Exam',
      minutes: actualMinutes,
      xpEarned: totalXp
    });

    // Reset timer
    setSecondsLeft(sessionDurationMinutes * 60);
    setTotalSecondsElapsed(0);
  };

  const handleLaunchMicroQuiz = async () => {
    if (!currentExam) return;
    setIsGeneratingMicroQuiz(true);
    setSelectedQuizAnswer(null);
    setShowQuizResult(false);

    try {
      const questions = await generatePracticeQuiz(currentExam.subject, aiProtocol?.targetObjective, [], 2);
      setMicroQuiz(questions);
    } catch (e) {
      console.error('Failed to generate micro quiz', e);
    } finally {
      setIsGeneratingMicroQuiz(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progressPercentage = Math.min(100, Math.round((totalSecondsElapsed / (sessionDurationMinutes * 60)) * 100));

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-500 font-sans pb-12">
      
      {/* Title & AI Control Banner */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold shadow-sm">
          <Sparkles size={14} className="text-amber-400 animate-pulse" />
          <span>AI Adaptive Flow Engine Active</span>
        </div>
        <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-3">
          <Zap className="text-amber-500" size={32} /> Deep Focus Studio
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          The AI system dynamically calibrates session duration, urgency multipliers, and cognitive retention intervals.
        </p>
      </div>

      {/* Main Focus Card */}
      <div className="bg-white dark:bg-slate-900 p-6 md:p-10 rounded-[2.5rem] shadow-xl border border-slate-200 dark:border-slate-800 relative overflow-hidden space-y-8">
        
        {/* Animated Background Fluid Fill */}
        <div 
          className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-indigo-500/10 via-purple-500/5 to-transparent transition-all duration-1000 ease-linear pointer-events-none"
          style={{ height: `${progressPercentage}%`, zIndex: 0 }}
        ></div>

        <div className="relative z-10 space-y-6">
          
          {/* Top Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            
            {/* Subject Picker */}
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase ml-1 block mb-1.5 tracking-wider">
                Target Subject
              </label>
              <select 
                value={selectedExamId} 
                onChange={(e) => setSelectedExamId(e.target.value)}
                disabled={isActive}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl font-bold text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
              >
                {exams.map(e => (
                  <option key={e.id} value={e.id}>
                    {e.subject} ({e.familiarity}% Prepared)
                  </option>
                ))}
              </select>
            </div>

            {/* AI Mode Selector / Overrides */}
            <div>
              <div className="flex items-center justify-between mb-1.5 ml-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Brain size={13} className="text-indigo-500" />
                  <span>AI Flow Protocol</span>
                </label>
                <button
                  onClick={() => setIsAIManaged(!isAIManaged)}
                  className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  <Sliders size={12} />
                  <span>{isAIManaged ? 'Switch to Manual' : 'Let AI Manage'}</span>
                </button>
              </div>

              {isAIManaged ? (
                <div className="p-3 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 rounded-2xl flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                      <span>{aiProtocol?.modeName || 'Adaptive Flow'}</span>
                    </div>
                    <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                      {sessionDurationMinutes}m Block • {aiProtocol?.intensity} Intensity
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 text-white text-[11px] font-black shadow-sm">
                    {aiProtocol?.xpMultiplier || 1.0}× XP
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  {[15, 25, 45, 60].map(mins => (
                    <button
                      key={mins}
                      onClick={() => {
                        setSessionDurationMinutes(mins);
                        setSecondsLeft(mins * 60);
                      }}
                      disabled={isActive}
                      className={cn(
                        "flex-1 py-3 rounded-2xl text-xs font-bold border transition-all",
                        sessionDurationMinutes === mins
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-500/20"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-300"
                      )}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* AI Cognitive Mission Brief Card */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                <Target size={14} className="text-indigo-500" />
                <span>AI Target Objective: <strong className="text-indigo-600 dark:text-indigo-400">{aiProtocol?.targetObjective}</strong></span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {aiProtocol?.suggestedTechnique}
              </span>
            </div>
            
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              {missionBrief || aiProtocol?.cognitiveRationale || 'AI is calibrating focus parameters...'}
            </p>
          </div>

          {/* Huge Timer & Pulse Breathing Guidance */}
          <div className="flex flex-col items-center justify-center py-4 relative">
            
            {/* Breathing Ring for Alpha Waves */}
            <div className={cn(
              "absolute w-64 h-64 rounded-full transition-all duration-1000 -z-10 pointer-events-none",
              isActive ? "bg-indigo-500/10 dark:bg-indigo-400/5 animate-ping opacity-25" : "opacity-0"
            )}></div>

            <div className="text-[5.5rem] md:text-[6.5rem] leading-none font-black text-slate-900 dark:text-white tabular-nums tracking-tighter drop-shadow-sm select-none">
              {formatTime(secondsLeft)}
            </div>

            <div className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mt-2">
              {isActive ? `${progressPercentage}% Completed` : 'Ready for Immersion'}
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center justify-center gap-5 pt-2">
            
            {/* Reset Button */}
            {!isActive && totalSecondsElapsed > 0 && (
              <button 
                onClick={handleReset}
                className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-all cursor-pointer"
                title="Reset Block"
              >
                <RotateCcw size={22} />
              </button>
            )}

            {/* Play / Pause Primary Button */}
            <button 
              onClick={toggleTimer}
              disabled={!selectedExamId}
              className={`px-8 py-5 rounded-3xl text-white font-bold text-base shadow-xl transition-all transform active:scale-95 disabled:opacity-50 flex items-center gap-3 cursor-pointer ${
                isActive 
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/30' 
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-indigo-500/30'
              }`}
            >
              {isActive ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
              <span>{isActive ? 'Pause Focus' : `Start ${sessionDurationMinutes}m Flow`}</span>
            </button>

            {/* Finish Early Button */}
            {isActive && (
              <button 
                onClick={handleFinish}
                className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 transition-all cursor-pointer"
                title="Complete & Log Session Now"
              >
                <CheckCircle2 size={22} />
              </button>
            )}

            {/* Ambient Sound / Alpha Wave Synthesizer */}
            <button
              onClick={toggleAmbientSound}
              className={cn(
                "p-3.5 rounded-2xl border transition-all cursor-pointer",
                isAmbientSoundOn
                  ? "bg-purple-100 dark:bg-purple-950/60 border-purple-300 text-purple-700 dark:text-purple-300 shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600"
              )}
              title="Toggle Alpha Wave 108Hz Focus Resonance"
            >
              {isAmbientSoundOn ? <Volume2 size={22} className="animate-pulse" /> : <VolumeX size={22} />}
            </button>

          </div>

        </div>

      </div>

      {/* Post-Session Victory & AI Micro-Quiz Card */}
      {completedSessionData && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-indigo-950/30 border border-emerald-200 dark:border-emerald-800/80 shadow-md space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
                <Award size={24} />
              </div>
              <div>
                <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Focus Block Completed! +{completedSessionData.xpEarned} Mastery XP
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                  {completedSessionData.minutes} minutes logged for <strong>{completedSessionData.subject}</strong>. Memory retention refreshed to 100%.
                </p>
              </div>
            </div>

            <button
              onClick={handleLaunchMicroQuiz}
              disabled={isGeneratingMicroQuiz}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all self-start sm:self-auto cursor-pointer"
            >
              <Sparkles size={14} className={isGeneratingMicroQuiz ? 'animate-spin' : ''} />
              <span>{isGeneratingMicroQuiz ? 'Generating Quiz...' : '1-Minute Active Recall Check'}</span>
            </button>
          </div>

          {/* Interactive Micro Quiz */}
          {microQuiz.length > 0 && (
            <div className="mt-4 p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  ⚡ Solidification Quiz (Testing Effect)
                </span>
                <span className="text-xs text-slate-400">Question 1 of {microQuiz.length}</span>
              </div>

              <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                {microQuiz[0]?.question}
              </h5>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {microQuiz[0]?.options.map((opt: string, idx: number) => {
                  const isSelected = selectedQuizAnswer === idx;
                  const isCorrect = idx === microQuiz[0].correctAnswerIndex;
                  let style = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200';

                  if (showQuizResult) {
                    if (isCorrect) style = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-800 dark:text-emerald-200 font-bold';
                    else if (isSelected) style = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-800 dark:text-rose-200';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedQuizAnswer(idx);
                        setShowQuizResult(true);
                      }}
                      className={cn("text-left p-3 rounded-xl border text-xs font-medium transition-all", style)}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {showQuizResult && (
                <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-xs text-slate-600 dark:text-slate-300 border border-indigo-100 dark:border-indigo-900/50">
                  <strong className="text-indigo-600 dark:text-indigo-400">Explanation: </strong>
                  {microQuiz[0]?.explanation}
                </div>
              )}
            </div>
          )}

        </div>
      )}

    </div>
  );
}
