'use client';

import React, { useMemo } from 'react';
import { CalendarDays, CheckCircle2, Circle } from 'lucide-react';
import { format } from 'date-fns';
import { Exam } from '../types';
import { calculateUrgency } from '../utils';

import confetti from 'canvas-confetti';

type Props = {
  exams: Exam[];
  completedBlocks: string[];
  setCompletedBlocks: React.Dispatch<React.SetStateAction<string[]>>;
};

export default function WeeklyPlanTab({ exams, completedBlocks, setCompletedBlocks }: Props) {
  const completedBlocksSet = useMemo(() => new Set(completedBlocks), [completedBlocks]);

  // Generate the 7-day plan
  const plan = useMemo(() => {
    const sortedExams = [...exams].sort((a, b) => calculateUrgency(b) - calculateUrgency(a));
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const dateString = format(date, 'yyyy-MM-dd');
      
      // Select 2 subjects to interleave
      // If we have enough exams, mix them up.
      let primary = sortedExams.length > 0 ? sortedExams[i % sortedExams.length] : null;
      let secondary = sortedExams.length > 1 ? sortedExams[(i + 1) % sortedExams.length] : null;

      days.push({
        id: dateString,
        date: date,
        dayName: date.toLocaleDateString('en-US', { weekday: 'long' }),
        shortDate: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        isToday: i === 0,
        blocks: [primary, secondary].filter(Boolean) as Exam[]
      });
    }
    return days;
  }, [exams]);

  const toggleBlock = (blockId: string) => {
    setCompletedBlocks(prev => {
      if (prev.includes(blockId)) {
        return prev.filter(id => id !== blockId);
      } else {
        // Trigger small confetti burst
        confetti({
          particleCount: 50,
          spread: 45,
          origin: { y: 0.8 },
          colors: ['#10b981', '#3b82f6', '#f59e0b']
        });
        return [...prev, blockId];
      }
    });
  };

  if (exams.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center p-12 text-slate-500">
            <CalendarDays size={48} className="mb-4 text-slate-300" />
            <p>Add some subjects first to generate your optimized study plan!</p>
        </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarDays size={24} className="text-indigo-500" /> Strategic Weekly Plan
        </h2>
        <p className="text-slate-500 font-medium">
            Generated using <strong>Spaced Repetition</strong> and <strong>Interleaving</strong> theories. Your weakest and most urgent subjects are prioritized automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {plan.map((day) => (
            <div key={day.id} className={`p-6 rounded-3xl border-2 transition-all ${day.isToday ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/10 shadow-lg shadow-indigo-100 dark:shadow-none' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'}`}>
                <div className="flex justify-between items-end mb-4">
                    <div>
                        <h3 className={`text-xl font-black ${day.isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-800 dark:text-white'}`}>{day.dayName}</h3>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{day.shortDate} {day.isToday && '(Today)'}</p>
                    </div>
                </div>

                <div className="space-y-3">
                    {day.blocks.map((exam, index) => {
                        const blockId = `${day.id}-${exam.id}-${index}`;
                        const isDone = completedBlocksSet.has(blockId);
                        
                        return (
                            <button 
                                key={blockId}
                                onClick={() => toggleBlock(blockId)}
                                className={`w-full text-left p-4 rounded-2xl flex items-center gap-3 transition-all ${isDone ? 'bg-emerald-100/50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'}`}
                            >
                                <div className="shrink-0">
                                    {isDone ? <CheckCircle2 size={24} className="text-emerald-500" /> : <Circle size={24} className="text-slate-400" />}
                                </div>
                                <div>
                                    <p className={`font-bold text-sm ${isDone ? 'line-through opacity-70' : ''}`}>{exam.subject}</p>
                                    <p className="text-xs font-bold opacity-60">2 Focus Sessions</p>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>
        ))}
      </div>
    </div>
  );
}
