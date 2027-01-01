#!/usr/bin/env bash
# dev/test-release.sh app.apk
# Tries the release scripts on a test build with a throwaway key, in .github/workflows/check.yml on every push. No real key and no account is needed.
# It also does each thing wrong once, because a check that never stops anything would not be noticed.
here=$(dirname "$0")/../ops/release
source "$here/common.sh"
source "$(dirname "$0")/must-stop.sh"
apk=$1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

export ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_PASSWORD ANDROID_KEY_ALIAS=sadhana ANDROID_KEYSTORE_BASE64 ANDROID_CERT_SHA256
ANDROID_KEYSTORE_PASSWORD=$(openssl rand -hex 16)
ANDROID_KEY_PASSWORD=$ANDROID_KEYSTORE_PASSWORD
keytool -genkeypair -keystore "$work/key" -alias sadhana -keyalg RSA -keysize 4096 -validity 1 -dname CN=Throwaway -storepass:env ANDROID_KEYSTORE_PASSWORD 2> /dev/null
ANDROID_KEYSTORE_BASE64=$(base64 < "$work/key" | tr -d '\n')
ANDROID_CERT_SHA256=$(keytool -list -v -keystore "$work/key" -alias sadhana -storepass:env ANDROID_KEYSTORE_PASSWORD 2> /dev/null | sed -n 's/.*SHA256: *//p')

export GITHUB_REPOSITORY=${GITHUB_REPOSITORY:-dev-arctik/sadhana-tracker}
export EXPO_PUBLIC_SUPABASE_URL=https://example.supabase.co EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_example EXPO_PUBLIC_UPDATE_URL="https://github.com/$GITHUB_REPOSITORY/releases/latest/download/latest.json"
tag=v$(node -p "require('./package.json').version")
env GITHUB_REF_NAME="$tag" "$here/start.sh"
must_stop 'a tag that is not the version' 'but package.json says' env GITHUB_REF_NAME=v99.0.0 "$here/start.sh"
must_stop 'no update address' 'EXPO_PUBLIC_UPDATE_URL is missing' env GITHUB_REF_NAME="$tag" EXPO_PUBLIC_UPDATE_URL= "$here/start.sh"
must_stop 'no fingerprint' 'ANDROID_CERT_SHA256 is missing' env GITHUB_REF_NAME="$tag" ANDROID_CERT_SHA256= "$here/start.sh"
must_stop 'the secret key in place of the public one' 'sb_publishable_' env GITHUB_REF_NAME="$tag" EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_secret_example "$here/start.sh"

# The test build has none of the values, but it has the words of the app.
words='Please update to continue'
env EXPO_PUBLIC_SUPABASE_URL="$words" EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$words" EXPO_PUBLIC_UPDATE_URL="$words" "$here/built.sh" "$apk" > /dev/null
must_stop 'an app that was built without the values' 'is not in the built app' "$here/built.sh" "$apk"

"$here/sign.sh" "$apk" "$work/signed.apk"
must_stop 'another key than the expected one' 'but ANDROID_CERT_SHA256 is' env ANDROID_CERT_SHA256="$(printf '0%.0s' {1..64})" "$here/sign.sh" "$apk" "$work/wrong.apk"
must_stop 'the public testing key' 'which everybody has' env ANDROID_CERT_SHA256="$(signed_with "$apk")" "$here/sign.sh" "$apk" "$work/wrong.apk"
must_stop 'a missing secret' 'ANDROID_KEY_ALIAS is missing' env ANDROID_KEY_ALIAS= "$here/sign.sh" "$apk" "$work/wrong.apk"
[ ! -e "$work/wrong.apk" ] || stop 'An app file was kept although signing had to stop.'

node "$here/write-latest.mjs" "$work/signed.apk" "$GITHUB_REPOSITORY" "$work/latest.json"
echo 'The release scripts work.'
