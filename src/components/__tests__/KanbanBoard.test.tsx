import { describe, expect, it } from "@jest/globals";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import { KanbanWorkspace } from "@/components/KanbanBoard";

describe("KanbanBoard", () => {
  it("renders all five columns and initial dummy cards with responsible people", () => {
    render(<KanbanWorkspace initialColumns={INITIAL_COLUMNS} />);

    for (const column of INITIAL_COLUMNS) {
      const colElement = screen.getByTestId(`column-${column.id}`);
      expect(within(colElement).getByText(column.title)).toBeInTheDocument();

      for (const card of column.cards) {
        expect(within(colElement).getByText(card.title)).toBeInTheDocument();
        expect(within(colElement).getByText(card.details)).toBeInTheDocument();
        expect(within(colElement).getByText(card.assignee)).toBeInTheDocument();
      }
    }
  });

  it("allows renaming a column inline and ignores blank names", async () => {
    const user = userEvent.setup();
    render(<KanbanWorkspace initialColumns={INITIAL_COLUMNS} />);

    await user.click(screen.getByRole("button", { name: "Rename column Backlog" }));
    const input = screen.getByLabelText("Column name for Backlog");
    await user.clear(input);
    await user.type(input, "Intake{enter}");

    expect(
      screen.getByRole("button", { name: "Rename column Intake" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Rename column Intake" }));
    const secondInput = screen.getByLabelText("Column name for Intake");
    await user.clear(secondInput);
    await user.type(secondInput, "   {enter}");

    expect(
      screen.getByRole("button", { name: "Rename column Intake" })
    ).toBeInTheDocument();
  });

  it("adds a new card with title, details, and responsible person", async () => {
    const user = userEvent.setup();
    render(<KanbanWorkspace initialColumns={INITIAL_COLUMNS} />);

    await user.click(
      screen.getByRole("button", { name: "Add card to Backlog" })
    );
    await user.type(screen.getByLabelText("Card title"), "Finalize launch deck");
    await user.type(
      screen.getByLabelText("Card details"),
      "Coordinate slides with engineering and design leads."
    );
    await user.type(
      screen.getByLabelText("Responsible person"),
      "Nadia Khan"
    );
    await user.click(screen.getByRole("button", { name: "Add card" }));

    const backlog = screen.getByTestId("column-col-backlog");
    expect(within(backlog).getByText("Finalize launch deck")).toBeInTheDocument();
    expect(
      within(backlog).getByText(
        "Coordinate slides with engineering and design leads."
      )
    ).toBeInTheDocument();
    expect(within(backlog).getByText("Nadia Khan")).toBeInTheDocument();
    expect(screen.getByTestId("count-col-backlog")).toHaveTextContent("3");
  });

  it("deletes a card from a column and updates counts", async () => {
    const user = userEvent.setup();
    render(<KanbanWorkspace initialColumns={INITIAL_COLUMNS} />);

    const backlog = screen.getByTestId("column-col-backlog");
    expect(
      within(backlog).getByText("Audit customer onboarding drop-off")
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Delete card Audit customer onboarding drop-off",
      })
    );

    expect(
      within(backlog).queryByText("Audit customer onboarding drop-off")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("count-col-backlog")).toHaveTextContent("1");
  });

  it("shows a shared board without edit controls in read-only mode", () => {
    render(<KanbanWorkspace initialColumns={INITIAL_COLUMNS} canEdit={false} />);

    expect(screen.getByText("You’re viewing this project in read-only mode.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rename column Backlog" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add card to Backlog" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Delete card/ })).not.toBeInTheDocument();
  });
});
