#!/usr/bin/env bash
set -eu
adb install -r PocketPal-G05.apk
adb shell wm size 720x1600
adb shell wm density 300
adb shell monkey -p com.pocketpalai.g05 -c android.intent.category.LAUNCHER 1
for attempt in $(seq 1 24); do
  sleep 3
  adb shell uiautomator dump /sdcard/g05.xml || continue
  adb pull /sdcard/g05.xml g05.xml
  if grep -q 'Comparar contexto' g05.xml && grep -q 'PSS atual' g05.xml; then
    adb exec-out screencap -p > G05-M3.png
    exit 0
  fi
done
adb exec-out screencap -p > falha.png
adb logcat -d -s ReactNativeJS AndroidRuntime | tail -80
exit 1
