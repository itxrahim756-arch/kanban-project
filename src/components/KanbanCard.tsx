"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Trash2 } from "lucide-react";
import { getInitials } from "@/lib/board";
import type { Card } from "@/types/kanban";

const AVATAR_TONES = [
  "bg-indigo-100 text-indigo-700 ring-indigo-200/80",
  "bg-sky-100 text-sky-700 ring-sky-200/80",
  "bg-emerald-100 text-emerald-700 ring-emerald-200/80",
  "bg-amber-100 text-amber-800 ring-amber-200/80",
  "bg-rose-100 text-rose-700 ring-rose-200/80",
];

function getAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

interface CardBodyProps {
  card: Card;
  onDelete?: () => void;
  isOverlay?: boolean;
  readOnly?: boolean;
}

export function KanbanCardView({
  card,
  onDelete,
  isOverlay = false,
  readOnly = false,
}: CardBodyProps) {
  const initials = getInitials(card.assignee);
  const avatarTone = getAvatarTone(card.assignee);

  return (
    <div
      data-theme-surface="card"
      className={`group rounded-xl border bg-white p-3.5 transition-all select-none ${
        isOverlay
          ? "rotate-[1.5deg] border-indigo-300 shadow-xl ring-2 ring-indigo-500/20 cursor-grabbing"
          : `border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-indigo-200 hover:shadow-[0_6px_16px_rgba(15,23,42,0.07)] ${readOnly ? "" : "cursor-grab active:cursor-grabbing"}`
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[14px] font-semibold leading-snug text-slate-900">
          {card.title}
        </h3>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            onPointerDown={(event) => event.stopPropagation()}
            aria-label={`Delete card ${card.title}`}
            className="shrink-0 rounded-md p-1 text-slate-400 opacity-0 transition-all hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-rose-500/30 group-hover:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {card.details && (
        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">
          {card.details}
        </p>
      )}

      <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-2.5">
        <span
          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ring-1 ${avatarTone}`}
          aria-hidden="true"
        >
          {initials}
        </span>
        <span className="truncate text-xs font-medium text-slate-700">
          {card.assignee}
        </span>
      </div>
    </div>
  );
}

interface KanbanCardProps {
  card: Card;
  columnId: string;
  onDelete: (columnId: string, cardId: string) => void;
  readOnly?: boolean;
}

export function KanbanCard({ card, columnId, onDelete, readOnly = false }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, disabled: readOnly });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid={`card-${card.id}`}
      {...attributes}
      {...listeners}
      className={isDragging ? "opacity-35" : undefined}
    >
      <KanbanCardView
        card={card}
        onDelete={readOnly ? undefined : () => onDelete(columnId, card.id)}
        readOnly={readOnly}
      />
    </div>
  );
}
