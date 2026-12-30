#!/bin/sh
# Runs all tests, or only those whose name matches a regular expression: test.sh -g "alias"
set -eu

cd "$(dirname "$0")/.."

pattern=''
while getopts g: option; do
  case $option in
    g) pattern=$OPTARG ;;
    *) exit 1 ;;
  esac
done

# Node ignores options placed after the file glob, so the pattern has to come before it.
exec node --test --test-concurrency=1 --test-global-setup=test/global-setup.ts \
  ${pattern:+--test-name-pattern="$pattern"} 'test/**/*.test.ts'
