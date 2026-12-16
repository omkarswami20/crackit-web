// Display-only labels. Which questions exist and what they contain always comes from the API.
export const TYPE_META = {
  coding: { label: 'Coding', icon: '</>', blurb: 'Write the code yourself and run the tests.' },
  concept: { label: 'Concepts', icon: '?', blurb: 'Explain it in your own words, then check the answer.' },
  flashcard: { label: 'Flashcards', icon: 'Aa', blurb: 'Full forms and one-line meanings.' },
  sql: { label: 'SQL', icon: 'DB', blurb: 'Write real queries.' },
};

export const TYPES = ['coding', 'concept', 'flashcard'];
export const DIFFICULTIES = ['easy', 'medium', 'hard'];
