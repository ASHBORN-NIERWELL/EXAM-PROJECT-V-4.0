'use client';

import React from 'react';
import { Calendar, AlertCircle, Target, ArrowRight, Clock, History, BarChart2, Zap } from 'lucide-react';
import { differenceInDays, parseISO, format } from 'date-fns';
import { Exam } from '../types';
import { calculatePomodoro, calculatePreparedness, calculateUrgency } from '../utils';

type Props = {
  exams: Exam[];
  onOpenExam: (id: string) => void;
};

export default function NextExamWidget({ exams, onOpenExam }: Props) {
  
  const focusExam = [...exams].sort((a, b) => {
    return calculateUrgency(b) - calculateUrgency(a);
  })[0];

  const upcomingExams = exams
    .filter(e => {
      try {
        return differenceInDays(parseISO(e.date), new Date()) >= 0;
      } catch (err) {
        return false;
      }
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const nextChronologicalExam = upcomingExams[0];

  if (!focusExam) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm text-center border border-slate-200 dark:border-slate-800 space-y-2">
        <Target size={40} className="mx-auto text-slate-300 dark:text-slate-600" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Your Academic Journey Starts Here</h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">Add your upcoming exams in the Timeline tab to unlock AI priority scheduling.</p>
      </div>
    );
  }

  const preparedness = calculatePreparedness(focusExam);
  const focusGap = 100 - preparedness;
  const focusPoms = calculatePomodoro(focusExam, preparedness);
  const totalHours = focusExam.units ? focusExam.units.reduce((acc, u) => acc + (u.hours || 0), 0) : 0;
  const completedCycles = Math.round(totalHours * 2);
  
  let nextDaysLeft = 0;
  if (nextChronologicalExam?.date) {
    try {
      nextDaysLeft = differenceInDays(parseISO(nextChronologicalExam.date), new Date());
    } catch (e) {
      nextDaysLeft = 0;
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* LEFT: SMART FOCUS NOW (Clickable Card) */}
      <div 
        onClick={() => onOpenExam(focusExam.id)}
        className="lg:col-span-2 bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-950 text-white p-7 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[240px] border border-indigo-700/40 cursor-pointer hover:shadow-2xl hover:border-indigo-400/60 transition-all duration-300 group"
        title="Click to jump to this subject"
      >
        <div className="flex items-center gap-2 mb-4 relative z-10">
            <div className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-sm">
                <Target size={13} className="animate-pulse text-emerald-400" />
                <span>AI Highest Urgency Target</span>
            </div>
            <span className="text-indigo-300 text-xs font-medium group-hover:text-white transition-colors">
              Cognitive Load & Urgency Algorithm
            </span>
        </div>

        <div className="relative z-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight leading-tight group-hover:translate-x-1 transition-transform">
                {focusExam.subject}
            </h2>
            <div className="text-indigo-200 text-xs sm:text-sm flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1"><BarChart2 size={14} /> Gap: <strong>{focusGap}%</strong></span>
                <span className="opacity-40">•</span>
                <span>Credits: <strong>{focusExam.credits}</strong></span>
                <span className="opacity-40">•</span>
                <span>Current Readiness: <strong>{preparedness}%</strong></span>
            </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 relative z-10">
            <div className="bg-white text-indigo-950 px-5 py-3 rounded-2xl font-black text-xs sm:text-sm flex items-center gap-2 shadow-lg group-hover:bg-indigo-50 transition-colors">
                <Zap size={16} className="text-amber-500" />
                <span>Do {focusPoms} Focus Blocks Today</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-indigo-900/60 border border-indigo-700/50 text-indigo-200 text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
                <History size={14} />
                <span>{completedCycles} Cycles Completed</span>
            </div>
        </div>
        
        <Target className="absolute -bottom-10 -right-10 text-indigo-500 opacity-10 rotate-12 group-hover:rotate-45 transition-transform duration-700 pointer-events-none" size={260} />
      </div>

      {/* RIGHT: UP NEXT CHRONOLOGICALLY */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-7 rounded-3xl shadow-sm flex flex-col justify-between relative overflow-hidden group transition-all">
        <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-2">
                <div className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 border border-slate-200/60 dark:border-slate-700/60">
                    <Calendar size={12} className="text-indigo-500" /> Next Upcoming Exam
                </div>
            </div>

            {nextChronologicalExam ? (
                <div className="space-y-4">
                    <div>
                      <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white line-clamp-2">
                          {nextChronologicalExam.subject}
                      </h3>
                      <div className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-1">
                          {format(parseISO(nextChronologicalExam.date), 'MMMM d, yyyy')} {nextChronologicalExam.time ? `at ${nextChronologicalExam.time}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 pt-1">
                        <div>
                            <div className="text-4xl font-black text-indigo-600 dark:text-indigo-400 tracking-tighter">
                                {nextDaysLeft}
                            </div>
                            <div className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Days Remaining</div>
                        </div>
                        <div className="h-10 w-px bg-slate-100 dark:bg-slate-800"></div>
                        <div className="text-xs font-bold leading-relaxed">
                            {nextDaysLeft <= 3 ? (
                                <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded-xl border border-rose-200 dark:border-rose-800">
                                    <AlertCircle size={13}/> Revision Sprint
                                </span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800">
                                On Schedule
                              </span>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="text-slate-400 text-center py-6 text-xs italic">
                    <p>No upcoming exams scheduled.</p>
                </div>
            )}
        </div>
        <ArrowRight className="absolute bottom-6 right-6 text-slate-200 dark:text-slate-800 group-hover:text-indigo-500/20 transition-colors pointer-events-none" size={70} />
      </div>

    </div>
  );
}