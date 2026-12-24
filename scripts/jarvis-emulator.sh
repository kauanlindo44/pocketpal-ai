#!/usr/bin/env bash
set -euo pipefail
adb install -r JARVIS-M5.apk
adb shell wm size 720x1600
adb shell wm density 300
adb shell svc wifi disable
adb shell svc data disable
adb shell am start -W -n br.com.jh.jarvis/com.pocketpal.MainActivity
snapshot(){
 adb shell uiautomator dump /sdcard/site.xml >/dev/null && adb pull /sdcard/site.xml site.xml >/dev/null
}
tap(){
 local xy
 xy=$(python3 - "$1" <<'PY'
from xml.etree import ElementTree as E
import re,sys
el=next(e for e in E.parse('site.xml').iter() if sys.argv[1] in [e.get('text'),e.get('content-desc')])
x,y,r,b=map(int,re.findall('[0-9]+',el.get('bounds')))
print((x+r)//2,(y+b)//2)
PY
)
 adb shell input tap $xy
 sleep 2
 snapshot
}
trap 'adb exec-out screencap -p > Diagnostico.png; adb logcat -d -s ReactNativeJS AndroidRuntime | tail -50' ERR
for attempt in $(seq 1 18); do
 sleep 3
 snapshot || continue
 if grep -Eq 'Perguntar ao JARVIS|Mensagem para JARVIS' site.xml; then break; fi
done
grep -Eq 'Perguntar ao JARVIS|Mensagem para JARVIS' site.xml
sleep 2
adb exec-out screencap -p > Inicio.png
tap 'Opções'
adb exec-out screencap -p > Opcoes.png
tap 'Radar · Verificar dados'
adb exec-out screencap -p > Radar.png
tap 'Exemplo'
tap 'Comparar'
grep -q 'Valores divergentes' site.xml
adb exec-out screencap -p > Evidencias.png
tap 'Voltar'
tap 'Personalizar saudação'
adb exec-out screencap -p > Saudacao.png
tap 'Curtas'
tap 'Salvar'
tap 'Personalizar saudação'
grep -q 'Por etapas' site.xml
tap 'Naturais'
tap 'Salvar'
tap 'Nova conversa'
adb exec-out screencap -p > Conversa.png
adb shell am force-stop br.com.jh.jarvis
adb shell am start -W -n br.com.jh.jarvis/com.pocketpal.MainActivity
sleep 8
snapshot
grep -q 'Dominar o mundo' site.xml
tap 'Modelos'
adb exec-out screencap -p > Modelos.png
