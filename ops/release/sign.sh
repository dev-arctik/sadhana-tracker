#!/usr/bin/env bash
# ops/release/sign.sh in.apk out.apk
# Signs the app with the real key and keeps the result only when the key is the expected one. Phones refuse an update that was signed with another key.
# The key and its passwords come as environment variables and are never part of a command, because commands can be seen in logs.
source "$(dirname "$0")/common.sh"

for name in ANDROID_KEYSTORE_BASE64 ANDROID_KEYSTORE_PASSWORD ANDROID_KEY_ALIAS ANDROID_KEY_PASSWORD; do
  [ -n "${!name:-}" ] || stop "The secret $name is missing in the environment \"release\"."
done
expected=$(expected_key)

folder=$(mktemp -d)
trap 'rm -rf "$folder"' EXIT
(umask 077 && printf %s "$ANDROID_KEYSTORE_BASE64" | base64 --decode > "$folder/key")
# Takes the signature of the build away first. The extra file of --v4-signing is only for installing with a cable.
"$(android_tool apksigner)" sign --ks "$folder/key" --ks-key-alias "$ANDROID_KEY_ALIAS" --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD \
  --v4-signing-enabled false --out "$folder/signed.apk" "$1"

found=$(signed_with "$folder/signed.apk")
[ "$found" = "$expected" ] || stop "The app was signed with the key $found, but ANDROID_CERT_SHA256 is $expected."
mv "$folder/signed.apk" "$2"
echo "Signed with the expected key $found."
