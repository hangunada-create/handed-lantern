#!/bin/sh
# 자동 회귀 테스트: 게임 코드를 뽑아 모든 테스트를 돌리고, "!!"(실패) 줄 수를 센다. 0이면 통과.
cd "$(dirname "$0")"
awk '/<script>/{f=1;next} /<\/script>/{f=0} f' ../index.html > game.js
fail=0
for t in route neg fin3 r2 r3 r4 rr rr2 st cue rule fuzz; do
  n=$(node $t.js 2>&1 | grep -c '!!')
  echo "$t: 실패 $n"
  [ "$n" -gt 0 ] && fail=1
done
for t in route r2 r3 r4; do node timing.js $t.js 2>&1 >/dev/null | grep SIMTIME; done
exit $fail
