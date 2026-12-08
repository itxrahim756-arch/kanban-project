import { expect, test } from "@playwright/test";

test.describe("Meridian Kanban board", () => {
  test("opens with five columns and seeded cards", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Meridian" })).toBeVisible();
    await expect(page.locator('[data-testid^="column-"]')).toHaveCount(5);
    await expect(page.getByTestId("total-card-count")).toHaveText("9 cards");
    await expect(
      page.getByText("Audit customer onboarding drop-off")
    ).toBeVisible();
  });

  test("renames a column and adds and deletes a card", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Rename column Backlog" }).click();
    const columnName = page.getByLabel("Column name for Backlog");
    await columnName.fill("Intake");
    await columnName.press("Enter");
    await expect(
      page.getByRole("button", { name: "Rename column Intake" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Add card to Intake" }).click();
    await page.getByLabel("Card title").fill("Prepare launch notes");
    await page.getByLabel("Card details").fill("Summarize the release.");
    await page.getByLabel("Responsible person").fill("Nadia Khan");
    const intake = page.getByTestId("column-col-backlog");
    await intake.getByRole("button", { name: "Add card" }).click();
    await expect(intake.getByText("Prepare launch notes")).toBeVisible();
    await expect(intake.getByText("Nadia Khan")).toBeVisible();
    await expect(page.getByTestId("total-card-count")).toHaveText("10 cards");

    await intake
      .getByTestId(/card-/)
      .filter({ hasText: "Prepare launch notes" })
      .getByRole("button", { name: "Delete card Prepare launch notes" })
      .click();
    await expect(intake.getByText("Prepare launch notes")).not.toBeVisible();
    await expect(page.getByTestId("total-card-count")).toHaveText("9 cards");
  });

  test("moves a card between columns with drag and drop", async ({ page }) => {
    await page.goto("/");

    const card = page.getByTestId("card-card-1");
    const targetColumn = page.getByTestId("dropzone-col-done");
    const source = await card.boundingBox();
    const target = await targetColumn.boundingBox();
    if (!source || !target) throw new Error("Could not locate drag targets");

    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + 40, { steps: 12 });
    await page.mouse.up();

    await expect(page.getByTestId("column-col-backlog")).not.toContainText(
      "Audit customer onboarding drop-off"
    );
    await expect(page.getByTestId("column-col-done")).toContainText(
      "Audit customer onboarding drop-off"
    );
    await expect(page.getByTestId("count-col-done")).toHaveText("2");
  });
});
