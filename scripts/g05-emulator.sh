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
  if grep -q 'Estabilidade' g05.xml && grep -q 'PSS atual' g05.xml; then
    adb exec-out screencap -p > G05-M3.png
    if grep -q 'Filtro no chat' g05.xml; then
      xy=$(python3 -c 'import xml.etree.ElementTree as ET,re; el=next(e for e in ET.parse("g05.xml").iter() if "Filtro no chat" in e.get("text","")); x,y,r,b=map(int,re.findall(r"[0-9]+",el.get("bounds")));print((x+r)//2,(y+b)//2)')
      adb shell input tap $xy
      sleep 1
      adb shell uiautomator dump /sdcard/filter.xml
      adb pull /sdcard/filter.xml filter.xml
      grep -qi 'Filtro no chat · ligado' filter.xml
      adb exec-out screencap -p > Filtro.png
    fi
    exit 0
  fi
done
adb exec-out screencap -p > falha.png
adb logcat -d -s ReactNativeJS AndroidRuntime | tail -80
exit 1
