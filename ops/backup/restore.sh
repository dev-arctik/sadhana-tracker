#!/usr/bin/env bash
# ops/backup/restore.sh backup.tar.gz.age private-key.txt
# Brings a backup into a new, empty Supabase project. It refuses a database that has anything in it. README.md says what to do before and after.
source "$(dirname "$0")/common.sh"

[ $# -eq 2 ] || stop 'Use it like this: ./restore.sh backup.tar.gz.age private-key.txt'
if [ -z "${RESTORE_DB_URL:-}" ]; then
  read -rsp 'Paste the connection string of the new, empty project (it stays invisible) and press Enter: ' RESTORE_DB_URL
  echo
fi
protect_connection "$RESTORE_DB_URL"

sql() {
  psql "$RESTORE_DB_URL" -XqAt -v ON_ERROR_STOP=1 "$@"
}

found=$(sql -c "select (select count(*) from auth.users) + (select count(*) from pg_tables where schemaname in ('public', 'private'))")
[ "$found" = 0 ] || stop 'This database is not empty. Nothing was changed.'

folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT
files=(roles.sql schema.sql history-schema.sql data.sql history-data.sql)
age --decrypt -i "$2" "$1" | tar -C "$folder" -xzf - "${files[@]}"
for name in "${files[@]}"; do
  [ -f "$folder/$name" ] && [ ! -L "$folder/$name" ] || stop "The backup has no proper file $name."
done

# A new project gives everybody rights to every new table and function. Without the three "alter" commands the restored tables would be more open than they were.
# All in one transaction: after a mistake the database is as empty as before.
# Everybody who has the public key can make a file that looks like a backup. \restrict lets the files talk to the database only, and never run a command on this computer.
sql --single-transaction \
  -c "\\restrict $(openssl rand -hex 16)" \
  -c 'alter default privileges in schema public revoke all on tables from anon, authenticated' \
  -c 'alter default privileges in schema public revoke all on functions from anon, authenticated' \
  -c 'alter default privileges in schema public revoke all on sequences from anon, authenticated' \
  -f "$folder/roles.sql" \
  -f "$folder/schema.sql" \
  -f "$folder/history-schema.sql" \
  -c 'set session_replication_role = replica' \
  -f "$folder/data.sql" \
  -f "$folder/history-data.sql" > /dev/null

sql -c "select 'Restored: ' || (select count(*) from auth.users) || ' accounts, ' || (select count(*) from public.profiles) || ' profiles and ' || (select count(*) from public.daily_cards) || ' cards.'"
