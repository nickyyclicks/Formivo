import type { BrandColour, Question } from '../../types/form';
import { typeInfo } from '../../lib/questionTypes';

const WIDTHS = ['70%', '48%', '82%', '58%'];

/** The signature field stack: one pill per question (max 4) in its type colour, on the tint of the first. */
export function FieldStack({ colours, className = '', pill = 'formcard', drop }: { colours: BrandColour[]; className?: string; pill?: 'formcard' | 'stack'; drop?: boolean }) {
  const cs = colours.slice(0, 4);
  const first = cs[0] ?? 'blue';
  if (pill === 'stack') {
    return (
      <div className={`fv-stack ${drop ? 'fv-stack--drop' : ''} ${className}`} aria-hidden>
        {cs.map((c, i) => <i key={i} className={`fv-c-${c}`} style={{ width: WIDTHS[i % 4], animationDelay: `${i * 60}ms` }} />)}
      </div>
    );
  }
  return (
    <div className={`fv-formcard__stack fv-t-${first} ${className}`} aria-hidden>
      {cs.map((c, i) => <i key={i} className={`fv-c-${c}`} style={{ width: WIDTHS[i % 4] }} />)}
    </div>
  );
}

export const coloursOf = (qs: Question[]): BrandColour[] => {
  const c = qs.map((q) => typeInfo(q.type).colour);
  return c.length ? c : ['blue'];
};
