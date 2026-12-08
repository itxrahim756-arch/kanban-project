export interface Card {
  id: string;
  title: string;
  details: string;
  assignee: string;
}

export interface Column {
  id: string;
  title: string;
  cards: Card[];
}

export interface NewCardInput {
  title: string;
  details: string;
  assignee: string;
}
