import {
  Type, AlignLeft, Mail, Hash, Phone, Link, CircleDot, SquareCheck, ChevronDown, ToggleLeft,
  Star, Gauge, Calendar, Upload, Quote, Grid3x3, ListOrdered, type LucideIcon,
} from 'lucide-react';
import type { BrandColour, QuestionType } from '../types/form';

export interface QuestionTypeInfo {
  type: QuestionType;
  label: string;
  colour: BrandColour;
  icon: LucideIcon;
  group: 'Text' | 'Choice' | 'Rating' | 'Date' | 'File' | 'Statement';
}

/** DESIGN.md §2 + §6: each question type keeps one colour and one icon everywhere. */
export const QUESTION_TYPES: QuestionTypeInfo[] = [
  { type: 'short_text', label: 'Short text', colour: 'blue', icon: Type, group: 'Text' },
  { type: 'long_text', label: 'Long text', colour: 'blue', icon: AlignLeft, group: 'Text' },
  { type: 'email', label: 'Email', colour: 'blue', icon: Mail, group: 'Text' },
  { type: 'number', label: 'Number', colour: 'blue', icon: Hash, group: 'Text' },
  { type: 'phone', label: 'Phone', colour: 'blue', icon: Phone, group: 'Text' },
  { type: 'url', label: 'Website', colour: 'blue', icon: Link, group: 'Text' },
  { type: 'multiple_choice', label: 'Multiple choice', colour: 'violet', icon: CircleDot, group: 'Choice' },
  { type: 'checkboxes', label: 'Checkboxes', colour: 'violet', icon: SquareCheck, group: 'Choice' },
  { type: 'dropdown', label: 'Dropdown', colour: 'violet', icon: ChevronDown, group: 'Choice' },
  { type: 'yes_no', label: 'Yes or no', colour: 'violet', icon: ToggleLeft, group: 'Choice' },
  { type: 'ranking', label: 'Ranking', colour: 'violet', icon: ListOrdered, group: 'Choice' },
  { type: 'rating', label: 'Rating', colour: 'sun', icon: Star, group: 'Rating' },
  { type: 'opinion_scale', label: 'Opinion scale', colour: 'sun', icon: Gauge, group: 'Rating' },
  { type: 'matrix', label: 'Likert grid', colour: 'sun', icon: Grid3x3, group: 'Rating' },
  { type: 'date', label: 'Date', colour: 'green', icon: Calendar, group: 'Date' },
  { type: 'file_upload', label: 'File upload', colour: 'coral', icon: Upload, group: 'File' },
  { type: 'statement', label: 'Statement', colour: 'pink', icon: Quote, group: 'Statement' },
];

export const TYPE_GROUPS: { name: QuestionTypeInfo['group']; colour: BrandColour }[] = [
  { name: 'Text', colour: 'blue' },
  { name: 'Choice', colour: 'violet' },
  { name: 'Rating', colour: 'sun' },
  { name: 'Date', colour: 'green' },
  { name: 'File', colour: 'coral' },
  { name: 'Statement', colour: 'pink' },
];

const BY_TYPE = Object.fromEntries(QUESTION_TYPES.map((t) => [t.type, t])) as Record<QuestionType, QuestionTypeInfo>;
export const typeInfo = (t: QuestionType): QuestionTypeInfo => BY_TYPE[t] ?? BY_TYPE.short_text;

export const isChoiceType = (t: QuestionType) => t === 'multiple_choice' || t === 'checkboxes' || t === 'dropdown';
export const hasOptions = isChoiceType;
/** Types whose builder shows an editable list of options (with a type-specific heading). */
export const hasOptionList = (t: QuestionType) => isChoiceType(t) || t === 'matrix' || t === 'ranking';
export const isTextType = (t: QuestionType) => ['short_text', 'long_text', 'email', 'number', 'phone', 'url'].includes(t);
