# ops/release/common.sh
# What the release scripts share: stopping with a reason, finding Android's tools, and reading which key an app file was signed with.
set -euo pipefail

# Everybody has this key, because it lies in every new React Native project. An app signed with it could be replaced by anybody.
TESTING_KEY=fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c

# To the error output, because some callers keep the normal output as an answer.
stop() {
  echo "::error::$1" >&2
  exit 1
}

android_tool() {
  ls "$ANDROID_HOME"/build-tools/*/"$1" | sort -V | tail -1
}

# keytool writes a fingerprint as AB:CD and apksigner as abcd.
tidy_fingerprint() {
  printf %s "$1" | tr -d ': \n' | tr '[:upper:]' '[:lower:]'
}

# Fails by itself when the signature is not valid.
signed_with() {
  "$(android_tool apksigner)" verify --print-certs "$1" | sed -n 's/.*certificate SHA-256 digest: *//p' | sort -u
}

expected_key() {
  local expected
  expected=$(tidy_fingerprint "${ANDROID_CERT_SHA256:-}")
  [[ $expected =~ ^[0-9a-f]{64}$ ]] || stop 'The variable ANDROID_CERT_SHA256 is missing or is not a SHA-256 fingerprint.'
  [ "$expected" != "$TESTING_KEY" ] || stop 'ANDROID_CERT_SHA256 is the public testing key, which everybody has.'
  printf %s "$expected"
}
