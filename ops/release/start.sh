#!/usr/bin/env bash
# ops/release/start.sh
# The first step of a release: the tag has to be the version of the app, and every public value has to be there and right.
# A first version without the update address could never tell anybody about the next one, so a mistake here would stay for ever.
source "$(dirname "$0")/common.sh"

version=$(node -p "require('./package.json').version")
[ "$GITHUB_REF_NAME" = "v$version" ] || stop "The tag is $GITHUB_REF_NAME, but package.json says $version."

for name in EXPO_PUBLIC_SUPABASE_URL EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY EXPO_PUBLIC_UPDATE_URL; do
  [ -n "${!name:-}" ] || stop "The repository variable $name is missing."
done
[[ $EXPO_PUBLIC_SUPABASE_URL == https://* ]] || stop 'EXPO_PUBLIC_SUPABASE_URL has to start with https://.'
# Everybody can read this value in the app. The secret key beside it in the dashboard would open all data.
[[ $EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY == sb_publishable_* ]] || stop 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY has to start with sb_publishable_. If you entered the secret key, make a new one in Supabase now.'
address="https://github.com/$GITHUB_REPOSITORY/releases/latest/download/latest.json"
[ "$EXPO_PUBLIC_UPDATE_URL" = "$address" ] || stop "EXPO_PUBLIC_UPDATE_URL has to be $address"
expected_key > /dev/null

echo "Version $version can be built."
