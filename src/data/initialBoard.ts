import type { Column } from "@/types/kanban";

export const INITIAL_COLUMNS: Column[] = [
  {
    id: "col-backlog",
    title: "Backlog",
    cards: [
      {
        id: "card-1",
        title: "Audit customer onboarding drop-off",
        details: "Review week-one funnel telemetry and pinpoint the top two friction steps.",
        assignee: "Maya Lin",
      },
      {
        id: "card-2",
        title: "Draft Q4 API rate-limit policy",
        details: "Define tier thresholds and burst allowances for enterprise workspaces.",
        assignee: "Daniel Park",
      },
    ],
  },
  {
    id: "col-planned",
    title: "Planned",
    cards: [
      {
        id: "card-3",
        title: "Redesign workspace billing summary",
        details: "Clarify seat counts, upcoming renewal dates, and invoice download links.",
        assignee: "Sofia Alvarez",
      },
      {
        id: "card-4",
        title: "Consolidate notification preferences",
        details: "Group email and in-app alerts into a single clean settings matrix.",
        assignee: "Liam O'Connor",
      },
    ],
  },
  {
    id: "col-in-progress",
    title: "In Progress",
    cards: [
      {
        id: "card-5",
        title: "Migrate reporting queries to read replica",
        details: "Shift heavy dashboard aggregations off the primary database cluster.",
        assignee: "Priya Nair",
      },
      {
        id: "card-6",
        title: "Build role-based export permissions",
        details: "Restrict CSV and audit log downloads to workspace administrators.",
        assignee: "Daniel Park",
      },
    ],
  },
  {
    id: "col-in-review",
    title: "In Review",
    cards: [
      {
        id: "card-7",
        title: "Refine keyboard navigation on data tables",
        details: "Verify focus rings and arrow-key row traversal across major browsers.",
        assignee: "Maya Lin",
      },
      {
        id: "card-8",
        title: "Standardize empty-state illustrations",
        details: "Apply unified monochrome line artwork and concise helper copy.",
        assignee: "Sofia Alvarez",
      },
    ],
  },
  {
    id: "col-done",
    title: "Done",
    cards: [
      {
        id: "card-9",
        title: "Publish design system spacing tokens",
        details: "Roll out updated 4px scale and surface elevation variables across apps.",
        assignee: "Liam O'Connor",
      },
    ],
  },
];
