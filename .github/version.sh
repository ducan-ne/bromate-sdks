#!/bin/sh
# Prints the version of the SDKs, and fails when they don't all have the same.
set -eu
cd "$(dirname "$0")/.."

versions=$({
  jq --raw-output .version typescript/package.json
  sed -n 's/^version = "\(.*\)"$/\1/p' python/pyproject.toml
  sed -n 's/^version = "\(.*\)"$/\1/p' rust/Cargo.toml
  sed -n 's|.*<Version>\(.*\)</Version>.*|\1|p' dotnet/src/Bromate/Bromate.csproj
} | sort -u)
if [ "$(echo "$versions" | wc -l)" -ne 1 ]; then
  echo "The SDKs have different versions:" $versions >&2
  exit 1
fi
echo "$versions"
