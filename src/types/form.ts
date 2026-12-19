/** Every type a question can have. The colour each type belongs to lives in lib/questionTypes.ts. */
export type QuestionType =
  | 'short_text' | 'long_text' | 'email' | 'number' | 'phone' | 'url'
  | 'multiple_choice' | 'checkboxes' | 'dropdown' | 'yes_no'
  | 'rating' | 'opinion_scale' | 'matrix'
  | 'ranking'
  | 'date'
  | 'file_upload'
  | 'statement';

export type BrandColour = 'blue' | 'violet' | 'sun' | 'green' | 'coral' | 'pink';

export interface ChoiceOption { id: string; label: string }

export type LogicOperator = 'is' | 'is_not' | 'contains';

/** "If the answer is / is not / contains <value>, jump to <target>". Target is a question id or 'end'. */
export interface LogicRule { id: string; op: LogicOperator; value: string; target: string }

export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  description?: string;
  required: boolean;
  placeholder?: string;
  /** Choice options. Likert grid: the answer scale (columns). Ranking: the items to put in order. */
  options?: ChoiceOption[];
  /** Likert grid: the statements people rate (rows) */
  rows?: ChoiceOption[];
  allowOther?: boolean;
  randomize?: boolean;
  /** number: min/max value. text: max length (max only). checkboxes: min/max picks. rating: max = stars. */
  min?: number;
  max?: number;
  /** opinion scale end labels */
  minLabel?: string;
  maxLabel?: string;
  logic?: LogicRule[];
  /** Quiz: the right answer. Option id for choice questions, 'yes' or 'no' for yes/no. */
  correct?: string;
  /** file upload: which files are allowed */
  fileTypes?: FileKind;
}

export type FileKind = 'any' | 'documents' | 'images';

export interface WelcomeScreen { enabled: boolean; title: string; description: string; buttonLabel: string }
export interface ThankYouScreen { title: string; description: string; redirectUrl: string }

export type DisplayMode = 'one' | 'classic';

export interface FormSettings {
  displayMode: DisplayMode;
  /** ISO date-time; empty = never */
  closeAt: string;
  /** empty / null = no limit */
  maxResponses: number | null;
  closedMessage: string;
  onePerBrowser: boolean;
  showProgress: boolean;
  /** Quiz mode: mark correct answers and show people their score */
  quiz?: boolean;
}

export type ThemeMode = 'light' | 'dark';

/** DESIGN.md §8: a form's theme JSON. Hex values are allowed here (and only here). */
export interface FormTheme {
  preset: string; // preset id or 'custom'
  mode: ThemeMode;
  background: string;
  backgroundImage: string;
  /** "Darken image" 0–70 (%) */
  overlay: number;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  font: string;
  /** true when the creator picked the text colour themselves */
  customText?: boolean;
}

/** The whole editable form. Stored in forms.doc (draft) and forms.published_doc (live). */
export interface FormDoc {
  title: string;
  welcome: WelcomeScreen;
  questions: Question[];
  thankYou: ThankYouScreen;
  settings: FormSettings;
  theme: FormTheme;
}

export type FormStatus = 'draft' | 'published' | 'closed';

/** A row of the forms table, as the owner sees it. */
export interface FormRow {
  id: string;
  owner_id: string;
  title: string;
  slug: string;
  status: FormStatus;
  doc: FormDoc;
  published_doc: FormDoc | null;
  published_at: string | null;
  view_count: number;
  start_count: number;
  response_count: number;
  created_at: string;
  updated_at: string;
}

export interface FileAnswer { path: string; name: string; size: number; type: string }
/** Likert grid answer: row id → chosen column label */
export type MatrixAnswer = Record<string, string>;
export type AnswerValue = string | number | string[] | boolean | FileAnswer | MatrixAnswer | null;
export type Answers = Record<string, AnswerValue>;

export interface ResponseRow {
  id: string;
  form_id: string;
  answers: Answers;
  completed: boolean;
  user_agent: string | null;
  duration_ms: number | null;
  created_at: string;
}

export interface PublicForm {
  id: string;
  slug: string;
  title: string;
  status: FormStatus;
  is_open: boolean;
  doc: FormDoc;
}
