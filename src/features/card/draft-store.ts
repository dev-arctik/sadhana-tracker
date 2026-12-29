// src/features/card/draft-store.ts
// Keeps what a person typed but has not saved yet, one draft for each screen, so it is not lost when Android closes the app.
// A draft is separate from the cards: it never counts as filled in and is never sent.
import type { Db } from '@/lib/db/types';

// path is the address of the screen the draft belongs to, which is also how it is opened again.
export type DraftPlace = { path: string; title: string; date: string | null };

export function createDraftStore(db: Db, owner: string) {
  const listeners = new Set<() => void>();
  // The same list is returned until a draft comes or goes, which is how React knows that nothing changed.
  let known: DraftPlace[] | null = null;

  const list = () => (known ??= db.getAllSync<DraftPlace>('SELECT path, title, card_date AS date FROM drafts WHERE owner_id = ? ORDER BY rowid', [owner]));
  const has = (path: string) => list().some((draft) => draft.path === path);

  function changed() {
    known = null;
    listeners.forEach((listener) => listener());
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    list,

    read(path: string): { value: unknown; startedFrom: string | null } | null {
      const row = db.getFirstSync<{ content: string; startedFrom: string | null }>('SELECT content, started_from AS startedFrom FROM drafts WHERE owner_id = ? AND path = ?', [owner, path]);
      return row && { value: JSON.parse(row.content), startedFrom: row.startedFrom };
    },

    // startedFrom is what the card said when the person began (see follow.ts).
    keep({ path, title, date }: DraftPlace, value: unknown, startedFrom: string) {
      const isNew = !has(path);
      db.runSync(
        `INSERT INTO drafts (owner_id, path, title, card_date, content, started_from) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (owner_id, path) DO UPDATE SET content = excluded.content, started_from = excluded.started_from`,
        [owner, path, title, date, JSON.stringify(value), startedFrom],
      );
      if (isNew) changed();
    },

    remove(path: string) {
      if (!has(path)) return;
      db.runSync('DELETE FROM drafts WHERE owner_id = ? AND path = ?', [owner, path]);
      changed();
    },
  };
}

export type DraftStore = ReturnType<typeof createDraftStore>;
