#!/bin/sh
# Stands in for a program a tool declares (decision 105), in the tests of adx: its first argument
# says what it does. It names every other program by its absolute path, since a run has no PATH.
case "$1" in
  # leaves a copy of a file of its folder
  copy) /bin/cp "$2" "$3" ;;
  # writes a text to stdout and one to stderr, each unless it is empty, and ends with an exit code
  say)
    if [ -n "$2" ]; then printf '%s\n' "$2"; fi
    if [ -n "$3" ]; then printf '%s\n' "$3" >&2; fi
    exit "$4"
    ;;
  # leaves its folder and its exported variables in two files
  where)
    pwd >"$2"
    export -p >"$3"
    ;;
  # says where a file of its folder lies, as an error names a path
  blame)
    printf '%s/%s is broken, in %s\n' "$(pwd)" "$2" "$(pwd)" >&2
    exit 1
    ;;
  # leaves the argument it got, so a test reads what adx wrote into it
  echo) printf '%s' "$2" >"$3" ;;
  # starts a child, says both process ids, leaves its folder in a file anywhere, and does not end.
  # The child holds no output of the program open, so a test that finds it alive fails at once
  # and does not wait for it.
  hang)
    /bin/sleep 600 >/dev/null 2>&1 &
    printf '%s %s\n' "$$" "$!"
    if [ -n "$2" ]; then printf '%s %s %s\n' "$(pwd)" "$$" "$!" >"$2"; fi
    wait
    ;;
  # starts a child that holds the output of the program open for some seconds, says its process
  # id, and ends
  leave)
    /bin/sleep "$2" &
    printf '%s' "$!"
    ;;
  # ends itself by a signal
  die) kill -TERM "$$" ;;
  # leaves a link in place of a folder, and a link in place of a file
  links)
    /bin/ln -s /etc out
    /bin/ln -s /etc/hosts linked.txt
    ;;
  # writes more lines than adx keeps
  flood)
    i=0
    while [ "$i" -lt "$2" ]; do
      printf 'line %s of the flood\n' "$i"
      i=$((i + 1))
    done
    printf 'the last line\n'
    exit 1
    ;;
esac
