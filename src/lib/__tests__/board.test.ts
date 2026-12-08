import { describe, expect, it } from "@jest/globals";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import {
  addCard,
  deleteCard,
  findColumnByItemId,
  getInitials,
  moveCard,
  renameColumn,
} from "@/lib/board";

describe("INITIAL_COLUMNS", () => {
  it("defines exactly five fixed columns with valid cards", () => {
    expect(INITIAL_COLUMNS).toHaveLength(5);

    const cardIds = new Set<string>();
    for (const column of INITIAL_COLUMNS) {
      expect(column.id).toBeTruthy();
      expect(column.title.trim().length).toBeGreaterThan(0);
      for (const card of column.cards) {
        expect(card.title.trim().length).toBeGreaterThan(0);
        expect(card.details.trim().length).toBeGreaterThan(0);
        expect(card.assignee.trim().length).toBeGreaterThan(0);
        expect(cardIds.has(card.id)).toBe(false);
        cardIds.add(card.id);
      }
    }

    expect(cardIds.size).toBeGreaterThanOrEqual(5);
  });
});

describe("renameColumn", () => {
  it("updates the target column title and trims surrounding whitespace", () => {
    const updated = renameColumn(INITIAL_COLUMNS, "col-planned", "  Ready for Dev  ");
    expect(updated[1].title).toBe("Ready for Dev");
    expect(updated[0].title).toBe(INITIAL_COLUMNS[0].title);
  });

  it("ignores blank or whitespace-only titles", () => {
    const updated = renameColumn(INITIAL_COLUMNS, "col-planned", "   ");
    expect(updated).toBe(INITIAL_COLUMNS);
  });
});

describe("addCard", () => {
  it("appends a trimmed card with title, details, and assignee to the target column", () => {
    const updated = addCard(
      INITIAL_COLUMNS,
      "col-backlog",
      {
        title: "  Prepare release notes  ",
        details: "  Summarize v2.1 API updates.  ",
        assignee: "  Priya Nair  ",
      },
      "card-new"
    );

    const backlog = updated[0];
    expect(backlog.cards).toHaveLength(INITIAL_COLUMNS[0].cards.length + 1);
    expect(backlog.cards.at(-1)).toEqual({
      id: "card-new",
      title: "Prepare release notes",
      details: "Summarize v2.1 API updates.",
      assignee: "Priya Nair",
    });
  });

  it("does not add a card when title or assignee is blank", () => {
    expect(
      addCard(INITIAL_COLUMNS, "col-backlog", {
        title: "   ",
        details: "Missing title",
        assignee: "Maya Lin",
      })
    ).toBe(INITIAL_COLUMNS);

    expect(
      addCard(INITIAL_COLUMNS, "col-backlog", {
        title: "Valid title",
        details: "Missing assignee",
        assignee: "   ",
      })
    ).toBe(INITIAL_COLUMNS);
  });
});

describe("deleteCard", () => {
  it("removes only the specified card from its column", () => {
    const updated = deleteCard(INITIAL_COLUMNS, "col-backlog", "card-1");
    expect(updated[0].cards.map((c) => c.id)).toEqual(["card-2"]);
    expect(updated[1].cards).toEqual(INITIAL_COLUMNS[1].cards);
  });
});

describe("moveCard", () => {
  it("reorders cards within the same column", () => {
    const updated = moveCard(INITIAL_COLUMNS, "card-1", "card-2");
    expect(updated[0].cards.map((c) => c.id)).toEqual(["card-2", "card-1"]);
  });

  it("moves a card across columns onto another card", () => {
    const updated = moveCard(INITIAL_COLUMNS, "card-1", "card-4");
    expect(updated[0].cards.map((c) => c.id)).toEqual(["card-2"]);
    expect(updated[1].cards.map((c) => c.id)).toEqual([
      "card-3",
      "card-1",
      "card-4",
    ]);
  });

  it("moves a card into an empty column by column id", () => {
    const emptied = deleteCard(INITIAL_COLUMNS, "col-done", "card-9");
    expect(emptied[4].cards).toHaveLength(0);

    const updated = moveCard(emptied, "card-1", "col-done");
    expect(updated[0].cards.map((c) => c.id)).toEqual(["card-2"]);
    expect(updated[4].cards.map((c) => c.id)).toEqual(["card-1"]);
  });

  it("returns original columns for unknown ids or same-id drops", () => {
    expect(moveCard(INITIAL_COLUMNS, "card-1", "card-1")).toBe(INITIAL_COLUMNS);
    expect(moveCard(INITIAL_COLUMNS, "missing", "card-2")).toBe(INITIAL_COLUMNS);
    expect(moveCard(INITIAL_COLUMNS, "card-1", "missing")).toBe(INITIAL_COLUMNS);
  });
});

describe("findColumnByItemId", () => {
  it("resolves both column ids and card ids", () => {
    expect(findColumnByItemId(INITIAL_COLUMNS, "col-in-review")?.id).toBe(
      "col-in-review"
    );
    expect(findColumnByItemId(INITIAL_COLUMNS, "card-5")?.id).toBe(
      "col-in-progress"
    );
    expect(findColumnByItemId(INITIAL_COLUMNS, "unknown")).toBeUndefined();
  });
});

describe("getInitials", () => {
  it("extracts uppercase initials for single and multi-word names", () => {
    expect(getInitials("Maya Lin")).toBe("ML");
    expect(getInitials("Liam O'Connor")).toBe("LO");
    expect(getInitials("Sofia")).toBe("SO");
    expect(getInitials("   ")).toBe("?");
  });
});
