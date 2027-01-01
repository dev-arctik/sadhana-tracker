#!/usr/bin/env bash
# ops/backup/backup.sh out.tar.gz.age
# Copies the whole database into one encrypted file: roles, tables with their rules, all data with the accounts of the sign-in, and the list of database changes that were applied.
# BACKUP_ENCRYPTION_KEY is only the public half of a key pair. It can lock a backup but not open one, so whoever gets into GitHub still cannot read it.
source "$(dirname "$0")/common.sh"

out=$1
[ -n "${SUPABASE_DB_URL:-}" ] || stop 'The secret SUPABASE_DB_URL is missing.'
[ -n "${BACKUP_ENCRYPTION_KEY:-}" ] || stop 'The secret BACKUP_ENCRYPTION_KEY is missing.'
# The private half begins with AGE-SECRET-KEY.
[[ $BACKUP_ENCRYPTION_KEY =~ ^age1[0-9a-z]+$ ]] || stop 'BACKUP_ENCRYPTION_KEY has to be the public key, which begins with age1. If you entered the private key, make a new pair.'
protect_connection "$SUPABASE_DB_URL"
if [ -n "${GITHUB_ACTIONS:-}" ]; then
  # GitHub hides the whole address in the log by itself, but not the password alone.
  password=${SUPABASE_DB_URL#*://*:}
  echo "::add-mask::${password%@*}"
fi

folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT

supabase db dump --remote="$SUPABASE_DB_URL" --role-only -f "$folder/roles.sql"
supabase db dump --remote="$SUPABASE_DB_URL" -f "$folder/schema.sql"
supabase db dump --remote="$SUPABASE_DB_URL" --data-only --use-copy -f "$folder/data.sql"

# How many rows of a table are in the dump. Nothing when the table is not there or breaks off in the middle.
rows() {
  awk -v start="COPY \"$1\".\"$2\" " 'index($0, start) == 1 { inside = 1; next } inside && $0 == "\\." { print count + 0; exit } inside { count++ }' "$folder/data.sql"
}
accounts=$(rows auth users)
identities=$(rows auth identities)
profiles=$(rows public profiles)
cards=$(rows public daily_cards)
[ -s "$folder/roles.sql" ] || stop 'The roles are missing in the dump.'
grep -q '^CREATE TABLE IF NOT EXISTS "public"."profiles"' "$folder/schema.sql" || stop 'The tables are missing in the dump.'
[ "${accounts:-0}" -gt 0 ] && [ "${identities:-0}" -gt 0 ] && [ "${profiles:-0}" -gt 0 ] && [ -n "$cards" ] || stop 'The dump has no people in it. Nothing was kept.'

# The normal dump leaves this list out. Without it the next database change would try to make every table again.
supabase db dump --remote="$SUPABASE_DB_URL" --schema supabase_migrations -f "$folder/history-schema.sql"
supabase db dump --remote="$SUPABASE_DB_URL" --schema supabase_migrations --data-only --use-copy -f "$folder/history-data.sql"
grep -q '^COPY "supabase_migrations"."schema_migrations"' "$folder/history-data.sql" || stop 'The list of database changes is missing in the dump.'

if ! tar -C "$folder" -czf - roles.sql schema.sql data.sql history-schema.sql history-data.sql | age -r "$BACKUP_ENCRYPTION_KEY" -o "$out" || [ "$(head -c 21 "$out")" != 'age-encryption.org/v1' ]; then
  rm -f "$out"
  stop 'The backup could not be encrypted. Nothing was kept.'
fi
echo "Encrypted backup of $accounts accounts, $profiles profiles and $cards cards."
