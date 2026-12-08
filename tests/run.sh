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
# 화면 점검(3D와 2D): playwright가 있을 때만
if python3 -c "import playwright,PIL" 2>/dev/null; then
  for m in 3d 2d; do n=$(python3 view.py "" $m 2>&1 | grep -c '!!'); echo "view $m: 실패 $n"; [ "$n" -gt 0 ] && fail=1; done
  n=$(python3 phone.py 2>&1 | grep -c '!!'); echo "phone: 실패 $n"; [ "$n" -gt 0 ] && fail=1
else echo "view: playwright가 없어 건너뜀"; fi
for t in route r2 r3 r4; do node timing.js $t.js 2>&1 >/dev/null | grep SIMTIME; done
exit $fail
