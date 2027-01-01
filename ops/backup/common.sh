# ops/backup/common.sh
# What backup.sh and restore.sh share: stopping with a reason, and a connection that is encrypted and really leads to Supabase, unless the database is on this computer.
set -euo pipefail
umask 077

stop() {
  echo "::error::$1" >&2
  exit 1
}

protect_connection() {
  case "$1" in
    *@127.0.0.1:* | *@localhost:*) ;;
    # Settings in the address would win over the ones below.
    *\?*) stop 'The address of the database must not have a "?" with settings in it. Copy it again from Connect, Session pooler.' ;;
    *)
      # Without the certificate somebody in between could pretend to be Supabase.
      PGSSLROOTCERT=$(cd "$(dirname "$0")" && pwd)/supabase-ca.crt
      [ -s "$PGSSLROOTCERT" ] || stop 'The file supabase-ca.crt is missing beside the scripts. Download it in Supabase under Database, Settings, SSL Configuration.'
      export PGSSLROOTCERT PGSSLMODE=verify-full
      ;;
  esac
}
