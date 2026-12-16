"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Pencil, Plus } from "lucide-react";
import { KanbanCard } from "@/components/KanbanCard";
import type { Column, NewCardInput } from "@/types/kanban";

const COLUMN_DOTS = [
  "bg-slate-400",
  "bg-sky-500",
  "bg-indigo-500",
  "bg-amber-500",
  "bg-emerald-500",
];

interface KanbanColumnProps {
  column: Column;
  index: number;
  onRename: (columnId: string, title: string) => void;
  onAddCard: (columnId: string, input: NewCardInput) => void;
  onDeleteCard: (columnId: string, cardId: string) => void;
  canEdit?: boolean;
}

export function KanbanColumn({
  column,
  index,
  onRename,
  onAddCard,
  onDeleteCard,
  canEdit = true,
}: KanbanColumnProps) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(column.title);

  const [isAdding, setIsAdding] = useState(false);
  const [cardTitle, setCardTitle] = useState("");
  const [cardDetails, setCardDetails] = useState("");
  const [cardAssignee, setCardAssignee] = useState("");

  const { setNodeRef, isOver } = useDroppable({ id: column.id, disabled: !canEdit });

  const startEditingTitle = () => {
    setTitleDraft(column.title);
    setIsEditingTitle(true);
  };

  const commitTitle = () => {
    onRename(column.id, titleDraft);
    setIsEditingTitle(false);
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commitTitle();
    } else if (event.key === "Escape") {
      setTitleDraft(column.title);
      setIsEditingTitle(false);
    }
  };

  const resetComposer = () => {
    setCardTitle("");
    setCardDetails("");
    setCardAssignee("");
    setIsAdding(false);
  };

  const handleAddSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cardTitle.trim() || !cardAssignee.trim()) {
      return;
    }
    onAddCard(column.id, {
      title: cardTitle,
      details: cardDetails,
      assignee: cardAssignee,
    });
    resetComposer();
  };

  const dotTone = COLUMN_DOTS[index % COLUMN_DOTS.length];

  return (
    <section
      aria-label={column.title}
      data-testid={`column-${column.id}`}
      data-theme-surface="column"
      className={`flex min-h-[540px] flex-col rounded-2xl border p-3 transition-colors ${
        isOver
          ? "border-indigo-300 bg-indigo-50/60"
          : "border-slate-200/80 bg-[#edf0f5]/85"
      }`}
    >
      <header className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotTone}`}
            aria-hidden="true"
          />
          {isEditingTitle && canEdit ? (
            <input
              type="text"
              value={titleDraft}
              onChange={(event) => setTitleDraft(event.target.value)}
              onBlur={commitTitle}
              onKeyDown={handleTitleKeyDown}
              aria-label={`Column name for ${column.title}`}
              autoFocus
              maxLength={40}
              className="w-full rounded-md border border-indigo-400 bg-white px-2 py-0.5 text-sm font-semibold text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          ) : canEdit ? (
            <button
              type="button"
              onClick={startEditingTitle}
              aria-label={`Rename column ${column.title}`}
              className="group/title flex min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            >
              <h2 className="truncate text-sm font-semibold tracking-tight text-slate-800">
                {column.title}
              </h2>
              <Pencil
                className="h-3 w-3 shrink-0 text-slate-400 opacity-0 transition-opacity group-hover/title:opacity-100"
                aria-hidden="true"
              />
            </button>
          ) : (
            <h2 className="truncate px-1 py-0.5 text-sm font-semibold tracking-tight text-slate-800">
              {column.title}
            </h2>
          )}
        </div>

        <span
          data-testid={`count-${column.id}`}
          className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-semibold tabular-nums text-slate-600 shadow-2xs ring-1 ring-slate-200/80"
        >
          {column.cards.length}
        </span>
      </header>

      <div
        ref={setNodeRef}
        data-testid={`dropzone-${column.id}`}
        className="flex flex-1 flex-col gap-2.5"
      >
        <SortableContext
          items={column.cards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.cards.map((card) => (
            <KanbanCard
              key={card.id}
              card={card}
              columnId={column.id}
              onDelete={onDeleteCard}
              readOnly={!canEdit}
            />
          ))}
        </SortableContext>

        {column.cards.length === 0 && !isAdding && (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/80 px-4 py-10 text-center text-xs font-medium text-slate-400">
            Drop a card here
          </div>
        )}
      </div>

      {canEdit && <div className="mt-3">
        {isAdding ? (
          <form
            onSubmit={handleAddSubmit}
            className="rounded-xl border border-indigo-200 bg-white p-3 shadow-sm"
          >
            <input
              type="text"
              value={cardTitle}
              onChange={(event) => setCardTitle(event.target.value)}
              placeholder="Card title"
              aria-label="Card title"
              autoFocus
              required
              maxLength={160}
              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <textarea
              value={cardDetails}
              onChange={(event) => setCardDetails(event.target.value)}
              placeholder="Details"
              aria-label="Card details"
              rows={2}
              className="mt-2 w-full resize-none rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <input
              type="text"
              value={cardAssignee}
              onChange={(event) => setCardAssignee(event.target.value)}
              placeholder="Responsible person"
              aria-label="Responsible person"
              required
              maxLength={100}
              className="mt-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <div className="mt-2.5 flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={resetComposer}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!cardTitle.trim() || !cardAssignee.trim()}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-indigo-300"
              >
                Add card
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            aria-label={`Add card to ${column.title}`}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-transparent py-2 text-xs font-medium text-slate-600 transition-colors hover:border-slate-200/80 hover:bg-white hover:text-slate-900"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add card</span>
          </button>
        )}
      </div>}
    </section>
  );
}
