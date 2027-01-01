#!/usr/bin/env bash
# ops/release/built.sh app.apk
# Looks into the built app for the three public values. A build without them looks fine, but has no sign-in and never hears of an update.
source "$(dirname "$0")/common.sh"

folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT
unzip -p "$1" assets/index.android.bundle > "$folder/bundle"
for name in EXPO_PUBLIC_SUPABASE_URL EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY EXPO_PUBLIC_UPDATE_URL; do
  LC_ALL=C grep -aqF -- "${!name}" "$folder/bundle" || stop "$name is not in the built app."
done
echo 'The three public values are in the app.'
