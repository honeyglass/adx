#!/bin/sh
case "$1" in
  copy) /bin/cp "$2" "$3" ;;
  say)
    if [ -n "$2" ]; then printf '%s\n' "$2"; fi
    if [ -n "$3" ]; then printf '%s\n' "$3" >&2; fi
    exit "$4"
    ;;
  where)
    pwd >"$2"
    /usr/bin/env >"$3"
    ;;
  blame)
    printf '%s/%s is broken, in %s\n' "$(pwd)" "$2" "$(pwd)" >&2
    exit 1
    ;;
  echo) printf '%s' "$2" >"$3" ;;
  hang)
    /bin/sleep 600 >/dev/null 2>&1 &
    printf '%s %s\n' "$$" "$!"
    if [ -n "$2" ]; then printf '%s %s %s\n' "$(pwd)" "$$" "$!" >"$2"; fi
    wait
    ;;
  leave)
    /bin/sleep "$2" &
    printf '%s' "$!"
    ;;
  away)
    "$2" -e 'const child = require("node:child_process").spawn("/bin/sleep", ["60"], { detached: true, stdio: "inherit" }); require("node:fs").writeFileSync(process.argv[1], String(child.pid)); child.unref();' "$3"
    if [ -n "$4" ]; then /bin/sleep 60; fi
    ;;
  lock)
    printf 'x' >out.txt
    /bin/mkdir -p deep/er
    printf 'y' >deep/er/file.txt
    /bin/chmod "$2" "$3"
    ;;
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
  die) kill -TERM "$$" ;;
  links)
    /bin/ln -s /etc out
    /bin/ln -s /etc/hosts linked.txt
    ;;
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
