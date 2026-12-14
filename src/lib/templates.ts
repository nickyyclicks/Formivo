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
        q({ type: 'statement', title: 'Join us for dinner', description: 'Friday 19 December, 19:00, at the usual place.', required: false }),
        can,
        q({ type: 'date', title: 'When will you arrive?', required: false }),
        q({ type: 'short_text', title: 'Your name', placeholder: 'First and last name' }),
        q({ type: 'number', title: 'How many guests are you bringing?', min: 0, max: 5, required: false }),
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
    build: () => doc('Job application', 'Tell us about yourself. It takes about five minutes.', [
      q({ type: 'short_text', title: "What's your full name?" }),
      q({ type: 'email', title: 'Your email address' }),
      q({ type: 'file_upload', title: 'Upload your CV', description: 'PDF or Word, up to 5 MB.' }),
      q({ type: 'url', title: 'Portfolio or LinkedIn', required: false, placeholder: 'https://' }),
      q({ type: 'long_text', title: 'Why do you want this job?', max: 3000 }),
    ]),
  },
  {
    id: 'quiz', name: 'Quiz', description: 'Multiple choice questions.',
    build: () => doc('Quiz', 'Three questions. No pressure.', [
      q({ type: 'multiple_choice', title: 'What is the capital of the Netherlands?', options: o('Amsterdam', 'Rotterdam', 'The Hague') }),
      q({ type: 'multiple_choice', title: 'How many provinces does the Netherlands have?', options: o('10', '12', '14') }),
      q({ type: 'multiple_choice', title: 'Which river flows through Arnhem?', options: o('Maas', 'Rhine', 'IJssel') }),
    ], { theme: themeFromPreset('lilac-night') }),
  },
  {
    id: 'poll', name: 'Poll', description: 'One quick vote.',
    build: () => doc('Poll', 'One quick question.', [
      q({ type: 'multiple_choice', title: 'Which Friday works best for the office move?', options: o('5 December', '12 December', '19 December') }),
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
