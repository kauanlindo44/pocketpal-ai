#!/usr/bin/env bash
set -euo pipefail
adb install -r JARVIS-0.5.6.apk
if [ -f Gemma.gguf ]; then
 adb push Gemma.gguf /sdcard/Download/Gemma.gguf
 adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/Gemma.gguf
fi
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
trap 'adb exec-out screencap -p > Diagnostico.png; adb logcat -d -b crash | tail -65; adb logcat -d -s ReactNativeJS | tail -20' ERR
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
grep -q 'Baixar Tucano 3' site.xml
grep -q 'Gerenciar e importar' site.xml
tap 'Gerenciar e importar'
adb exec-out screencap -p > Gerenciador.png
grep -Eiq 'modelo|model|GGUF|Hugging Face' site.xml

if [ -f Gemma.gguf ]; then
 if grep -q 'Open menu' site.xml; then tap 'Open menu'; else adb shell input tap 604 1514; sleep 2; snapshot; fi
 tap 'Adicionar Modelo Local'
 if ! grep -q 'Gemma.gguf' site.xml; then
  if grep -q 'Show roots' site.xml; then tap 'Show roots'; else adb shell input tap 48 95; sleep 2; snapshot; fi
  tap 'Downloads'
 fi
 tap 'Gemma.gguf'
 for attempt in $(seq 1 25); do
  sleep 2; snapshot || continue
  if grep -q 'Gemma.gguf' site.xml && grep -q 'br.com.jh.jarvis' site.xml; then break; fi
 done
 adb exec-out screencap -p > Importado.png
 sleep 3
fi
# Fresh Android install, no personal data. Network is enabled for the
# explicit model download only. Keep diagnostics for a blocked mirror.
adb shell am force-stop br.com.jh.jarvis
adb shell am start -W -n br.com.jh.jarvis/com.pocketpal.MainActivity
sleep 8
snapshot
tap 'Modelos'
adb shell svc wifi enable
adb shell svc data enable
sleep 6
tap 'Baixar Tucano 3'
for attempt in $(seq 1 55); do
 if grep -Eq 'Ativar Tucano 3|Falha ao baixar|Arquivo incompleto|Download incompleto|Libere pelo menos' site.xml; then break; fi
 sleep 4
 snapshot || continue
done
adb shell svc wifi disable
adb shell svc data disable
adb exec-out screencap -p > Download.png
if ! grep -q 'Ativar Tucano 3' site.xml; then
 echo '::error::Sem modelo no emulador. Verificar Download.png antes de aprovar o download.'
 exit 1
fi
tap 'Ativar Tucano 3 · 0.5B Instruct'
for attempt in $(seq 1 20); do
 if grep -q 'Pronto' site.xml; then break; fi
 sleep 2
 snapshot || continue
done
adb exec-out screencap -p > Ativado.png
grep -q 'Pronto' site.xml
tap 'Mensagem para JARVIS'
adb shell input text 'Diga%sapenas%sOi'
snapshot
tap 'Enviar'
cp site.xml chat-enviado.xml
for attempt in $(seq 1 30); do
 sleep 2
 snapshot || continue
 if grep -q 'TTFT' site.xml; then break; fi
done
adb exec-out screencap -p > Resposta.png
grep -q 'TTFT' site.xml

cp site.xml chat-tucano.xml
if [ -f Gemma.gguf ]; then
 for label in 'Gemma.gguf' 'Tucano 3 · 0.5B Instruct'; do
  tap 'Trocar modelo'
  tap "Ativar $label"
  for attempt in $(seq 1 25); do
   sleep 2; snapshot || continue
   if grep -q 'Pronto' site.xml && grep -q "$label" site.xml && ! grep -q 'Modelo de conversa' site.xml; then break; fi
  done
  grep -q 'Pronto' site.xml
  grep -q "$label" site.xml
  grep -q 'Diga apenas Oi' site.xml
  if grep -q 'Modelo de conversa' site.xml; then exit 1; fi
  adb exec-out screencap -p > "Troca-${label:0:5}.png"
 done
fi
