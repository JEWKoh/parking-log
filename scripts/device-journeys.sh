#!/usr/bin/env bash
# Runs the end-to-end flows of .maestro/functional and .maestro/technical on the emulator started by
# device-check.yml. Every flow starts from an empty app and runs once. A failed flow never stops the next
# one, and any failure fails the job. Each failed step is written as an annotation of the run.
set -uo pipefail

APP="io.github.jewkoh.parkinglog"
APK="parking-log-test.apk"
OUT="screenshots"
DATA="$(mktemp -d)"
LOCAL_BACKUP="com.android.localtransport/.LocalTransport"
passed=0
failed=0
mkdir -p "$OUT"

# Maestro names a folder after the name of the flow, and the names hold a colon. The upload of the artifact refuses
# the characters : " < > | * ? in a path. At the end, whatever the exit code, they become '-'. The exit code is kept.
clean_names() {
  local path dir base
  find "$OUT" -depth -name '*[:"<>|*?]*' | while IFS= read -r path; do
    dir="$(dirname "$path")"
    base="$(basename "$path" | tr ':"<>|*?' '-')"
    mv "$path" "$dir/$base"
  done
}
trap clean_names EXIT

fail() {
  echo "::error title=$1::$2"
  failed=$((failed + 1))
}

adb install -r "$APK" || exit 1
adb shell settings put global hide_error_dialogs 1
# The seeded databases are written as root. The google_apis image of the emulator allows that. A phone does not.
adb root
adb wait-for-device

# The dates of the emulator, as the app writes them.
TODAY_ISO="$(adb shell date +%Y-%m-%d | tr -d '\r')"
TODAY="$(LC_ALL=C date -d "$TODAY_ISO" '+%a %-d %b %Y')"
YESTERDAY="$(LC_ALL=C date -d "$TODAY_ISO -1 day" '+%a %-d %b %Y')"

# Removes the app's data, then waits, because Android can stop a start that comes at once (see device-check.sh).
empty_app() {
  adb shell pm clear "$APP" > /dev/null || fail "$1" "The app's data could not be cleared."
  sleep 5
}

# flow <file>: runs one flow and keeps its report and device log.
flow() {
  local name report reason
  name="$(basename "$1" .yaml)"
  report="$OUT/$name-report.xml"
  adb logcat -c
  if maestro test --format junit --output "$report" --test-output-dir "$OUT/$name" -e TODAY="$TODAY" -e YESTERDAY="$YESTERDAY" "$1"; then
    passed=$((passed + 1))
  else
    reason="$(tr '\n' ' ' < "$report" 2> /dev/null | sed -n 's/.*<failure[^>]*>\([^<]*\)<.*/\1/p' | head -c 600)"
    fail "$name" "${reason:-The flow failed. See $name-logcat.txt in the artifact.}"
  fi
  adb logcat -d > "$OUT/$name-logcat.txt"
}

# all_landscape <folder>: every screenshot in it is wider than high, and there is at least one.
all_landscape() {
  local picture size pictures=0
  while IFS= read -r picture; do
    # A PNG holds its width and height in the bytes 16 to 23.
    size="$(od -An -tu1 -j16 -N8 "$picture" | awk '{ w = $1 * 16777216 + $2 * 65536 + $3 * 256 + $4; h = $5 * 16777216 + $6 * 65536 + $7 * 256 + $8; print (w > h) ? "wide" : "high" }')"
    [ "$size" = "wide" ] || return 1
    pictures=$((pictures + 1))
  done < <(find "$1" -name 'landscape-*.png')
  [ "$pictures" -gt 0 ]
}

# put_database <file>: replaces the app's database. The app is closed and keeps its own user as the owner.
put_database() {
  local home="/data/data/$APP" owner
  owner="$(adb shell stat -c %U "$home" | tr -d '\r')"
  adb shell mkdir -p "$home/files/SQLite" "$home/files/photos"
  adb push "$1" "$home/files/SQLite/parking-log.db" > /dev/null || return 1
  adb shell chown -R "$owner:$owner" "$home/files" && adb shell restorecon -R "$home/files"
}

