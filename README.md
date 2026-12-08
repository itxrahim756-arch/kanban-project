# Meridian Kanban

A single-board project workspace with five renameable columns, draggable cards, and in-memory state. Cards reset to the sample board when the page reloads.

## Delivery plan

- [x] **Board and UI:** five fixed columns, sample cards with responsible people, polished responsive layout, column renaming, and add/delete card actions. Success: all five columns and nine sample cards render on open.
- [x] **Board behavior:** drag cards between columns and reorder them; keep updates in memory only. Success: counts update and no login or persistence is required.
- [x] **Verification:** unit tests and Playwright flows cover rendering, renaming, adding/deleting, and dragging. Success: all checks pass.
- [x] **Run locally:** start the Next.js development server. Success: open the board at http://localhost:3000.

## Run

```bash
npm install
npm run dev
```

The board is available at http://localhost:3000.
