import type { FormDoc, Question } from '../types/form';
import { defaultSettings, defaultThankYou } from './defaults';
import { randomId } from './id';
import { themeFromPreset } from './themes';

export type TemplateId = 'contact' | 'rsvp' | 'feedback' | 'job' | 'quiz' | 'poll';

export interface Template { id: TemplateId; name: string; description: string; build: () => FormDoc }

const o = (...labels: string[]) => labels.map((label) => ({ id: randomId(6), label }));
const q = (p: Omit<Question, 'id' | 'required'> & { required?: boolean; id?: string }): Question => ({
  id: p.id ?? randomId(8), required: p.required ?? true, ...p,
});

function doc(title: string, description: string, questions: Question[], extra: Partial<FormDoc> = {}): FormDoc {
  return {
    title,
    welcome: { enabled: true, title, description, buttonLabel: 'Start' },
    questions,
    thankYou: defaultThankYou(),
    settings: defaultSettings(),
    theme: themeFromPreset('formivo'),
    ...extra,
  };
}

/** A Friday a few weeks from today, written like "Friday 9 January", so template dates are never in the past. */
function friday(weeksAhead: number, withDay = true): string {
  const d = new Date();
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7 || 7) + 7 * weeksAhead);
  const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  return withDay ? `Friday ${date}` : date;
}

export const TEMPLATES: Template[] = [
  {
    id: 'contact', name: 'Contact form', description: 'Name, email and a message.',
    build: () => doc('Contact form', 'Send us a message and we reply within two working days.', [
      q({ type: 'short_text', title: "What's your name?", placeholder: 'Your name' }),
      q({ type: 'email', title: "What's your email address?", placeholder: 'name@example.nl' }),
      q({ type: 'long_text', title: 'How can we help?', placeholder: 'Type your message', max: 2000 }),
    ], { thankYou: { title: 'Thanks, we got your message', description: 'We reply within two working days.', redirectUrl: '' } }),
  },
  {
    id: 'rsvp', name: 'Event RSVP', description: 'Who is coming, and when.',
    build: () => {
      const can = q({ type: 'yes_no', title: 'Can you make it?' });
      can.logic = [{ id: randomId(6), op: 'is', value: 'No', target: 'end' }];
      return doc('Event RSVP', 'Let us know if you can join.', [
        q({ type: 'statement', title: 'Join us for dinner', description: `${friday(2)}, 19:00, at the usual place.`, required: false }),
        q({ type: 'short_text', title: 'Your name', placeholder: 'First and last name' }),
        can,
        q({ type: 'number', title: 'How many guests are you bringing?', min: 0, max: 5, required: false }),
        q({ type: 'long_text', title: 'Any food allergies or wishes?', required: false }),
      ], { theme: themeFromPreset('sunbeam') });
    },
  },
  {
    id: 'feedback', name: 'Customer feedback', description: 'Ratings, a score and open answers.',
    build: () => doc('Customer feedback', 'Two minutes to tell us how we did.', [
      q({ type: 'rating', title: 'How was your experience?', max: 5 }),
      q({ type: 'multiple_choice', title: 'How did you hear about us?', options: o('A friend or colleague', 'Search engine', 'Social media'), allowOther: true }),
      q({ type: 'long_text', title: 'What could we do better?', required: false }),
      q({ type: 'opinion_scale', title: 'How likely are you to recommend us?', minLabel: 'Not likely', maxLabel: 'Very likely' }),
    ]),
  },
  {
    id: 'job', name: 'Job application', description: 'Contact details, CV upload and motivation.',
    build: () => doc('Job application', 'Tell us about yourself.', [
      q({ type: 'short_text', title: "What's your full name?" }),
      q({ type: 'email', title: 'Your email address' }),
      q({ type: 'file_upload', title: 'Upload your CV', description: 'PDF or Word, up to 5 MB.', fileTypes: 'documents' }),
      q({ type: 'url', title: 'Portfolio or LinkedIn', required: false, placeholder: 'https://' }),
      q({ type: 'long_text', title: 'Why do you want this job?', max: 3000 }),
    ]),
  },
  {
    id: 'quiz', name: 'Quiz', description: 'Right answers and a score at the end.',
    build: () => {
      const mc = (title: string, labels: string[], right: number) => {
        const options = o(...labels);
        return q({ type: 'multiple_choice', title, options, correct: options[right].id });
      };
      return doc('Quiz', 'Three questions. No pressure.', [
        mc('What is the capital of the Netherlands?', ['Amsterdam', 'Rotterdam', 'The Hague'], 0),
        mc('How many provinces does the Netherlands have?', ['10', '12', '14'], 1),
        mc('Which river flows through Arnhem?', ['Maas', 'Rhine', 'IJssel'], 1),
      ], {
        settings: { ...defaultSettings(), quiz: true },
        thankYou: { title: 'Thanks for playing', description: 'Share the quiz with a friend and compare scores.', redirectUrl: '' },
        theme: themeFromPreset('lilac-night'),
      });
    },
  },
  {
    id: 'poll', name: 'Poll', description: 'One quick vote.',
    build: () => doc('Poll', 'A quick vote. It takes a few seconds.', [
      q({ type: 'multiple_choice', title: 'Which Friday works best for the office move?', options: o(friday(2, false), friday(3, false), friday(4, false)) }),
      q({ type: 'date', title: 'None of these? Suggest another date', required: false }),
    ], { settings: { ...defaultSettings(), showProgress: false }, theme: themeFromPreset('mint') }),
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);

/** The working demo form on the landing page (screen 01). Answers are never stored. */
export function demoDoc(): FormDoc {
  const d = doc('Formivo demo', '', [
    q({ id: 'd1', type: 'short_text', title: "What's your first name?", placeholder: 'Type your answer' }),
    q({ id: 'd2', type: 'multiple_choice', title: 'What should we build next?', options: o('Signature fields', 'Payments in forms', 'Team workspaces') }),
    q({ id: 'd3', type: 'opinion_scale', title: 'How likely are you to try Formivo?', minLabel: 'Not likely', maxLabel: 'Very likely' }),
    q({ id: 'd4', type: 'email', title: 'Where can we send the results?', required: false, placeholder: 'name@example.nl' }),
  ]);
  d.welcome.enabled = false;
  d.thankYou = { title: 'Thanks for trying the demo', description: 'This was a real Formivo form. Yours can look like this in two minutes.', redirectUrl: '' };
  return d;
}
