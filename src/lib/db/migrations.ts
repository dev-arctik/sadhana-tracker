// src/lib/db/migrations.ts
// Every change to the database on the phone, in order. The database remembers how many it has had, so an update runs only the new ones.
// Never edit an entry that has been released: add a new one at the end instead.
// Columns and limits follow the data model in docs/tech-overview.md. Only needs_sync, notice, fetched_until and the tables owners, drafts, start_answers, closed_notices, reminders and updates exist on the phone alone.

import type { Db } from './types';

const TIME = (column: string) => `${column} TEXT CHECK (${column} GLOB '[0-2][0-9]:[0-5][0-9]' AND ${column} < '24:00')`;
const MINUTES = 'CHECK (minutes BETWEEN 0 AND 1440)';
const ENTRY_KEY = `
  owner_id  TEXT NOT NULL,
  card_date TEXT NOT NULL,
  position  INTEGER NOT NULL CHECK (position BETWEEN 1 AND 20),`;
const ENTRY_LINKS = `
  PRIMARY KEY (owner_id, card_date, position),
  FOREIGN KEY (owner_id, card_date) REFERENCES daily_cards (owner_id, card_date) ON DELETE CASCADE`;

export const migrations: string[] = [
  // 1. The offline daily card.
  // Cards belong to a local owner, made before anyone signs in. Sign-in later fills account_id and the cards stay as they are.
  `
  CREATE TABLE owners (
    id         TEXT PRIMARY KEY NOT NULL,
    account_id TEXT UNIQUE
  ) STRICT;

  CREATE TABLE mala_goals (
    owner_id   TEXT NOT NULL REFERENCES owners (id) ON DELETE CASCADE,
    starts_on  TEXT NOT NULL CHECK (starts_on IS date(starts_on)),
    goal       INTEGER NOT NULL CHECK (goal BETWEEN 1 AND 200),
    needs_sync INTEGER NOT NULL DEFAULT 1 CHECK (needs_sync IN (0, 1)),
    PRIMARY KEY (owner_id, starts_on)
  ) STRICT;

  CREATE TABLE daily_cards (
    owner_id            TEXT NOT NULL REFERENCES owners (id) ON DELETE CASCADE,
    card_date           TEXT NOT NULL CHECK (card_date IS date(card_date)),
    mala_goal           INTEGER NOT NULL CHECK (mala_goal BETWEEN 1 AND 200),
    rounds              INTEGER CHECK (rounds BETWEEN 0 AND 500),
    ${TIME('wake_time')},
    ${TIME('sleep_time')},
    phone_waste_minutes INTEGER CHECK (phone_waste_minutes BETWEEN 0 AND 1440),
    edited_at           TEXT NOT NULL,
    updated_at          TEXT, -- Set by the server, so empty until the card has been sent.
    needs_sync          INTEGER NOT NULL DEFAULT 1 CHECK (needs_sync IN (0, 1)),
    PRIMARY KEY (owner_id, card_date)
  ) STRICT;

  CREATE TABLE reading_entries (${ENTRY_KEY}
    minutes INTEGER NOT NULL ${MINUTES},
    book    TEXT CHECK (length(book) <= 200),${ENTRY_LINKS}
  ) STRICT;

  CREATE TABLE hearing_entries (${ENTRY_KEY}
    minutes INTEGER NOT NULL ${MINUTES},
    notes   TEXT CHECK (length(notes) <= 2000),
    link    TEXT CHECK (length(link) <= 500 AND (link LIKE 'http://%' OR link LIKE 'https://%')),${ENTRY_LINKS}
  ) STRICT;

  CREATE TABLE seva_entries (${ENTRY_KEY}
    description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 300),
    minutes     INTEGER ${MINUTES},${ENTRY_LINKS}
  ) STRICT;
  `,

  // 2. Drafts: what a person typed but has not saved yet, in case Android closes the app. They are never part of a card and never sent.
  // content is the screen's own value as JSON. When an update changes the shape of a screen's value, empty this table in a new step.
  `
  CREATE TABLE drafts (
    owner_id  TEXT NOT NULL REFERENCES owners (id) ON DELETE CASCADE,
    path      TEXT NOT NULL,
    title     TEXT NOT NULL,
    card_date TEXT CHECK (card_date IS date(card_date)), -- Empty for a screen that does not belong to one day, such as the goal.
    content   TEXT NOT NULL,
    PRIMARY KEY (owner_id, path)
  ) STRICT;
  `,

  // 3. "No seva today": 1 when the person said so. 0 with no seva entries still means "not filled in".
  // The two triggers refuse a card that has both. A plain CHECK cannot look into another table.
  `
  ALTER TABLE daily_cards ADD COLUMN no_seva INTEGER NOT NULL DEFAULT 0 CHECK (no_seva IN (0, 1));

  CREATE TRIGGER no_seva_with_entries BEFORE UPDATE OF no_seva ON daily_cards
  WHEN NEW.no_seva = 1 AND EXISTS (SELECT 1 FROM seva_entries WHERE owner_id = NEW.owner_id AND card_date = NEW.card_date)
  BEGIN
    SELECT RAISE(ABORT, 'constraint failed: no_seva with seva entries');
  END;

  CREATE TRIGGER seva_entry_with_no_seva BEFORE INSERT ON seva_entries
  WHEN (SELECT no_seva FROM daily_cards WHERE owner_id = NEW.owner_id AND card_date = NEW.card_date) = 1
  BEGIN
    SELECT RAISE(ABORT, 'constraint failed: seva entry with no_seva');
  END;
  `,

  // 4. Accounts. An owner with a profile has finished the start, so the app can open its cards without internet.
  // start_answers keeps what a person filled in at the start until the account is made. It belongs to the account, because there may be no owner yet.
  `
  CREATE TABLE profiles (
    owner_id       TEXT PRIMARY KEY NOT NULL REFERENCES owners (id) ON DELETE CASCADE,
    display_name   TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 2 AND 60),
    temple_or_city TEXT CHECK (length(temple_or_city) BETWEEN 1 AND 60),
    role           TEXT NOT NULL CHECK (role IN ('devotee', 'mentor', 'counsellor'))
  ) STRICT;

  CREATE TABLE start_answers (
    account_id TEXT PRIMARY KEY NOT NULL,
    content    TEXT NOT NULL
  ) STRICT;
  `,

  // 5. Sending and fetching. notice is what the person should know about a day after that (see card-table.ts).
  // fetched_until is the updated_at of the last card that came from the server, exactly as the server wrote it. Empty means that all cards are fetched again.
  // time_zone is the one that the server was told last. started_from is what the card said when a form was opened (see follow.ts), empty for drafts from before.
  `
  ALTER TABLE daily_cards ADD COLUMN notice TEXT CHECK (notice IN ('refused', 'replaced'));
  ALTER TABLE owners ADD COLUMN fetched_until TEXT;
  ALTER TABLE owners ADD COLUMN time_zone TEXT;
  ALTER TABLE drafts ADD COLUMN started_from TEXT;
  `,

  // 6. Quiet lines about other people that an account has removed, by the number of the link, and the offer to find a guide.
  // It belongs to the account and not to an owner, because an owner goes with the sign-out.
  `
  CREATE TABLE closed_notices (
    account_id TEXT NOT NULL,
    notice     TEXT NOT NULL,
    PRIMARY KEY (account_id, notice)
  ) STRICT;
  `,

  // 7. Seva is a list of tasks and has no time any more. What was done stays, only the minutes go.
  // The forms that are not saved yet lose them too, in both columns. Otherwise the app would think that the card was changed on another phone meanwhile.
  `
  ALTER TABLE seva_entries DROP COLUMN minutes;

  UPDATE drafts SET
    content = json_set(content, '$.entries', json((SELECT json_group_array(json_remove(value, '$.minutes')) FROM json_each(content, '$.entries')))),
    started_from = json_set(started_from, '$[1]', json((SELECT json_group_array(json_remove(value, '$.minutes')) FROM json_each(started_from, '$[1]'))))
  WHERE path LIKE '/day/%/seva';
  `,

  // 8. The evening reminder of an account on this phone, and what is known about new versions of the app.
  // since is the day the account was first opened here, because the reminder is offered on the day after it. time is empty while the reminder is off.
  // latest is the content of latest.json as it came last, so a version that is too old knows it without internet too. seen is the version that the window was shown for.
  `
  CREATE TABLE reminders (
    account_id   TEXT PRIMARY KEY NOT NULL,
    since        TEXT NOT NULL CHECK (since IS date(since)),
    ${TIME('time')},
    offer_closed INTEGER NOT NULL DEFAULT 0 CHECK (offer_closed IN (0, 1))
  ) STRICT;

  CREATE TABLE updates (
    id     INTEGER PRIMARY KEY CHECK (id = 1),
    latest TEXT,
    seen   INTEGER NOT NULL DEFAULT 0
  ) STRICT;
  `,
];

// The version number changes in the same transaction as the tables, so a crash halfway leaves the old version intact.
export function migrate(db: Db, steps: string[] = migrations): void {
  const done = db.getFirstSync<{ user_version: number }>('PRAGMA user_version', [])?.user_version ?? 0;
  steps.slice(done).forEach((sql, index) => {
    db.withTransactionSync(() => {
      db.execSync(sql);
      db.execSync(`PRAGMA user_version = ${done + index + 1}`);
    });
  });
}

// Foreign keys are off by default in SQLite and must be switched on each time the database is opened.
export function prepareDatabase(db: Db): void {
  db.execSync('PRAGMA journal_mode = WAL');
  db.execSync('PRAGMA foreign_keys = ON');
  migrate(db);
}
