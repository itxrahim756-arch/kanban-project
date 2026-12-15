import type { SupabaseClient } from "@supabase/supabase-js";
import type { Card, Column } from "@/types/kanban";

type ColumnRow = { id: string; title: string; position: number };
type CardRow = {
  id: string;
  column_id: string;
  title: string;
  details: string;
  assignee: string;
  position: number;
};

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export async function loadBoard(client: SupabaseClient): Promise<Column[]> {
  const [{ data: columns, error: columnsError }, { data: cards, error: cardsError }] =
    await Promise.all([
      client.from("board_columns").select("id,title,position").order("position"),
      client
        .from("board_cards")
        .select("id,column_id,title,details,assignee,position")
        .order("position"),
    ]);

  throwIfError(columnsError);
  throwIfError(cardsError);

  return ((columns ?? []) as ColumnRow[]).map((column) => ({
    id: column.id,
    title: column.title,
    cards: ((cards ?? []) as CardRow[])
      .filter((card) => card.column_id === column.id)
      .map(({ id, title, details, assignee }) => ({ id, title, details, assignee })),
  }));
}

export async function logBoardView(client: SupabaseClient, userId: string, email: string) {
  const storageKey = `meridian-board-view:${userId}`;
  let sessionId = window.sessionStorage.getItem(storageKey);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    window.sessionStorage.setItem(storageKey, sessionId);
  }

  const { error } = await client.from("board_views").upsert(
    { user_id: userId, email, session_id: sessionId },
    { onConflict: "user_id,session_id", ignoreDuplicates: true }
  );
  throwIfError(error);
}

export async function saveBoardOrder(client: SupabaseClient, columns: Column[]) {
  for (const column of columns) {
    for (const [position, card] of column.cards.entries()) {
      const { error } = await client
        .from("board_cards")
        .update({ column_id: column.id, position })
        .eq("id", card.id);
      throwIfError(error);
    }
  }
}

export async function saveCard(client: SupabaseClient, columnId: string, card: Card, position: number) {
  const { error } = await client.from("board_cards").insert({
    id: card.id,
    column_id: columnId,
    title: card.title,
    details: card.details,
    assignee: card.assignee,
    position,
  });
  throwIfError(error);
}
