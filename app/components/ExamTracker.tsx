'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, LayoutDashboard, Calendar, HardDrive, Moon, Sun, Loader2, Sparkles, LogOut } from 'lucide-react';
import { Exam, Unit } from '../types';
import ExamInputForm from './ExamInputForm';
import ExamCard from './ExamCard';
import AnalyticsDashboard from './AnalyticsDashboard';
import NextExamWidget from './NextExamWidget';
import TimetableView from './TimetableView';
import WeeklyPlanTab from './WeeklyPlanTab';
import FocusStudioTab from './FocusStudioTab';
import ToastManager, { type Toast } from './ToastManager'; 
import CharacterEvolution from './CharacterEvolution'; 
import ProfileModal from './ProfileModal'; 
import AIStudyAssistantModal from './AIStudyAssistantModal';
import AIPerformanceWidget from './AIPerformanceWidget';
import { analyticsTracker, useAnalyticsPageView } from '../analytics';
import { cn, calculatePreparedness } from '../utils';
import { db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth } from './AuthProvider';
import { auth } from '../firebase';

const INITIAL_DATA: Exam[] = [
  { 
    id: '1', 
    subject: 'Adv. Electromagnetic Theory', 
    date: '2026-02-15', 
    time: '09:00',
    credits: 4,
    familiarity: 40,
    history: [], 
    notes: '',
    units: [],
    topics: [] 
  },
];

type Tab = 'dashboard' | 'timetable' | 'weekly-plan' | 'focus-studio';

