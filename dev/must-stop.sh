# dev/must-stop.sh
# Shared by test-release.sh and test-backup.sh: runs something that is wrong on purpose and passes only when it stops for the right reason.
# Use: must_stop 'what is wrong' 'words of the reason' command... It needs "stop" and the folder "$work" of the script that reads it.
must_stop() {
  local about=$1 reason=$2
  shift 2
  if "$@" > "$work/said" 2>&1; then stop "This had to stop: $about"; fi
  grep -qF -- "$reason" "$work/said" || { cat "$work/said"; stop "This stopped for another reason: $about"; }
  echo "ok     stops: $about"
}
