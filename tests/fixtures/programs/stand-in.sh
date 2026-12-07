#!/bin/sh
# Stands in for a program a tool declares, in the tests of adx: its first argument says what it
# does. It names every other program by its absolute path, since a run has no PATH.
case "$1" in
  # leaves a copy of a file of its directory
  copy) /bin/cp "$2" "$3" ;;
  # writes a text to stdout and one to stderr, each unless it is empty, and ends with an exit code
  say)
    if [ -n "$2" ]; then printf '%s\n' "$2"; fi
    if [ -n "$3" ]; then printf '%s\n' "$3" >&2; fi
    exit "$4"
    ;;
  # leaves its directory and its environment in two files; env prints NAME=value in every shell,
  # where the quotes of export -p differ: bash writes "value", dash 'value'
  where)
    pwd >"$2"
    /usr/bin/env >"$3"
    ;;
  # says where a file of its directory lies, as an error names a path
  blame)
    printf '%s/%s is broken, in %s\n' "$(pwd)" "$2" "$(pwd)" >&2
    exit 1
    ;;
  # leaves the argument it got, so a test reads what adx wrote into it
  echo) printf '%s' "$2" >"$3" ;;
  # starts a child, says both process ids, leaves its directory in a file anywhere, and does not end.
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
  # starts a child in a session of its own, which holds the output of the program open for a
  # minute, leaves the process id of that child in a file anywhere, and ends; with a fourth
  # argument it does not end. Its second argument is the node that starts the child, since a
  # run has no PATH.
  away)
    "$2" -e 'const child = require("node:child_process").spawn("/bin/sleep", ["60"], { detached: true, stdio: "inherit" }); require("node:fs").writeFileSync(process.argv[1], String(child.pid)); child.unref();' "$3"
    if [ -n "$4" ]; then /bin/sleep 60; fi
    ;;
  # leaves a file, and gives a directory of its own a mode, such as one its owner cannot write
  lock)
    printf 'x' >out.txt
    /bin/mkdir -p deep/er
    printf 'y' >deep/er/file.txt
    /bin/chmod "$2" "$3"
    ;;
  # leaves a file, directories their owner cannot write, each with a file, and beside them a branch
  # of directories deeper than the longest path a system takes: forty names of 128 letters
  deep)
    printf 'x' >out.txt
    for name in a0 a1 a2 a3 a4 z0 z1 z2 z3 z4; do
      /bin/mkdir "$name"
      printf 'y' >"$name/file.txt"
      /bin/chmod 500 "$name"
    done
    long=d
    for _ in 1 2 3 4 5 6 7; do long="$long$long"; done
    /bin/mkdir deep
    cd deep || exit 1
    i=0
    while [ "$i" -lt 40 ]; do
      /bin/mkdir "$long" && cd "$long" || exit 1
      i=$((i + 1))
    done
    ;;
  # leaves a file, goes down until its directory lies just short of the longest path the system
  # takes, and there makes directories their owner cannot write, each with a file, between directories
  # whose names reach past that path, so the walk of adx meets both in one directory
  beside)
    printf 'x' >out.txt
    longest=$(/usr/bin/getconf PATH_MAX /)
    step=dddddddddddddddddddddddddddddddddddddddddddddddddd
    here=$(pwd)
    while [ $((${#here} + 71)) -lt "$longest" ]; do
      /bin/mkdir "$step" && cd "$step" || exit 1
      here=$(pwd)
    done
    long=$step$step$step$step
    for i in 0 1 2 3 4; do
      /bin/mkdir "z$i"
      printf 'y' >"z$i/file.txt"
      /bin/chmod 500 "z$i"
      if [ "$i" -lt 4 ]; then /bin/mkdir "l$i$long"; fi
    done
    ;;
  # ends itself by a signal
  die) kill -TERM "$$" ;;
  # leaves a link in place of a directory, and a link in place of a file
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
