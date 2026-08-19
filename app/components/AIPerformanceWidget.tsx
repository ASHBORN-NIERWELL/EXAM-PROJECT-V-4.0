'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Activity,
  TrendingUp,
  AlertOctagon,
  CheckCircle2,
  Clock,
  Brain,
  Zap,
  RefreshCw,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ShieldAlert,
  Flame,
  Layers
} from 'lucide-react';
import { Exam, PerformanceEvaluation } from '../types';
import { generatePerformanceEvaluation } from '../aiService';
import { analyticsTracker } from '../analytics';
import { cn } from '../utils';

type Props = {
  exams: Exam[];
  onStartFocusSession?: (subject: string, minutes?: number, rationale?: string, targetTopic?: string) => void;
};

const STORAGE_KEY = 'ai_performance_evaluation_data';
const COLLAPSE_KEY = 'ai_telemetry_collapsed';

export default function AIPerformanceWidget({ exams, onStartFocusSession }: Props) {
  const [evaluation, setEvaluation] = useState<PerformanceEvaluation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Load cached evaluation and collapse state on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        try {
          setEvaluation(JSON.parse(cached));
        } catch (e) {
          console.error('Failed to parse cached evaluation', e);
        }
      }
      const savedCollapsed = localStorage.getItem(COLLAPSE_KEY);
      if (savedCollapsed === 'true') {
        setIsCollapsed(true);
      }
    }
  }, []);

  const toggleCollapse = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    if (typeof window !== 'undefined') {
      localStorage.setItem(COLLAPSE_KEY, nextState ? 'true' : 'false');
    }
  };

  const handleRunEvaluation = async () => {
    if (exams.length === 0) return;
    setIsLoading(true);
    setError(null);
    analyticsTracker.useAIAssistant('study_plan', 'Performance Evaluation');

    try {
      const result = await generatePerformanceEvaluation(exams);
      setEvaluation(result);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to run AI evaluation. Please verify your Gemini API key in settings.');
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-run evaluation if never run before and exams exist
  useEffect(() => {
    if (!evaluation && exams.length > 0 && !isLoading) {
      handleRunEvaluation();
    }
  }, [exams.length]);

  if (exams.length === 0) {
    return null;
  }

  // Visual status configurations
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'Elite':
      case 'Strong':
        return { color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800', icon: CheckCircle2 };
      case 'Moderate':
        return { color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800', icon: TrendingUp };
      case 'At Risk':
      case 'Critical':
      default:
        return { color: 'text-rose-500 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800', icon: AlertOctagon };
    }
  };

  const getRiskBadge = (risk: 'Low' | 'Medium' | 'High' | 'Critical') => {
    switch (risk) {
      case 'Low':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300';
      case 'Medium':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
      case 'High':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300';
      case 'Critical':
      default:
        return 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 animate-pulse';
    }
  };

  const statusBadge = getStatusBadge(evaluation?.overallStatus);
  const StatusIcon = statusBadge.icon;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm space-y-6 transition-all relative overflow-hidden">
      
      {/* Background ambient gradient glow */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-indigo-500/10 via-purple-500/5 to-transparent rounded-full pointer-events-none -mr-20 -mt-20 blur-3xl"></div>

      {/* Header & Evaluation Trigger with Collapse Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md shadow-indigo-500/20">
            <Activity size={22} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white">
                AI High-Yield Performance Telemetry
              </h3>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                Cognitive Analytics
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Ebbinghaus memory decay, urgency weighting, and predicted readiness
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleRunEvaluation}
            disabled={isLoading}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shrink-0"
            title="Refresh live AI analysis"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span className="hidden md:inline">{isLoading ? 'Synthesizing...' : 'Refresh'}</span>
          </button>

          {/* Collapse / Expand Toggle Button */}
          <button
            onClick={toggleCollapse}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all cursor-pointer shrink-0 shadow-sm"
            title={isCollapsed ? "Expand AI Analysis" : "Collapse AI Analysis"}
          >
            {isCollapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
            <span>{isCollapsed ? 'Expand' : 'Collapse'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-start gap-2.5">
          <AlertOctagon size={16} className="shrink-0 mt-0.5 text-rose-500" />
          <p>{error}</p>
        </div>
      )}

      {/* COMPACT VIEW (WHEN COLLAPSED) */}
      {isCollapsed && evaluation && (
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 animate-in fade-in duration-200">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-bold text-slate-400 uppercase">Health Score:</span>
              <span className="text-xl font-black text-slate-900 dark:text-white">
                {evaluation.overallHealthScore}/100
              </span>
            </div>
            
            <span className={cn("px-2.5 py-0.5 rounded-lg border text-[11px] font-black uppercase flex items-center gap-1", statusBadge.color)}>
              <StatusIcon size={12} />
              <span>{evaluation.overallStatus}</span>
            </span>

            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">|</span>

            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium line-clamp-1 max-w-md">
              {evaluation.executiveSummary}
            </p>
          </div>

          <button
            onClick={toggleCollapse}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 shrink-0 ml-auto"
          >
            <span>View Full Diagnostic Breakdown</span>
            <ChevronDown size={14} />
          </button>
        </div>
      )}

      {/* EXPANDED VIEW (KPI Stats & Full Health Breakdown) */}
      {!isCollapsed && evaluation && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* 1. Academic Health Score */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Readiness Health Score
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-slate-900 dark:text-white">
                    {evaluation.overallHealthScore}
                  </span>
                  <span className="text-xs text-slate-400 font-bold">/ 100</span>
                </div>
              </div>
              <div className={cn("px-3 py-1.5 rounded-xl border text-xs font-black uppercase flex items-center gap-1.5", statusBadge.color)}>
                <StatusIcon size={14} />
                <span>{evaluation.overallStatus}</span>
              </div>
            </div>

            {/* 2. Urgent High-Yield Gaps */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Tracked Subjects
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-slate-900 dark:text-white">
                    {evaluation.subjectDiagnostics?.length || exams.length}
                  </span>
                  <span className="text-xs text-slate-400 font-bold">Exams</span>
                </div>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-black uppercase flex items-center gap-1.5">
                <Layers size={14} />
                <span>Active Track</span>
              </div>
            </div>

            {/* 3. Memory Retention Health */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Memory Decay Risk
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-slate-900 dark:text-white">
                    {evaluation.memoryDecayAlerts?.length || 0}
                  </span>
                  <span className="text-xs text-slate-400 font-bold">Vulnerabilities</span>
                </div>
              </div>
              <div className={cn("px-3 py-1.5 rounded-xl border text-xs font-black uppercase flex items-center gap-1.5", (evaluation.memoryDecayAlerts?.length || 0) > 0 ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800" : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800")}>
                <Flame size={14} />
                <span>{(evaluation.memoryDecayAlerts?.length || 0) > 0 ? 'Action Needed' : 'Optimized'}</span>
              </div>
            </div>

          </div>

          {/* Executive Summary Card */}
          <div className="p-4.5 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-purple-50/40 to-slate-50 dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-slate-900/40 border border-indigo-100 dark:border-indigo-900/50 space-y-1.5">
            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold text-xs uppercase tracking-wider">
              <Brain size={15} />
              <span>AI Executive Diagnostic</span>
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed">
              {evaluation.executiveSummary}
            </p>
          </div>

          {/* High-Yield Subject Diagnostic Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp size={14} /> Subject Performance Trajectories & Predicted Grades
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {evaluation.subjectDiagnostics?.map((diag, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h5 className="font-bold text-sm text-slate-900 dark:text-white">
                        {diag.subject}
                      </h5>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                          Predicted Grade: {diag.expectedGrade}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">•</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                          {diag.readinessPercentage}% Readiness
                        </span>
                      </div>
                    </div>

                    <span className={cn("text-[10px] font-black uppercase px-2 py-0.5 rounded-full shrink-0", getRiskBadge(diag.riskLevel))}>
                      {diag.riskLevel} Risk
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-700 dark:text-slate-200">🎯 High-Yield Focus: </strong>
                      {diag.highYieldFocus}
                    </div>
                    {diag.urgentGap && (
                      <div className="text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-600 dark:text-slate-300">⚠️ Vulnerability: </strong>
                        {diag.urgentGap}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Today's High-Yield Action Prescription */}
          {evaluation.todayPrescription && evaluation.todayPrescription.length > 0 && (
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Zap size={14} className="text-amber-500" /> Today's High-Yield Action Prescription
              </h4>

              <div className="space-y-2.5">
                {evaluation.todayPrescription.map((presc, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
                          ⏱️ {presc.recommendedMinutes} mins
                        </span>
                        <h5 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                          {presc.actionTitle}
                        </h5>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        {presc.rationale}
                      </p>
                    </div>

                    {onStartFocusSession && (
                      <button
                        onClick={() => onStartFocusSession(presc.subject, presc.recommendedMinutes, presc.rationale, presc.actionTitle)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all shrink-0 self-start sm:self-auto cursor-pointer"
                      >
                        <span>Start in Focus Studio</span>
                        <ChevronRight size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Spaced Repetition / Cognitive Tip */}
          {evaluation.cognitiveStrategy && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/80 flex items-start gap-3">
              <ShieldAlert size={18} className="text-indigo-500 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="font-bold text-slate-800 dark:text-slate-100">Cognitive Strategy Tip: </span>
                {evaluation.cognitiveStrategy}
              </div>
            </div>
          )}

          <div className="text-[10px] text-slate-400 text-right">
            Evaluated by Gemini Flash AI • {new Date(evaluation.evaluatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>

        </div>
      )}

    </div>
  );
}
