'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  SlidersHorizontal,
  Timer,
  LayoutList,
  Flame,
  CheckCircle2,
  Calendar,
  Layers,
  GraduationCap,
  BookOpen,
  ArrowUpRight
} from 'lucide-react';
import { differenceInDays, parseISO } from 'date-fns';
import { Exam, Unit, Topic } from '../types'; 
import { calculatePreparedness, calculatePomodoro, cn } from '../utils'; 
import UnitWidget from './UnitWidget';
import UnitImporter from './UnitImporter';
import ProgressWidget from './ProgressWidget'; 
import PomodoroTimer from './PomodoroTimer';
import SyllabusHeatmap from './SyllabusHeatmap';

type Props = {
  exam: Exam;
  isExpanded: boolean;
  onToggle: () => void;
  onDeleteExam: (id: string) => void;
  onAddUnit: (examId: string, name: string, hours: number, tests: number, score: number) => void;
  onImportUnits: (examId: string, units: Unit[]) => void;
  onDeleteUnit: (examId: string, unitId: string) => void;
  onUpdateFamiliarity: (examId: string, score: number) => void;
  onUpdateExam: (updatedExam: Exam) => void; 
};

export default function ExamCard({
  exam,
  isExpanded,
  onToggle,
  onDeleteExam,
  onAddUnit,
  onDeleteUnit,
  onImportUnits,
  onUpdateFamiliarity,
  onUpdateExam
}: Props) {
  const [showImport, setShowImport] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [showSyllabus, setShowSyllabus] = useState(false); 

  const preparedness = calculatePreparedness(exam);
  const pomodoros = calculatePomodoro(exam, preparedness);
  
  let daysLeft = 99;
  if (exam.date) {
    try {
      daysLeft = differenceInDays(parseISO(exam.date), new Date());
    } catch (e) {
      daysLeft = 99;
    }
  }

  const progressStyle = { '--prog-width': `${preparedness}%` } as React.CSSProperties;

  const sessionsToday = Math.round(
    exam.units
      .filter((unit) => {
        if (!unit.lastStudied) return false;
        return new Date(unit.lastStudied).toDateString() === new Date().toDateString();
      })
      .reduce((acc, unit) => acc + (unit.hours * 2), 0)
  );

  const handleUpdateTopics = (newTopics: Topic[]) => {
    const updatedExam = { ...exam, topics: newTopics };
    onUpdateExam(updatedExam);
  };

  const handleSaveSession = (unitName: string, minutes: number, details: string) => {
    const hours = Number((minutes / 60).toFixed(2));
    const finalName = details.trim() ? `${unitName} - ${details}` : unitName;
    onAddUnit(exam.id, finalName, hours, 0, 0);
  };

  // Urgency badge styling
  const getUrgencyBadge = () => {
    if (daysLeft < 0) return { label: 'Completed / Past', color: 'bg-slate-100 dark:bg-slate-800 text-slate-500' };
    if (daysLeft <= 3) return { label: `🚨 ${daysLeft} days left (Critical)`, color: 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800' };
    if (daysLeft <= 7) return { label: `⚡ ${daysLeft} days left (Urgent)`, color: 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' };
    return { label: `📅 ${daysLeft} days left`, color: 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' };
  };

  const urgencyBadge = getUrgencyBadge();

  return (
    <>
      <div 
        id={`exam-card-${exam.id}`}
        className={cn(
          "bg-white dark:bg-slate-900 rounded-3xl border transition-all duration-300 relative scroll-mt-24 shadow-sm hover:shadow-xl hover:-translate-y-0.5 overflow-hidden",
          isExpanded 
            ? "border-indigo-500/80 dark:border-indigo-400/80 ring-2 ring-indigo-500/20 shadow-indigo-500/5" 
            : "border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700"
        )}
      >
        {/* Card Header clickable button */}
        <button 
          onClick={onToggle}
          className="w-full text-left p-6 md:p-7 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors focus:outline-none"
          title={isExpanded ? "Collapse Subject" : "Expand Subject Details"}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
            
            {/* Subject Title & Metadata */}
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {exam.subject}
                </h3>
                <span className={cn("text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full border shadow-2xs", urgencyBadge.color)}>
                  {urgencyBadge.label}
                </span>
              </div>

              {/* Tag Badges */}
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 flex-wrap">
                <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1">
                  <GraduationCap size={13} /> {exam.credits} Credits
                </span>
                
                <span className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl text-[11px] font-extrabold text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 flex items-center gap-1">
                  <Layers size={13} /> {exam.units?.length || 0} Units
                </span>

                {sessionsToday > 0 && (
                  <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-extrabold bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-xl text-[11px] border border-emerald-200 dark:border-emerald-800">
                    <Flame size={13} className="text-emerald-500 animate-pulse" /> {sessionsToday} Focus Cycles Today
                  </span>
                )}
              </div>
            </div>

            {/* Preparedness Score Badge */}
            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1 shrink-0 pt-1">
              <div className="flex items-baseline gap-1">
                <span className={cn(
                  "text-3xl md:text-4xl font-black tabular-nums tracking-tight",
                  preparedness >= 75 ? "text-emerald-600 dark:text-emerald-400" : preparedness >= 50 ? "text-amber-500" : "text-indigo-600 dark:text-indigo-400"
                )}>
                  {preparedness}%
                </span>
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Preparedness
              </span>
            </div>

          </div>

          {/* Glowing Multi-step Progress Bar */}
          <div className="space-y-1.5">
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/50 dark:border-slate-700/50">
              <div 
                className={cn(
                  "h-full rounded-full transition-all duration-700 ease-out shadow-sm",
                  preparedness >= 75 
                    ? "bg-gradient-to-r from-emerald-500 to-teal-400" 
                    : preparedness >= 50 
                      ? "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" 
                      : "bg-gradient-to-r from-indigo-600 to-indigo-400"
                )}
                style={{ width: `${preparedness}%` }} 
              />
            </div>
          </div>
          
          {/* Smart Focus Cue Pill */}
          <div className="mt-4 flex items-center justify-between gap-3 text-xs font-semibold p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 text-indigo-900 dark:text-indigo-200">
            <div className="flex items-center gap-2">
              {sessionsToday > 0 ? (
                <>
                  <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                  <span>
                    <strong className="text-emerald-600 dark:text-emerald-400">{sessionsToday} cycles logged</strong> today. 
                    Targeting <strong>+{pomodoros} more</strong> to reach optimal retention.
                  </span>
                </>
              ) : (
                <>
                  <Clock size={16} className="text-indigo-500 shrink-0" />
                  <span>AI Target: Allocate <strong>{pomodoros} Pomodoro blocks</strong> to close preparedness gap.</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 text-slate-400 dark:text-slate-500 text-[11px] font-bold shrink-0">
              <span>{isExpanded ? 'Collapse' : 'Manage Units'}</span>
              {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </div>
          </div>

        </button>

        {/* EXPANDED ACCORDION VIEW */}
        {isExpanded && (
          <div className="relative border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 animate-in fade-in duration-300">
             
             {/* Quick Action Toolbar */}
             <div className="flex flex-wrap items-center justify-between gap-2.5 p-4 bg-white/80 dark:bg-slate-900/80 border-b border-slate-100 dark:border-slate-800 backdrop-blur-md sticky top-0 z-20">
                <span className="text-xs font-extrabold uppercase text-slate-400 tracking-wider flex items-center gap-1.5 pl-1">
                  <Sparkles size={14} className="text-indigo-500" /> Subject Controls
                </span>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Focus Timer Button */}
                  <button 
                    onClick={() => setShowTimer(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-sm shadow-rose-500/20 transition-all active:scale-95 cursor-pointer"
                    title="Start Quick Focus Timer" 
                  >
                    <Timer size={14} /> <span>Focus Session</span>
                  </button>
                  
                  {/* Syllabus Heatmap Toggle */}
                  <button 
                    onClick={() => setShowSyllabus(!showSyllabus)}
                    className={cn(
                      "flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all active:scale-95 cursor-pointer border",
                      showSyllabus 
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-300 dark:border-amber-700 shadow-sm" 
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700"
                    )}
                    title="Toggle Syllabus Heatmap" 
                  >
                    <LayoutList size={14} /> <span>Syllabus Map</span>
                  </button>

                  {/* Auto-Map Content Button */}
                  <button 
                    onClick={() => setShowImport(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-all active:scale-95 cursor-pointer"
                    title="Import/Map Content from Syllabus Text" 
                  >
                    <BookOpen size={14} /> <span>Import Syllabus</span>
                  </button>
                </div>
             </div>

             {/* Inner Details Container */}
             <div className="p-6 space-y-6">
                <ProgressWidget exam={exam} />
                
                {showSyllabus && (
                    <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
                      <SyllabusHeatmap 
                          topics={exam.topics || []}
                          onUpdateTopics={handleUpdateTopics}
                      />
                    </div>
                )}

                {/* Familiarity Calibration Slider */}
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <SlidersHorizontal size={16} className="text-indigo-500" />
                        <label htmlFor={`fam-${exam.id}`} className="text-xs font-extrabold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                          Baseline Familiarity Score
                        </label>
                      </div>
                      <span className="text-xs font-black text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/50 px-3 py-1 rounded-xl border border-indigo-200 dark:border-indigo-800">
                        {exam.familiarity}% Mastered
                      </span>
                    </div>

                    <input 
                        id={`fam-${exam.id}`}
                        title="Adjust Familiarity Score"
                        type="range" 
                        min="0" 
                        max="100" 
                        value={exam.familiarity} 
                        onChange={(e) => onUpdateFamiliarity(exam.id, parseInt(e.target.value))}
                        className="w-full h-2.5 bg-slate-100 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 hover:accent-indigo-500 transition-all"
                    />
                    <p className="text-[11px] text-slate-400 font-medium">
                      Adjust your starting confidence level. As you log units and focus blocks, the AI automatically computes overall preparedness.
                    </p>
                </div>
             </div>

            {/* Units & Logs Listing */}
            <div className="border-t border-slate-200/80 dark:border-slate-800">
                <UnitWidget 
                  units={exam.units}
                  onAddUnit={(n, h, t, s) => onAddUnit(exam.id, n, h, t, s)}
                  onDeleteUnit={(unitId) => onDeleteUnit(exam.id, unitId)}
                  onDeleteExam={() => onDeleteExam(exam.id)}
                />
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <UnitImporter 
        isOpen={showImport} 
        onClose={() => setShowImport(false)} 
        onImport={(u) => onImportUnits(exam.id, u)} 
      />

      <PomodoroTimer 
        isOpen={showTimer}
        subjectName={exam.subject}
        onClose={() => setShowTimer(false)}
        onSaveSession={handleSaveSession}
      />
    </>
  );
}