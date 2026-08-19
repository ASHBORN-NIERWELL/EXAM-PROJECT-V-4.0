'use client';

import React, { useState } from 'react';
import { Trash2, Plus, Clock, FileCheck, Award, Calendar, Layers } from 'lucide-react';
import { Unit } from '../types';
import { cn } from '../utils';

type Props = {
  units: Unit[];
  onAddUnit: (name: string, hours: number, tests: number, score: number) => void;
  onDeleteUnit: (unitId: string) => void;
  onDeleteExam: () => void;
};

export default function UnitWidget({ units, onAddUnit, onDeleteUnit, onDeleteExam }: Props) {
  const [name, setName] = useState('');
  const [hours, setHours] = useState<number>(1);
  const [tests, setTests] = useState<number>(0);
  const [score, setScore] = useState<number>(80);

  const handleAdd = () => {
    if (!name.trim()) return;
    onAddUnit(name.trim(), Number(hours) || 0, Number(tests) || 0, Number(score) || 0);
    setName('');
    setHours(1);
    setTests(0);
    setScore(80);
  };

  return (
    <div className="bg-slate-50/70 dark:bg-slate-900/60 p-6 space-y-6">
      
      {/* Units & Logs List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Layers size={14} className="text-indigo-500" /> Syllabus Units & Progress Logs ({units.length})
          </h4>
        </div>

        {units.map(unit => (
          <div 
            key={unit.id} 
            className="flex flex-col sm:flex-row sm:items-center justify-between bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs gap-3 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all"
          >
            <div className="space-y-1">
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                {unit.name}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <span className="flex items-center gap-1">
                  <Clock size={12} /> {unit.hours} hrs studied
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <FileCheck size={12} /> {unit.testsTaken} tests taken
                </span>
                {unit.lastStudied && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Calendar size={11} /> {new Date(unit.lastStudied).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto border-t sm:border-0 border-slate-100 dark:border-slate-700 pt-2 sm:pt-0">
              <div className={cn(
                "text-xs font-black px-3 py-1 rounded-xl border",
                unit.avgScore >= 80 
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800" 
                  : unit.avgScore >= 50 
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800" 
                    : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800"
              )}>
                {unit.avgScore}% Score
              </div>
              
              <button 
                onClick={() => onDeleteUnit(unit.id)} 
                aria-label={`Delete unit ${unit.name}`}
                title="Delete Unit"
                className="p-1.5 text-slate-300 dark:text-slate-600 hover:text-rose-500 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
              >
                <Trash2 size={15}/>
              </button>
            </div>
          </div>
        ))}

        {units.length === 0 && (
          <div className="text-center text-xs text-slate-400 dark:text-slate-500 py-6 italic bg-white dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            No units or chapters logged yet. Add one below to track specific mastery!
          </div>
        )}
      </div>

      {/* Add Progress Log Card */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
          <Plus size={14} className="text-indigo-500" /> Log Unit Progress or Study Session
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div className="col-span-1 sm:col-span-2 md:col-span-4">
            <input 
              aria-label="Unit / Chapter Name"
              placeholder="Unit Name (e.g. Maxwell's Equations, Unit 3 Optics)" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="u-hours" className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Hours Studied
            </label>
            <input 
              id="u-hours"
              aria-label="Study Hours"
              type="number" 
              step="0.5"
              min="0"
              value={hours} 
              onChange={e => setHours(parseFloat(e.target.value) || 0)} 
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="u-tests" className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Tests Taken
            </label>
            <input 
              id="u-tests"
              aria-label="Tests Taken"
              type="number" 
              min="0"
              value={tests} 
              onChange={e => setTests(parseInt(e.target.value) || 0)} 
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="u-score" className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Test Score %
            </label>
            <input 
              id="u-score"
              aria-label="Score Percentage"
              type="number" 
              min="0"
              max="100"
              value={score} 
              onChange={e => setScore(parseInt(e.target.value) || 0)} 
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-end">
            <button 
              onClick={handleAdd} 
              aria-label="Add Unit Log"
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
            >
              <Plus size={14} /> <span>Save Log</span>
            </button>
          </div>
        </div>
      </div>

      {/* Delete Subject Link */}
      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 flex justify-end">
        <button 
          onClick={onDeleteExam} 
          aria-label="Delete Entire Subject"
          className="text-xs text-rose-500 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
        >
          <Trash2 size={13} />
          <span>Delete Subject from Database</span>
        </button>
      </div>

    </div>
  );
}