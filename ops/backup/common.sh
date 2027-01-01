# ops/backup/common.sh
# What backup.sh and restore.sh share: stopping with a reason, and a connection that is always encrypted unless the database is on this computer.
set -euo pipefail
umask 077

stop() {
  echo "::error::$1" >&2
  exit 1
}

protect_connection() {
  case "$1" in
    *@127.0.0.1:* | *@localhost:*) ;;
    *) export PGSSLMODE=require ;;
  esac
}
