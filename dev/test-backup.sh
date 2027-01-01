#!/usr/bin/env bash
# dev/test-backup.sh
# Tries ops/backup on GitHub's throwaway Supabase: fills it with test people, backs it up, restores it into a second, empty Supabase and compares the two.
# It needs "supabase db start" and the helpers that "supabase test db" leaves behind. The key pair is made here and thrown away. No real project is ever touched.
backup=$(dirname "$0")/../ops/backup
source "$backup/common.sh"
source "$(dirname "$0")/must-stop.sh"
here=$(dirname "$0")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

FULL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
EMPTY=postgresql://postgres:postgres@127.0.0.1:54422/postgres
run() {
  psql "$1" -XqAt -v ON_ERROR_STOP=1 "${@:2}"
}

mkdir -p "$work/supabase"
echo '{ "project_id": "restored", "db": { "port": 54422, "shadow_port": 54420, "major_version": 17, "seed": { "enabled": false } } }' > "$work/supabase/config.jsonc"
supabase db start --workdir "$work"

age-keygen -o "$work/private-key.txt" 2> /dev/null
age-keygen -o "$work/other-key.txt" 2> /dev/null
BACKUP_ENCRYPTION_KEY=$(age-keygen -y "$work/private-key.txt")
export BACKUP_ENCRYPTION_KEY SUPABASE_DB_URL=$FULL
file=$work/backup.tar.gz.age

must_stop 'no address' 'SUPABASE_DB_URL is missing' env SUPABASE_DB_URL= "$backup/backup.sh" "$file"
must_stop 'the private key in place of the public one' 'has to be the public key' env BACKUP_ENCRYPTION_KEY="$(grep '^AGE-SECRET-KEY' "$work/private-key.txt")" "$backup/backup.sh" "$file"
must_stop 'a database without tables' 'The tables are missing' env SUPABASE_DB_URL="$EMPTY" "$backup/backup.sh" "$file"
must_stop 'a database without people' 'has no people in it' "$backup/backup.sh" "$file"

run "$FULL" -f "$here/backup-people.sql" > /dev/null
# The real project has no test helpers.
run "$FULL" -c 'drop schema tests cascade'
must_stop 'a wrong public key' 'could not be encrypted' env BACKUP_ENCRYPTION_KEY=age1wrong "$backup/backup.sh" "$file"
[ ! -e "$file" ] || stop 'A file was kept although the backup had to stop.'

"$backup/backup.sh" "$file"
must_stop 'another private key' 'no identity matched' env RESTORE_DB_URL="$EMPTY" "$backup/restore.sh" "$file" "$work/other-key.txt"

# A false backup, made by somebody who has only the public key.
mkdir "$work/false"
touch "$work/false"/{roles,schema,history-schema,data}.sql
echo "\\! touch $work/ran" > "$work/false/history-data.sql"
tar -C "$work/false" -czf - roles.sql schema.sql history-schema.sql data.sql history-data.sql | age -r "$BACKUP_ENCRYPTION_KEY" -o "$work/false.age"
must_stop 'a backup with a command for this computer in it' 'backslash commands are restricted' env RESTORE_DB_URL="$EMPTY" "$backup/restore.sh" "$work/false.age" "$work/private-key.txt"
[ ! -e "$work/ran" ] || stop 'The false backup ran a command on this computer.'

RESTORE_DB_URL=$EMPTY "$backup/restore.sh" "$file" "$work/private-key.txt"
must_stop 'a database that is not empty' 'is not empty' env RESTORE_DB_URL="$EMPTY" "$backup/restore.sh" "$file" "$work/private-key.txt"

for side in FULL EMPTY; do
  run "${!side}" -f "$here/picture.sql" > "$work/$side.txt"
  run "${!side}" -c "select 'change ' || version from supabase_migrations.schema_migrations order by version" >> "$work/$side.txt"
done
grep -q '^change ' "$work/FULL.txt" || stop 'The comparison is empty.'
diff "$work/FULL.txt" "$work/EMPTY.txt" || stop 'The restored database is not the same. Lines with < are from the first one, lines with > from the restored one.'
echo "The same in both: $(cut -d' ' -f1 "$work/FULL.txt" | sort | uniq -c | awk '{ printf "%s%s %s", (NR > 1 ? ", " : ""), $1, $2 }')."

# The comparison must see a table that is open to everybody.
run "$EMPTY" -c 'grant select on public.daily_cards to anon'
run "$EMPTY" -f "$here/picture.sql" > "$work/open.txt"
must_stop 'a table that became open to everybody' 'public.daily_cards: anon SELECT' diff "$work/FULL.txt" "$work/open.txt"

supabase stop --no-backup --workdir "$work"
echo 'Backup and restore work.'