export default function ExamTracker() {
  useAnalyticsPageView('Exam Dashboard');

  const [exams, setExams] = useState<Exam[]>([]);
  const [completedPlanBlocks, setCompletedPlanBlocks] = useState<string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [expandedExamId, setExpandedExamId] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [focusTargetState, setFocusTargetState] = useState<{
    examId?: string;
    minutes?: number;
    rationale?: string;
    targetTopic?: string;
  } | null>(null);
  const { user, profile } = useAuth();

  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
  };
  const removeToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
            const data = docSnap.data();
            if (Array.isArray(data.exams)) setExams(data.exams);
            else setExams(INITIAL_DATA);
            if (data.settings && data.settings.darkMode !== undefined) setDarkMode(data.settings.darkMode);
            if (Array.isArray(data.completedPlanBlocks)) setCompletedPlanBlocks(data.completedPlanBlocks);
        } else {
            setExams(INITIAL_DATA);
        }
      } catch (error) { 
          console.error("Firebase load error:", error);
          setExams(INITIAL_DATA); 
      } 
      finally { setIsLoaded(true); }
    };
    loadData();
  }, [user]);

  useEffect(() => {
    if (!isLoaded) return;
    const saveData = async () => {
      if (!user) return;
      setIsSaving(true);
      try {
        const docRef = doc(db, 'users', user.uid);
        // Save exams and settings, keeping the profile data intact if possible, though merge is better
        await setDoc(docRef, { exams, settings: { darkMode }, completedPlanBlocks }, { merge: true });
      } catch (error) { 
          console.error("Firebase save error:", error);
          showToast("Failed to save data!", "error"); 
      } 
      finally { setTimeout(() => setIsSaving(false), 800); }
    };
    const timeoutId = setTimeout(() => saveData(), 1000); 
    return () => clearTimeout(timeoutId);
  }, [exams, darkMode, completedPlanBlocks, isLoaded, user]);

  const handleSmartFocus = (id: string) => {
    setExpandedExamId(id);
    setTimeout(() => {
        const element = document.getElementById(`exam-card-${id}`);
        if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  // --- HIGH REWARD FUNCTION: Focus Studio Completion ---
  const handleFocusSessionComplete = (examId: string, minutes: number, xpBonus: number = 5) => {
    const targetExam = exams.find(e => e.id === examId);
    const victoryUnit: Unit = {
        id: Date.now().toString(),
        name: `🎯 Focus Session (${minutes}m)`,
        hours: Math.max(0.5, minutes / 60),
        testsTaken: 0,
        avgScore: 0,
        lastStudied: new Date().toISOString()
    };

    setExams(exams.map(e => {
        if (e.id !== examId) return e;
        
        // Dynamic reward: bump familiarity by xpBonus automatically
        const newFamiliarity = Math.min(100, e.familiarity + xpBonus);
        const updatedUnits = [...e.units, victoryUnit];
        const tempExam = { ...e, units: updatedUnits, familiarity: newFamiliarity };
        const newScore = calculatePreparedness(tempExam);
        
        // Add to history
        const newHistory = [...(e.history || []), { date: new Date().toISOString(), score: newScore }];
        return { ...tempExam, history: newHistory };
    }));
    analyticsTracker.completeFocusSession(targetExam?.subject || 'Exam Study', minutes);
    showToast(`Epic! +${xpBonus} Mastery XP to ${targetExam?.subject || 'Exam'}`, "success");
  };

  // ... (Data Handlers with Analytics) ...
  const handleAddExam = (subject: string, date: string, time: string, credits: number, familiarity: number) => {
    const newExam: Exam = { id: Date.now().toString(), subject, date, time, credits, familiarity, units: [], history: [{ date: new Date().toISOString(), score: familiarity }], notes: '', topics: [] };
    setExams([...exams, newExam]);
    analyticsTracker.createExam(subject, credits, 0);
    showToast(`Added "${subject}"`, 'success'); 
    setActiveTab('dashboard'); 
  };
  const handleDeleteExam = (id: string) => { 
    const examToDelete = exams.find(e => e.id === id);
    if (examToDelete) analyticsTracker.deleteExam(examToDelete.subject);
    setExams(exams.filter((e) => e.id !== id)); 
    showToast("Subject deleted", 'info'); 
  };
  const handleUpdateExam = (updatedExam: Exam) => { 
    analyticsTracker.updateExam(updatedExam.subject, 'details');
    setExams(exams.map((e) => (e.id === updatedExam.id ? updatedExam : e))); 
  };
  const handleUpdateFamiliarity = (id: string, score: number) => {
    setExams(exams.map(e => {
      if (e.id !== id) return e;
      const updatedExam = { ...e, familiarity: score };
      const newScore = calculatePreparedness(updatedExam);
      return { ...updatedExam, history: [...(e.history || []), { date: new Date().toISOString(), score: newScore }] };
    }));
  };
  const handleAddUnit = (examId: string, name: string, hours: number, testsTaken: number, avgScore: number) => {
    const newUnit: Unit = { id: Date.now().toString(), name, hours, testsTaken, avgScore, lastStudied: new Date().toISOString() };
    setExams(exams.map(e => {
        if (e.id !== examId) return e;
        const tempExam = { ...e, units: [...e.units, newUnit] };
        return { ...e, units: [...e.units, newUnit], history: [...(e.history || []), { date: new Date().toISOString(), score: calculatePreparedness(tempExam) }] };
    }));
    showToast(`Unit added!`, 'success'); 
  };
  const handleImportUnits = (examId: string, newUnits: Unit[]) => { setExams(exams.map(e => e.id === examId ? { ...e, units: [...e.units, ...newUnits] } : e)); showToast(`Imported units`, 'success'); };
  const handleDeleteUnit = (examId: string, unitId: string) => { setExams(exams.map(e => e.id === examId ? { ...e, units: e.units.filter(u => u.id !== unitId) } : e)); showToast("Unit removed", 'info'); };

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    analyticsTracker.switchTab(tab);
  };

  const handleStartFocusFromAI = (subjectName: string, minutes?: number, rationale?: string, targetTopic?: string) => {
    const target = exams.find(e => 
      e.subject.toLowerCase().includes(subjectName.toLowerCase()) || 
      subjectName.toLowerCase().includes(e.subject.toLowerCase())
    );
    
    if (target) {
      setFocusTargetState({
        examId: target.id,
        minutes,
        rationale,
        targetTopic
      });
    }
    setActiveTab('focus-studio');
    analyticsTracker.switchTab('focus-studio');
    showToast(`AI Calibrated Focus Studio for "${subjectName}"`, 'info');
  };

  const handleToggleTheme = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    analyticsTracker.toggleDarkMode(nextDark);
  };

  if (!isLoaded) {
    return (
        <div className="flex items-center justify-center h-screen text-indigo-600 dark:text-indigo-400 bg-slate-50 dark:bg-slate-950" suppressHydrationWarning={true}>
            <Loader2 className="animate-spin" size={48} />
        </div>
    );
  }

  return (
    <div className="min-h-screen transition-colors duration-300 bg-slate-50 dark:bg-slate-950">
      <ToastManager toasts={toasts} removeToast={removeToast} />
      
      <ProfileModal 
        isOpen={isProfileOpen} 
        onClose={() => setIsProfileOpen(false)} 
        exams={exams} 
      />

      <AIStudyAssistantModal
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        exams={exams}
      />

      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 font-sans">
        
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                  <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Academic Analytics</h1>
                  <div className={cn("text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1 transition-all", isSaving ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400")}>
                      <HardDrive size={12} /> <span className="hidden sm:inline">{isSaving ? "Saving..." : "Saved"}</span>
                  </div>
              </div>
              <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium">Exam preparedness & timetable management.</p>
          </div>

          <div className="flex flex-col items-center md:items-end gap-4 w-full md:w-auto">
             <CharacterEvolution exams={exams} compact={true} />

             <div className="flex flex-wrap items-center justify-center md:justify-end gap-3 w-full">
                 {/* AI Assistant Trigger Button */}
                 <button
                    onClick={() => setIsAIOpen(true)}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white font-bold text-xs shadow-md shadow-indigo-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                    title="Open Firebase Gemini AI Study Copilot"
                 >
                    <Sparkles size={15} className="animate-pulse text-amber-300" />
                    <span>AI Copilot</span>
                 </button>

                 <button 
                    onClick={() => setIsProfileOpen(true)}
                    className="w-10 h-10 shrink-0 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-2xl flex items-center justify-center border-2 border-indigo-200 dark:border-indigo-700 hover:scale-105 transition-transform shadow-sm cursor-pointer"
                    title="Open Profile & Analysis"
                >
                    {profile?.avatar || '🧙‍♂️'}
                </button>
                <button
                    onClick={() => auth.signOut()}
                    className="p-2.5 shrink-0 rounded-xl bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shadow-sm border border-slate-200 dark:border-slate-700 transition-all"
                    title="Log Out"
                >
                    <LogOut size={18} />
                </button>

                <div className="hidden sm:block w-px h-8 bg-slate-200 dark:bg-slate-700 mx-1"></div>

                <button 
                    onClick={handleToggleTheme}
                    className="p-2.5 shrink-0 rounded-xl bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 shadow-sm border border-slate-200 dark:border-slate-700 transition-all"
                    title="Toggle Theme"
                >
                    {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center overflow-x-auto w-full sm:w-auto mt-2 sm:mt-0 snap-x">
                    <button 
                        onClick={() => handleTabChange('dashboard')}
                        className={cn("px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap snap-start", activeTab === 'dashboard' ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
                    >
                        <LayoutDashboard size={16} /> <span className="hidden sm:inline">Dashboard</span>
                    </button>
                    <button 
                        onClick={() => handleTabChange('weekly-plan')}
                        className={cn("px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap snap-start", activeTab === 'weekly-plan' ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
                    >
                        📅 <span className="hidden sm:inline">Weekly Plan</span>
                    </button>
                    <button 
                        onClick={() => handleTabChange('focus-studio')}
                        className={cn("px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap snap-start", activeTab === 'focus-studio' ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
                    >
                        ⚡ <span className="hidden sm:inline">Focus Studio</span>
                    </button>
                    <button 
                        onClick={() => handleTabChange('timetable')}
                        className={cn("px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap snap-start", activeTab === 'timetable' ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200")}
                    >
                        <Calendar size={16} /> <span className="hidden sm:inline">Timeline</span>
                    </button>
                </div>
             </div>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <NextExamWidget exams={exams} onOpenExam={handleSmartFocus} />
              
              {/* AI High-Yield Performance Telemetry & Diagnostic */}
              <AIPerformanceWidget exams={exams} onStartFocusSession={handleStartFocusFromAI} />
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                      <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900 dark:text-white"><BookOpen size={20} /> Subjects Tracker</h2>
                      {exams.map((exam) => (
                          <ExamCard 
                              key={exam.id} 
                              exam={exam}
                              isExpanded={expandedExamId === exam.id} 
                              onToggle={() => setExpandedExamId(prev => prev === exam.id ? null : exam.id)}
                              onDeleteExam={handleDeleteExam}
                              onAddUnit={handleAddUnit}
                              onDeleteUnit={handleDeleteUnit}
                              onImportUnits={handleImportUnits}
                              onUpdateFamiliarity={handleUpdateFamiliarity}
                              onUpdateExam={handleUpdateExam} 
                          />
                      ))}
                      {exams.length === 0 && (
                          <div className="text-center p-12 bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center animate-in fade-in duration-500">
                              <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mb-4 text-indigo-500 dark:text-indigo-400 shadow-sm border border-indigo-100 dark:border-indigo-800">
                                  <BookOpen size={36} />
                              </div>
                              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Your Academic Journey Starts Here</h3>
                              <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-sm mx-auto">
                                  You haven't added any subjects yet. Click the <strong className="text-indigo-600 dark:text-indigo-400">Timeline</strong> tab above to add your first exam and start earning XP!
                              </p>
                              <button 
                                  onClick={() => setActiveTab('timetable')}
                                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all flex items-center gap-2 active:scale-95"
                              >
                                  Get Started
                              </button>
                          </div>
                      )}
                  </div>
                  
                  {/* UPDATED: Removed quiz integration */}
                  <AnalyticsDashboard exams={exams} />
              </div>
          </div>
        )}

        {activeTab === 'weekly-plan' && (
          <WeeklyPlanTab 
            exams={exams} 
            completedBlocks={completedPlanBlocks} 
            setCompletedBlocks={setCompletedPlanBlocks} 
          />
        )}

        {activeTab === 'focus-studio' && (
          <FocusStudioTab 
            exams={exams} 
            onSessionComplete={handleFocusSessionComplete}
            initialExamId={focusTargetState?.examId}
            initialMinutes={focusTargetState?.minutes}
            initialRationale={focusTargetState?.rationale}
            initialTargetTopic={focusTargetState?.targetTopic}
          />
        )}

        {activeTab === 'timetable' && (
          <div className="space-y-6 animate-in fade-in duration-500">
             <ExamInputForm onAdd={handleAddExam} />
             <TimetableView exams={exams} onUpdateExam={handleUpdateExam} />
          </div>
        )}
      </div>
    </div>
  );
}