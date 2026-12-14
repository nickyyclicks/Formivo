import { useState } from 'react';
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Split } from 'lucide-react';
import type { FormDoc, Question, QuestionType } from '../../types/form';
import { QUESTION_TYPES, TYPE_GROUPS, typeInfo } from '../../lib/questionTypes';
import { questionTitleOrDefault } from '../../lib/defaults';
import type { Selection } from './BuildTab';

/** Builder outline (DESIGN.md §7.5): welcome row, sortable question rows, thank-you row, Add question. */
export function Outline({ doc, selected, onSelect, onReorder, onAdd }: {
  doc: FormDoc; selected: Selection; onSelect: (s: Selection) => void;
  onReorder: (qs: Question[]) => void; onAdd: (t: QuestionType) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [dragging, setDragging] = useState<string | null>(null);
  const counted = doc.questions.filter((q) => q.type !== 'statement');

  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = doc.questions.findIndex((q) => q.id === active.id);
    const to = doc.questions.findIndex((q) => q.id === over.id);
    onReorder(arrayMove(doc.questions, from, to));
  };

  return (
    <div className="grid gap-1 p-4">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="heading m-0">Questions</h2>
        <span className="small text-ink-muted">{counted.length}</span>
      </div>

      <StaticRow letter="W" title="Welcome screen" sub={doc.welcome.enabled ? 'Statement' : 'Off'} current={selected === 'welcome'} onClick={() => onSelect('welcome')} />

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={(e: DragStartEvent) => setDragging(String(e.active.id))} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}
        accessibility={{
          screenReaderInstructions: { draggable: 'To reorder a question, press Space or Enter to lift it, use the arrow keys to move it, then press Space or Enter again to drop it. Press Escape to cancel.' },
        }}>
        <SortableContext items={doc.questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
          <ol className="m-0 grid list-none gap-1 p-0">
            {doc.questions.map((q) => (
              <SortableRow key={q.id} q={q} number={q.type === 'statement' ? null : counted.indexOf(q) + 1}
                current={selected === q.id} dragging={dragging === q.id} onClick={() => onSelect(q.id)} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      <StaticRow letter="T" title="Thank-you screen" sub="Statement" current={selected === 'thankyou'} onClick={() => onSelect('thankyou')} />

      <AddQuestion onAdd={onAdd} />
    </div>
  );
}

function rowSub(q: Question): string {
  const label = typeInfo(q.type).label;
  if (q.type === 'opinion_scale') return `${label}, 0 to 10`;
  if (q.type === 'rating') return `${label}, ${q.max ?? 5} stars`;
  if (q.required && q.type !== 'statement') return `${label}, required`;
  return label;
}

function SortableRow({ q, number, current, dragging, onClick }: { q: Question; number: number | null; current: boolean; dragging: boolean; onClick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, setActivatorNodeRef } = useSortable({ id: q.id });
  const info = typeInfo(q.type);
  const style = { transform: CSS.Transform.toString(transform), transition, zIndex: dragging ? 20 : undefined, position: 'relative' as const };
  const title = questionTitleOrDefault(q);
  return (
    <li ref={setNodeRef} style={style}>
      <div className={`fv-qrow ${dragging ? 'fv-qrow--dragging' : ''}`} aria-current={current || undefined} onClick={onClick}>
        <button type="button" ref={setActivatorNodeRef} className="fv-qrow__handle h-8 cursor-grab rounded-xs border-0 bg-transparent p-0"
          aria-label={`Move question: ${title}`} {...attributes} {...listeners} onClick={(e) => e.stopPropagation()}>
          <GripVertical strokeWidth={1.75} />
        </button>
        <span className={`fv-qrow__num fv-num--${info.colour}`} aria-hidden>{number ?? <info.icon size={14} strokeWidth={1.75} />}</span>
        <button type="button" className="min-w-0 cursor-pointer border-0 bg-transparent p-0 text-left text-ink" onClick={onClick} aria-current={current || undefined}>
          <span className="fv-qrow__title">{title}</span>
          <span className="fv-qrow__sub block">{rowSub(q)}</span>
        </button>
        {q.logic?.some((r) => r.target) ? <span className="fv-qrow__logic"><Split strokeWidth={1.75} aria-hidden />Logic</span> : <span />}
      </div>
    </li>
  );
}

function StaticRow({ letter, title, sub, current, onClick }: { letter: string; title: string; sub: string; current: boolean; onClick: () => void }) {
  return (
    <div className="fv-qrow" aria-current={current || undefined}>
      <span aria-hidden />
      <span className="fv-qrow__num fv-num--pink" aria-hidden>{letter}</span>
      <button type="button" className="min-w-0 cursor-pointer border-0 bg-transparent p-0 text-left text-ink" onClick={onClick} aria-current={current || undefined}>
        <span className="fv-qrow__title">{title}</span>
        <span className="fv-qrow__sub block">{sub}</span>
      </button>
      <span />
    </div>
  );
}

/** "Add question" with the types grouped by colour (DESIGN.md §7.5). */
function AddQuestion({ onAdd }: { onAdd: (t: QuestionType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button type="button" className="fv-btn fv-btn--secondary w-full" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Plus strokeWidth={1.75} aria-hidden />Add question
      </button>
      {open && (
        <div className="mt-2 grid gap-3 rounded-input border border-line bg-surface-raised p-3 shadow-float" role="menu" aria-label="Question types"
          onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
          {TYPE_GROUPS.map((g) => (
            <div key={g.name} className="grid gap-1">
              <span className="caption text-ink-muted">{g.name}</span>
              <div className="flex flex-wrap gap-1">
                {QUESTION_TYPES.filter((t) => t.group === g.name).map((t) => (
                  <button key={t.type} type="button" role="menuitem" className={`fv-chip fv-chip--${t.colour} cursor-pointer border-0`}
                    onClick={() => { onAdd(t.type); setOpen(false); }}>
                    <t.icon strokeWidth={1.75} aria-hidden />{t.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
