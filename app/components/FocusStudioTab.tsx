'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Target, Zap } from 'lucide-react';
import { Exam } from '../types';
import confetti from 'canvas-confetti';
import { analyticsTracker } from '../analytics';

type Props = {
  exams: Exam[];
  onSessionComplete: (examId: string, minutes: number) => void;
};

export default function FocusStudioTab({ exams, onSessionComplete }: Props) {
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  
  const [isActive, setIsActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60); 
  const [totalSecondsElapsed, setTotalSecondsElapsed] = useState(0);
  
  const startTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (exams.length > 0 && !selectedExamId) {
        setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  useEffect(() => {
    if (isActive) {
      startTimeRef.current = Date.now() - (totalSecondsElapsed * 1000);
      
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const elapsed = Math.floor((now - (startTimeRef.current || 0)) / 1000);
        
        const newSecondsLeft = Math.max(0, (25 * 60) - elapsed);
        setSecondsLeft(newSecondsLeft);
        setTotalSecondsElapsed(elapsed);

        // Auto-complete at 0
        if (newSecondsLeft === 0) {
            handleFinish();
        }
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isActive]);

  const toggleTimer = () => {
    if (!selectedExamId) return;
    const nextState = !isActive;
    setIsActive(nextState);
    if (nextState) {
      const subject = exams.find(e => e.id === selectedExamId)?.subject || 'General Study';
      analyticsTracker.startFocusSession(subject, 25);
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setSecondsLeft(25 * 60);
    setTotalSecondsElapsed(0);
  };

  const triggerConfetti = () => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
        confetti({
            particleCount: 5,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#6366f1', '#10b981', '#f59e0b']
        });
        confetti({
            particleCount: 5,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#6366f1', '#10b981', '#f59e0b']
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
    
    // Reward Trigger
    triggerConfetti();

    // Calculate actual minutes studied (round up)
    const minutes = Math.max(1, Math.ceil(totalSecondsElapsed / 60));
    onSessionComplete(selectedExamId, minutes);

    // Reset for next block
    setSecondsLeft(25 * 60);
    setTotalSecondsElapsed(0);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progressPercentage = 100 - ((secondsLeft / (25 * 60)) * 100);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] animate-in fade-in zoom-in-95 duration-500">
      
      <div className="text-center mb-12">
        <h2 className="text-4xl font-black text-slate-900 dark:text-white flex items-center justify-center gap-3 mb-2">
            <Zap className="text-amber-500" size={36} /> Deep Focus Studio
        </h2>
        <p className="text-slate-500 font-medium">Complete a 25-minute block to earn massive XP and master your weakness.</p>
      </div>

      <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg relative overflow-hidden">
        
        {/* Progress Background */}
        <div 
            className="absolute bottom-0 left-0 right-0 bg-indigo-50 dark:bg-indigo-900/20 transition-all duration-1000 ease-linear"
            style={{ height: `${progressPercentage}%`, zIndex: 0 }}
        ></div>

        <div className="relative z-10 flex flex-col items-center">
            
            {/* Subject Selector */}
            <div className="w-full mb-8">
                <label className="text-xs font-bold text-slate-400 uppercase ml-4 block mb-2 tracking-widest">Current Target</label>
                <select 
                    value={selectedExamId} 
                    onChange={(e) => setSelectedExamId(e.target.value)}
                    disabled={isActive}
                    className="w-full p-4 bg-slate-100 dark:bg-slate-800 rounded-2xl font-bold text-lg text-center text-slate-800 dark:text-white focus:outline-none focus:ring-4 focus:ring-indigo-500/30 appearance-none cursor-pointer disabled:opacity-50"
                >
                    <option value="" disabled>Select a subject...</option>
                    {exams.map(e => <option key={e.id} value={e.id}>{e.subject}</option>)}
                </select>
            </div>

            {/* Huge Timer */}
            <div className="mb-12">
                <div className="text-[6rem] leading-none font-black text-slate-800 dark:text-white tabular-nums tracking-tighter drop-shadow-sm">
                    {formatTime(secondsLeft)}
                </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-6">
                {!isActive && totalSecondsElapsed > 0 && (
                     <button 
                         onClick={handleReset}
                         className="p-4 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors"
                     >
                         <RotateCcw size={28} />
                     </button>
                )}

                <button 
                    onClick={toggleTimer}
                    disabled={!selectedExamId}
                    className={`p-8 rounded-full text-white shadow-2xl transition-all transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${isActive ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/50' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/50'}`}
                >
                    {isActive ? <Pause size={48} fill="currentColor" /> : <Play size={48} fill="currentColor" className="ml-2" />}
                </button>

                {isActive && (
                    <button 
                        onClick={handleFinish}
                        className="p-4 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 hover:bg-emerald-200 transition-colors"
                        title="Finish Early"
                    >
                        <Target size={28} />
                    </button>
                )}
            </div>
            
        </div>
      </div>
    </div>
  );
}
