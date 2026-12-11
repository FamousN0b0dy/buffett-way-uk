# Chapter quiz bank

`quiz.js` sets `window.QUIZ_BANK` (no fetch needed, works from file://). It holds 88 multiple-choice questions, 8 for each of the 11 chapters of Buffett's life. About a quarter apply the lesson to UK investing (ISAs, SIPPs, tax, fees, FSCS). UK figures are for the 2026/27 tax year.

## Format

```js
window.QUIZ_BANK = {
  "version": 1,
  "taxYear": "2026/27",
  "chapters": [
    {
      "id": "ch01-omaha-boyhood",
      "order": 1,
      "title": "Omaha boyhood",
      "years": [1930, 1943],
      "summary": "One-line description of the chapter",
      "questions": [
        {
          "id": "ch01-q01",
          "topic": "compounding",
          "lesson": "the-snowball",
          "difficulty": 1,
          "uk": false,
          "question": "…",
          "choices": ["…", "…", "…", "…"],
          "answer": 2,
          "explanation": "Shown after the player answers."
        }
      ]
    }
  ]
}
```

- The game asks a chapter's questions when the player reaches its `years`.
- `answer` is the 0-based index into `choices`.
- `lesson` is the lesson key from the Lesson index in `docs/lesson-script.md` (or null), so the game can link a question to its story beat.
- `difficulty` is 1 (easy) to 3 (hard).
- `uk: true` marks questions about UK accounts, tax or rules. Review these each April when allowances change.
- Chapter ids match the lesson script (`data/story/chapters.js`).

## UK figures used (2026/27)

ISA £20,000 (cash ISA cap £12,000 for under-65s from April 2027), Lifetime ISA £4,000 with 25% bonus, Junior ISA £9,000, personal allowance £12,570, dividend allowance £500 (10.75% / 35.75% / 39.35%), CGT exempt amount £3,000 (18% / 24%), pension annual allowance £60,000, lump sum allowance £268,275, minimum pension age 57 from April 2028, FSCS £120,000 for deposits and £85,000 for investments, stamp duty 0.5% on UK shares.