# --- Functional: what the user does ---
for file in .maestro/functional/*.yaml; do
  empty_app "$(basename "$file" .yaml)"
  flow "$file"
done

# --- Technical: what the app withstands ---
for name in restart camera-refused hostile-text; do
  empty_app "$name"
  flow ".maestro/technical/$name.yaml"
done

# 320 dp wide, the largest text and the three-button bar.
width="$(adb shell wm size | tr -d '\r' | sed -n 's/^Physical size: \([0-9]*\)x.*/\1/p')"
adb shell wm density $((${width:-768} * 160 / 320))
adb shell settings put system font_scale 2.0
adb shell cmd overlay enable com.android.internal.systemui.navbar.threebutton
empty_app small-screen
flow .maestro/technical/small-screen.yaml
adb shell settings put system font_scale 1.0
adb shell wm density reset

adb shell settings put system accelerometer_rotation 0
adb shell settings put system user_rotation 1
# In the first runs the two settings above did not turn the screen, and the flow passed in portrait. These two
# commands lock the window manager itself to landscape. The pictures are the proof, so they are measured.
adb shell wm fixed-to-user-rotation enabled
adb shell wm user-rotation lock 1
empty_app landscape
adb shell dumpsys window displays > "$OUT/landscape-window.txt"
flow .maestro/technical/landscape.yaml
all_landscape "$OUT/landscape" || fail landscape "The screen was not in landscape. See landscape-window.txt."
adb shell wm user-rotation lock 0
adb shell wm fixed-to-user-rotation default
adb shell settings put system user_rotation 0

# Data of the first version, then a large amount of data.
if node scripts/make-device-data.mjs "$DATA" "$TODAY_ISO"; then
  empty_app old-data
  put_database "$DATA/old.db" || fail old-data "The database could not be put on the emulator."
  flow .maestro/technical/old-data.yaml

  empty_app many-records
  put_database "$DATA/many.db" || fail many-records "The database could not be put on the emulator."
  adb push assets/icon.png /data/local/tmp/photo.jpg > /dev/null
  adb push "$DATA/photos.txt" /data/local/tmp/photos.txt > /dev/null
  adb shell "while read -r name; do cp /data/local/tmp/photo.jpg /data/data/$APP/files/photos/\$name; done < /data/local/tmp/photos.txt"
  owner="$(adb shell stat -c %U "/data/data/$APP" | tr -d '\r')"
  adb shell chown -R "$owner:$owner" "/data/data/$APP/files" && adb shell restorecon -R "/data/data/$APP/files"
  start="$(adb shell am start -W -n "$APP/.MainActivity" | tr -d '\r' | sed -n 's/^TotalTime: //p')"
  flow .maestro/technical/many-records.yaml
  echo "::notice title=Start with 600 parkings and 300 photos::${start:-not measured} ms until the first screen was drawn, on the emulator"
else
  fail device-data "scripts/make-device-data.mjs failed."
fi

# Backup and restore with the backup service that is built into Android images for tests. It is told that it
# encrypts, because the app refuses a cloud backup without encryption.
empty_app restored
if maestro test --test-output-dir "$OUT/restored" .maestro/shared/before-backup.yaml; then
  # The steps of https://developer.android.com/identity/data/testingbackup. Android restores on install.
  adb shell input keyevent KEYCODE_HOME
  adb shell bmgr enable true
  adb shell bmgr transport "$LOCAL_BACKUP"
  adb shell settings put secure backup_local_transport_parameters is_encrypted=true
  adb shell bmgr backupnow "$APP" | tee "$OUT/backup.txt"
  grep -q "Package $APP with result: Success" "$OUT/backup.txt" || fail restored "The backup did not report success. See backup.txt."
  adb uninstall "$APP" > /dev/null
  adb install "$APK" || fail restored "The app could not be installed again."
  flow .maestro/technical/restored.yaml
else
  fail restored "The parking for the backup could not be saved."
fi

echo "::notice title=End-to-end flows::$passed passed, $failed problems"
[ "$failed" -eq 0 ]
