"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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
import { createClient } from "@/lib/supabase/client";
import { loadBoard, logBoardView, saveBoardOrder, saveCard } from "@/lib/supabase/board";
import { EMAIL_SIGN_IN_LIMIT, reserveEmailSignInAttempt } from "@/lib/auth-rate-limit";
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

interface KanbanWorkspaceProps {
  initialColumns?: Column[];
  canEdit?: boolean;
  email?: string;
  onSignOut?: () => void;
  onRename?: (columnId: string, title: string) => Promise<void>;
  onAdd?: (columnId: string, card: Card, position: number) => Promise<void>;
  onDelete?: (cardId: string) => Promise<void>;
  onReorder?: (columns: Column[]) => Promise<void>;
}

export function KanbanWorkspace({
  initialColumns = INITIAL_COLUMNS,
  canEdit = true,
  email,
  onSignOut,
  onRename,
  onAdd,
  onDelete,
  onReorder,
}: KanbanWorkspaceProps) {
  const [theme, setTheme] = useState("default");
  const [columns, setColumns] = useState<Column[]>(initialColumns);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const columnsAtDragStart = useRef(initialColumns);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("meridian-theme");
    if (savedTheme && ["default", "ocean", "forest", "sunset"].includes(savedTheme)) {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("meridian-theme", theme);
  }, [theme]);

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
  const people = new Map<string, { name: string; assignments: { columnTitle: string; cardTitles: string[] }[] }>();
  for (const column of columns) {
    for (const card of column.cards) {
      const key = card.assignee.trim().toLocaleLowerCase();
      const person = people.get(key) ?? { name: card.assignee, assignments: [] };
      const assignment = person.assignments.find((item) => item.columnTitle === column.title);
      if (assignment) {
        assignment.cardTitles.push(card.title);
      } else {
        person.assignments.push({ columnTitle: column.title, cardTitles: [card.title] });
      }
      people.set(key, person);
    }
  }

  const handleRenameColumn = async (columnId: string, title: string) => {
    const nextColumns = renameColumn(columns, columnId, title);
    const nextTitle = nextColumns.find((column) => column.id === columnId)?.title;
    if (!canEdit || !nextTitle) return;
    try {
      await onRename?.(columnId, nextTitle);
      setColumns(nextColumns);
      setActionError("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save the column name.");
    }
  };

  const handleAddCard = async (columnId: string, input: NewCardInput) => {
    if (!canEdit) return;
    const targetColumn = columns.find((column) => column.id === columnId);
    const id = crypto.randomUUID();
    const nextColumns = addCard(columns, columnId, input, id);
    const card = nextColumns.find((column) => column.id === columnId)?.cards.find((item) => item.id === id);
    if (!targetColumn || !card) return;
    try {
      await onAdd?.(columnId, card, targetColumn.cards.length);
      setColumns(nextColumns);
      setActionError("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not add the card.");
    }
  };

  const handleDeleteCard = async (columnId: string, cardId: string) => {
    if (!canEdit) return;
    try {
      await onDelete?.(cardId);
      setColumns((prev) => deleteCard(prev, columnId, cardId));
      setActionError("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete the card.");
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    if (!canEdit) return;
    columnsAtDragStart.current = columns;
    setActiveCardId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    if (!canEdit) return;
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

    if (!canEdit) {
      return;
    }
    if (!over) {
      setColumns(columnsAtDragStart.current);
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    const nextColumns = moveCard(columns, activeId, overId);
    setColumns(nextColumns);
    if (onReorder) {
      void onReorder(nextColumns).then(() => setActionError("")).catch((error: unknown) => {
        setActionError(error instanceof Error ? error.message : "Could not save the card order.");
      });
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header data-theme-surface="header" className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-6 py-4">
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

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span className="hidden sm:inline">Theme</span>
              <select
                aria-label="Choose theme"
                value={theme}
                onChange={(event) => setTheme(event.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="default">Classic</option>
                <option value="ocean">Ocean</option>
                <option value="forest">Forest</option>
                <option value="sunset">Sunset</option>
              </select>
            </label>
            <div className="hidden items-center gap-2 rounded-full border border-slate-200/90 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:flex">
              <span className="tabular-nums">{columns.length} columns</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span data-testid="total-card-count" className="tabular-nums">
                {totalCards} {totalCards === 1 ? "card" : "cards"}
              </span>
            </div>
            {email && <span className="hidden max-w-48 truncate text-xs text-slate-500 sm:inline">{email}</span>}
            {onSignOut && <button type="button" onClick={onSignOut} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50">Sign out</button>}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6">
        {!canEdit && <p className="mb-4 text-sm text-slate-500">You’re viewing this project in read-only mode.</p>}
        {actionError && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{actionError}</p>}
        <section
          aria-label="Board overview"
          data-theme-surface="panel"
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

        <section
          aria-label="People by column"
          data-theme-surface="panel"
          className="mb-6 rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
        >
            <div className="mb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">Team assignments</p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">People by column</h2>
              <p className="mt-1 text-sm text-slate-500">See where each person’s work is in the workflow.</p>
            </div>
            {people.size === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No assigned cards yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[...people.values()].sort((a, b) => a.name.localeCompare(b.name)).map((person) => (
                  <li key={person.name} className="rounded-xl border border-slate-200/80 bg-white/70 p-3.5">
                    <h3 className="text-sm font-semibold text-slate-800">{person.name}</h3>
                    <ul className="mt-2 space-y-2">
                      {person.assignments.map((assignment) => (
                        <li key={assignment.columnTitle} className="border-t border-slate-100 pt-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-slate-600">{assignment.columnTitle}</span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {assignment.cardTitles.length} {assignment.cardTitles.length === 1 ? "task" : "tasks"}
                            </span>
                          </div>
                          <ul className="mt-1 space-y-0.5">
                            {assignment.cardTitles.map((title) => (
                              <li key={title} className="truncate text-xs text-slate-500">{title}</li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
        </section>

        <DndContext
          id="meridian-dnd-context"
          sensors={canEdit ? sensors : []}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => {
            setActiveCardId(null);
            setColumns(columnsAtDragStart.current);
          }}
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
                  canEdit={canEdit}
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

function EmailSignIn({ errorMessage }: { errorMessage?: string }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(errorMessage ?? "");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setError("");
    setMessage("");
    try {
      const attempt = await reserveEmailSignInAttempt(email);
      if (!attempt.allowed) {
        setError(`Email limit exceeded. This browser has used all ${EMAIL_SIGN_IN_LIMIT} sign-in requests for this address in the past hour.`);
        return;
      }

      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (signInError) {
        if (signInError.code === "over_email_send_rate_limit" || signInError.message.toLowerCase().includes("email rate limit")) {
          throw new Error("Email limit exceeded: Supabase’s hourly sending quota has been reached. Please wait before requesting another sign-in link.");
        }
        if (signInError.code === "over_request_rate_limit" || signInError.status === 429) {
          throw new Error("Too many sign-in requests. Please wait a few minutes and try again.");
        }
        throw signInError;
      }
      setMessage(attempt.count === EMAIL_SIGN_IN_LIMIT
        ? `Check your email for the sign-in link. This was your final request for this address this hour.`
        : "Check your email and open the sign-in link to view the project.");
      if (attempt.count === EMAIL_SIGN_IN_LIMIT) {
        setError(`Email limit exceeded. This browser has used all ${EMAIL_SIGN_IN_LIMIT} sign-in requests for this address in the past hour.`);
      }
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Could not send the sign-in link.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-sm font-bold text-white">M</div>
          <div><h1 className="font-semibold text-slate-900">Meridian</h1><p className="text-xs text-slate-500">Product Delivery Workspace</p></div>
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">View the project</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Enter your email and we’ll send you a secure sign-in link. The project opens after you verify your email.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label htmlFor="viewer-email" className="block text-sm font-medium text-slate-700">Email address</label>
          <input id="viewer-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20" placeholder="you@example.com" />
          <button type="submit" disabled={sending} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-wait disabled:bg-indigo-400">{sending ? "Sending link…" : "Continue with email"}</button>
        </form>
        {message && <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <p className="mt-5 text-xs leading-relaxed text-slate-400">Your verified email and project visit time are recorded for the board owner. Visitors have read-only access.</p>
      </section>
    </main>
  );
}

export function KanbanBoard() {
  const supabase = createClient();
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [columns, setColumns] = useState<Column[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(Boolean(session));
      setError("");
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
        const [{ data: owner, error: ownerError }, board] = await Promise.all([
          supabase.rpc("is_board_owner"),
          loadBoard(supabase),
        ]);
        if (ownerError) throw ownerError;
        if (!cancelled) {
          setIsOwner(owner === true);
          setColumns(board);
          setError("");
        }
        await logBoardView(supabase, user.id, user.email ?? "");
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Could not load the shared project.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [supabase, user]);

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading project…</main>;
  }
  if (!user) {
    const params = typeof window === "undefined" ? null : new URLSearchParams(window.location.search);
    const reason = params?.get("reason");
    const verificationMessage = reason === "flow_state_not_found" || reason === "bad_code_verifier"
      ? "This link may have already been used or opened in another browser. Request a fresh link and open it in the same browser."
      : reason === "flow_state_expired" || reason === "otp_expired"
        ? "This sign-in link has expired. Request a new one."
        : `Sign-in verification failed (${reason ?? "unknown"}). Check this code in Supabase Auth logs.`;
    return <EmailSignIn errorMessage={params?.get("auth") === "error" ? verificationMessage : undefined} />;
  }
  if (error) {
    return <main className="flex min-h-screen items-center justify-center px-5"><p role="alert" className="max-w-xl rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">Could not load the shared project: {error}</p></main>;
  }

  return (
    <KanbanWorkspace
      key={user.id}
      initialColumns={columns}
      canEdit={isOwner}
      email={user.email}
      onSignOut={() => { void supabase.auth.signOut(); }}
      onRename={async (columnId, title) => {
        const { error: updateError } = await supabase.from("board_columns").update({ title }).eq("id", columnId);
        if (updateError) throw updateError;
      }}
      onAdd={(columnId, card, position) => saveCard(supabase, columnId, card, position)}
      onDelete={async (cardId) => {
        const { error: deleteError } = await supabase.from("board_cards").delete().eq("id", cardId);
        if (deleteError) throw deleteError;
      }}
      onReorder={(nextColumns) => saveBoardOrder(supabase, nextColumns)}
    />
  );
}
