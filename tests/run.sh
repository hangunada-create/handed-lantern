#!/bin/sh
# 자동 회귀 테스트: 게임 코드를 뽑아 모든 테스트를 돌리고, "!!"(실패) 줄 수를 센다. 0이면 통과.
cd "$(dirname "$0")"
cat ../js/world.js ../js/rooms2.js ../js/core.js ../js/draw2d.js ../js/paint.js ../js/draw3d.js ../js/main.js > game.js
fail=0
for t in route neg fin3 r2 r3 r4 rr rr2 rk arc st cue rule hint fuzz; do
  n=$(node $t.js 2>&1 | grep -c '!!')
  echo "$t: 실패 $n"
  [ "$n" -gt 0 ] && fail=1
done
# 화면 점검(3D와 2D): playwright가 있을 때만
if python3 -c "import playwright,PIL" 2>/dev/null; then
  for m in 3d 2d; do n=$(python3 view.py "" $m 2>&1 | grep -c '!!'); echo "view $m: 실패 $n"; [ "$n" -gt 0 ] && fail=1; done
  n=$(python3 phone.py 2>&1 | grep -c '!!'); echo "phone: 실패 $n"; [ "$n" -gt 0 ] && fail=1
  n=$(python3 save.py 2>&1 | grep -c '!!'); echo "save: 실패 $n"; [ "$n" -gt 0 ] && fail=1
else echo "view: playwright가 없어 건너뜀"; fi
for t in route r2 r3 r4; do node timing.js $t.js 2>&1 >/dev/null | grep SIMTIME; done
exit $fail
