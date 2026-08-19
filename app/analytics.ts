// app/analytics.ts
'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { logAnalyticsEvent } from './firebase';

/**
 * Common Analytics event logging helpers
 */
export const analyticsTracker = {
  // Page / Route Tracking
  pageView: (pageName: string, path?: string) => {
    logAnalyticsEvent('page_view', {
      page_title: pageName,
      page_location: typeof window !== 'undefined' ? window.location.href : '',
      page_path: path || (typeof window !== 'undefined' ? window.location.pathname : ''),
    });
  },

  // Auth Events
  auth: (method: 'email' | 'google', type: 'login' | 'sign_up') => {
    logAnalyticsEvent(type === 'login' ? 'login' : 'sign_up', {
      method,
    });
  },

  // Exam Management Events
  createExam: (examSubject: string, credits: number, unitCount: number) => {
    logAnalyticsEvent('exam_created', {
      subject: examSubject,
      credits,
      units_count: unitCount,
    });
  },

  deleteExam: (examSubject: string) => {
    logAnalyticsEvent('exam_deleted', {
      subject: examSubject,
    });
  },

  updateExam: (examSubject: string, fieldChanged: string) => {
    logAnalyticsEvent('exam_updated', {
      subject: examSubject,
      field: fieldChanged,
    });
  },

  toggleTopic: (examSubject: string, unitName: string, topicName: string, isCompleted: boolean) => {
    logAnalyticsEvent('topic_toggle', {
      subject: examSubject,
      unit: unitName,
      topic: topicName,
      completed: isCompleted,
    });
  },

  // Focus Studio / Pomodoro Sessions
  startFocusSession: (subject: string, durationMinutes: number) => {
    logAnalyticsEvent('focus_session_start', {
      subject,
      duration_minutes: durationMinutes,
    });
  },

  completeFocusSession: (subject: string, durationMinutes: number) => {
    logAnalyticsEvent('focus_session_complete', {
      subject,
      duration_minutes: durationMinutes,
    });
  },

  // AI Copilot Events
  useAIAssistant: (feature: 'notes_summary' | 'quiz_generator' | 'study_plan' | 'ai_tutor', subject?: string) => {
    logAnalyticsEvent('ai_assistant_used', {
      feature,
      subject: subject || 'General',
    });
  },

  // UI Navigation / Settings
  switchTab: (tabName: string) => {
    logAnalyticsEvent('tab_switched', {
      tab: tabName,
    });
  },

  toggleDarkMode: (isDark: boolean) => {
    logAnalyticsEvent('toggle_dark_mode', {
      theme: isDark ? 'dark' : 'light',
    });
  }
};

/**
 * Custom React hook for tracking route/page transitions in Next.js
 */
export function useAnalyticsPageView(pageTitle?: string) {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname) {
      analyticsTracker.pageView(pageTitle || pathname, pathname);
    }
  }, [pathname, pageTitle]);
}
