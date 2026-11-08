#!/usr/bin/env bash
set -euo pipefail
platform="${1:?Укажите android или ios}"
shift
case "$platform" in
  android)
    export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
    export JAVA_HOME="${JAVA_HOME:-$(/usr/libexec/java_home -v 21)}"
    export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
    ;;
  ios) ;;
  *) echo 'Ожидается android или ios' >&2; exit 1 ;;
esac
project_dir="$(cd "$(dirname "$0")/.." && pwd)"
cd "$project_dir"
if [ "$platform" = ios ]; then
  # CocoaPods/Ruby не обрабатывает кириллицу; исходный репозиторий остаётся на месте.
  build_dir="$HOME/Library/Caches/spbu-maps-native"
  mkdir -p "$build_dir"
  rsync -a --delete --exclude .git --exclude .expo --exclude .local-testing \
    --exclude /android --exclude /ios --exclude /dist --exclude /map-sources \
    "$project_dir/" "$build_dir/"
  cd "$build_dir"
fi
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
# Системный Node не заменяется.
exec npx --yes --package=node@24.22.1 -- node node_modules/expo/bin/cli "run:$platform" "$@"
