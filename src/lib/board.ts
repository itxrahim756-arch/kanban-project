import { arrayMove } from "@dnd-kit/sortable";
import type { Card, Column, NewCardInput } from "@/types/kanban";

export function renameColumn(
  columns: Column[],
  columnId: string,
  nextTitle: string
): Column[] {
  const trimmed = nextTitle.trim();
  if (!trimmed) {
    return columns;
  }

  return columns.map((column) =>
    column.id === columnId ? { ...column, title: trimmed } : column
  );
}

export function addCard(
  columns: Column[],
  columnId: string,
  input: NewCardInput,
  id: string = crypto.randomUUID()
): Column[] {
  const title = input.title.trim();
  const details = input.details.trim();
  const assignee = input.assignee.trim();

  if (!title || !assignee) {
    return columns;
  }

  const card: Card = {
    id,
    title,
    details,
    assignee,
  };

  return columns.map((column) =>
    column.id === columnId
      ? { ...column, cards: [...column.cards, card] }
      : column
  );
}

export function deleteCard(
  columns: Column[],
  columnId: string,
  cardId: string
): Column[] {
  return columns.map((column) =>
    column.id === columnId
      ? {
          ...column,
          cards: column.cards.filter((card) => card.id !== cardId),
        }
      : column
  );
}

export function findColumnByItemId(
  columns: Column[],
  itemId: string
): Column | undefined {
  return columns.find(
    (column) =>
      column.id === itemId || column.cards.some((card) => card.id === itemId)
  );
}

export function moveCard(
  columns: Column[],
  activeId: string,
  overId: string
): Column[] {
  if (activeId === overId) {
    return columns;
  }

  const sourceColumn = findColumnByItemId(columns, activeId);
  const targetColumn = findColumnByItemId(columns, overId);

  if (!sourceColumn || !targetColumn) {
    return columns;
  }

  const activeIndex = sourceColumn.cards.findIndex(
    (card) => card.id === activeId
  );
  if (activeIndex === -1) {
    return columns;
  }

  if (sourceColumn.id === targetColumn.id) {
    const overIndex = targetColumn.cards.findIndex(
      (card) => card.id === overId
    );
    const nextIndex = overIndex === -1 ? targetColumn.cards.length - 1 : overIndex;
    if (activeIndex === nextIndex) {
      return columns;
    }

    return columns.map((column) =>
      column.id === sourceColumn.id
        ? { ...column, cards: arrayMove(column.cards, activeIndex, nextIndex) }
        : column
    );
  }

  const movingCard = sourceColumn.cards[activeIndex];
  const overCardIndex = targetColumn.cards.findIndex(
    (card) => card.id === overId
  );
  const insertIndex =
    overCardIndex === -1 ? targetColumn.cards.length : overCardIndex;

  return columns.map((column) => {
    if (column.id === sourceColumn.id) {
      return {
        ...column,
        cards: column.cards.filter((card) => card.id !== activeId),
      };
    }

    if (column.id === targetColumn.id) {
      const nextCards = [...column.cards];
      nextCards.splice(insertIndex, 0, movingCard);
      return { ...column, cards: nextCards };
    }

    return column;
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
