#!/usr/bin/env bash
# Runs the Maestro flow on the emulator started by device-check.yml, once in light and once in
# dark mode. Both modes always run, and any failure fails the job. The device log of this empty
# test emulator is saved next to the screenshots, so a failure can be explained.
set -uo pipefail

APP="io.github.jewkoh.parkinglog"
OUT="screenshots"
mkdir -p "$OUT"
failed=0

adb install parking-log-test.apk || exit 1
# Hides "isn't responding" dialogs of Android's own apps on a slow runner. A crash or a hang of
# this app still fails the flow, because the expected text does not appear.
adb shell settings put global hide_error_dialogs 1

# First start. It prints how long the start takes and shows a crash before the flow runs.
adb logcat -c
adb shell am start -W -n "$APP/.MainActivity"
sleep 5
if [ -z "$(adb shell pidof "$APP" | tr -d '\r')" ]; then
  echo "::error::The app is not running after its first start. See $OUT/first-start-logcat.txt."
  failed=1
fi
adb logcat -d > "$OUT/first-start-logcat.txt"

for mode in light dark; do
  if [ "$mode" = dark ]; then adb shell cmd uimode night yes; else adb shell cmd uimode night no; fi
  adb logcat -c
  # Removes the app that is still open from the step before, then waits. Android finishes removing
  # a cleared app about 1 s later. If the flow clears and starts it at once, Android can kill the new
  # start and leave the splash screen up (run 52949633952).
  adb shell pm clear "$APP" || failed=1
  sleep 5
  maestro test --format junit --output "$OUT/$mode-report.xml" --test-output-dir "$OUT/$mode" -e MODE="$mode" .maestro/main-flow.yaml || {
    echo "::error::The flow failed in $mode mode."
    failed=1
  }
  adb logcat -d > "$OUT/$mode-logcat.txt"
done

exit "$failed"
