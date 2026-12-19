import type { FormDoc, FormSettings, Question, QuestionType, ThankYouScreen, WelcomeScreen } from '../types/form';
import { randomId } from './id';
import { defaultTheme } from './themes';
import { typeInfo } from './questionTypes';

export const defaultSettings = (): FormSettings => ({
  displayMode: 'one',
  closeAt: '',
  maxResponses: null,
  closedMessage: '',
  onePerBrowser: false,
  showProgress: true,
});

export const defaultWelcome = (title = ''): WelcomeScreen => ({
  enabled: true,
  title: title || 'Welcome',
  description: '',
  buttonLabel: 'Start',
});

export const defaultThankYou = (): ThankYouScreen => ({
  title: 'Thanks for your answers',
  description: 'We got them. You can close this page now.',
  redirectUrl: '',
});

const opts = (...labels: string[]) => labels.map((label) => ({ id: randomId(6), label }));

/** A fresh question of a given type with sensible starting values. */
export function newQuestion(type: QuestionType): Question {
  const base: Question = { id: randomId(8), type, title: '', required: false };
  switch (type) {
    case 'multiple_choice':
    case 'checkboxes':
    case 'dropdown':
      return { ...base, options: opts('Option 1', 'Option 2', 'Option 3') };
    case 'rating':
      return { ...base, max: 5 };
    case 'matrix':
      return { ...base, rows: opts('Statement 1', 'Statement 2', 'Statement 3'), options: opts('Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree') };
    case 'ranking':
      return { ...base, options: opts('Item 1', 'Item 2', 'Item 3') };
    case 'opinion_scale':
      return { ...base, minLabel: 'Not likely', maxLabel: 'Very likely' };
    case 'statement':
      return { ...base, title: '' };
    default:
      return base;
  }
}

/** Shown in the builder outline when a question has no title yet. */
export const questionTitleOrDefault = (q: Question) => q.title.trim() || `Untitled ${typeInfo(q.type).label.toLowerCase()}`;

export function blankDoc(title = 'Untitled form'): FormDoc {
  return {
    title,
    welcome: { ...defaultWelcome(title), enabled: false },
    questions: [{ ...newQuestion('short_text'), title: "What's your name?" }],
    thankYou: defaultThankYou(),
    settings: defaultSettings(),
    theme: defaultTheme(),
  };
}

/** Fill in anything missing from an older or partial doc, so the app never crashes on old data. */
export function normalizeDoc(d: Partial<FormDoc> | null | undefined, fallbackTitle = 'Untitled form'): FormDoc {
  const b = blankDoc(fallbackTitle);
  return {
    title: d?.title ?? fallbackTitle,
    welcome: { ...b.welcome, ...(d?.welcome ?? {}) },
    questions: Array.isArray(d?.questions) ? d!.questions : b.questions,
    thankYou: { ...b.thankYou, ...(d?.thankYou ?? {}) },
    settings: { ...b.settings, ...(d?.settings ?? {}) },
    theme: { ...b.theme, ...(d?.theme ?? {}) },
  };
}
