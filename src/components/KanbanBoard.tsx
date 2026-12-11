"use client";

import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import {
  addCard,
  deleteCard,
  findColumnByItemId,
  moveCard,
  renameColumn,
} from "@/lib/board";
import { KanbanCardView } from "@/components/KanbanCard";
import { KanbanColumn } from "@/components/KanbanColumn";
import type { Card, Column, NewCardInput } from "@/types/kanban";

export function KanbanBoard() {
  const [columns, setColumns] = useState<Column[]>(INITIAL_COLUMNS);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeCard: Card | undefined = activeCardId
    ? columns
        .flatMap((column) => column.cards)
        .find((card) => card.id === activeCardId)
    : undefined;

  const totalCards = columns.reduce(
    (sum, column) => sum + column.cards.length,
    0
  );

  const handleRenameColumn = (columnId: string, title: string) => {
    setColumns((prev) => renameColumn(prev, columnId, title));
  };

  const handleAddCard = (columnId: string, input: NewCardInput) => {
    setColumns((prev) => addCard(prev, columnId, input));
  };

  const handleDeleteCard = (columnId: string, cardId: string) => {
    setColumns((prev) => deleteCard(prev, columnId, cardId));
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCardId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    setColumns((prev) => {
      const source = findColumnByItemId(prev, activeId);
      const target = findColumnByItemId(prev, overId);
      if (!source || !target || source.id === target.id) {
        return prev;
      }
      return moveCard(prev, activeId, overId);
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);

    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    setColumns((prev) => moveCard(prev, activeId, overId));
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-sm font-bold tracking-tight text-white shadow-xs"
              aria-hidden="true"
            >
              M
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-900">
                Meridian
              </h1>
              <p className="text-xs text-slate-500">
                Product Delivery Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
            <span className="tabular-nums">{columns.length} columns</span>
            <span className="text-slate-300" aria-hidden="true">
              /
            </span>
            <span data-testid="total-card-count" className="tabular-nums">
              {totalCards} {totalCards === 1 ? "card" : "cards"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6">
        <section
          aria-label="Board overview"
          className="mb-6 rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">
                Project overview
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                Work in progress
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                See how tasks are spread across your workflow.
              </p>
            </div>
            <p className="text-sm font-medium text-slate-600">
              <span className="text-lg font-semibold tabular-nums text-slate-900">{totalCards}</span>{" "}
              {totalCards === 1 ? "task on this board" : "tasks on this board"}
            </p>
          </div>

          <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-slate-100" aria-label="Task distribution">
            {columns.map((column, index) => (
              <div
                key={column.id}
                className={`h-full transition-[width] duration-300 ${[
                  "bg-slate-400",
                  "bg-sky-500",
                  "bg-indigo-500",
                  "bg-amber-500",
                  "bg-emerald-500",
                ][index % 5]}`}
                style={{ width: `${totalCards ? (column.cards.length / totalCards) * 100 : 0}%` }}
                title={`${column.title}: ${column.cards.length} ${column.cards.length === 1 ? "task" : "tasks"}`}
              />
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-5">
            {columns.map((column, index) => (
              <div key={column.id} className="flex min-w-0 items-center gap-2 text-xs text-slate-600">
                <span className={`h-2 w-2 shrink-0 rounded-full ${[
                  "bg-slate-400",
                  "bg-sky-500",
                  "bg-indigo-500",
                  "bg-amber-500",
                  "bg-emerald-500",
                ][index % 5]}`} aria-hidden="true" />
                <span className="truncate">{column.title}</span>
                <span className="ml-auto font-semibold tabular-nums text-slate-800">{column.cards.length}</span>
              </div>
            ))}
          </div>
        </section>

        <DndContext
          id="meridian-dnd-context"
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveCardId(null)}
        >
          <div className="overflow-x-auto pb-4">
            <div className="grid min-w-[1220px] grid-cols-5 gap-4 xl:min-w-0">
              {columns.map((column, index) => (
                <KanbanColumn
                  key={column.id}
                  column={column}
                  index={index}
                  onRename={handleRenameColumn}
                  onAddCard={handleAddCard}
                  onDeleteCard={handleDeleteCard}
                />
              ))}
            </div>
          </div>

          <DragOverlay>
            {activeCard ? <KanbanCardView card={activeCard} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
}
