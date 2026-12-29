#!/usr/bin/env bash
# Prueba la app en el teléfono simulado que ya está encendido. Deja capturas y registro en salida/.
set -uo pipefail
cd "$(dirname "$0")"; mkdir -p salida; api=$1; mal=0
adb shell settings put global window_animation_scale 0; adb shell settings put global transition_animation_scale 0
adb shell wm size 1080x1920; adb shell wm density 420
adb shell settings put system time_12_24 24
if [ "$api" -ge 36 ]; then
  adb install -r app/build/outputs/apk/debug/app-debug.apk && adb install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk || exit 1
  adb shell am instrument -w cl.tenute.casero.test/androidx.test.runner.AndroidJUnitRunner | tee salida/pruebas.txt
  grep -q '^OK' salida/pruebas.txt || mal=1
  adb pull /sdcard/Android/data/cl.tenute.casero/files/capturas salida/ || mal=1
  adb uninstall cl.tenute.casero
fi
# El .aab de entrega, armado como lo hace Google Play y firmado solo con la llave de prueba.
keytool -genkeypair -keystore p.jks -storepass prueba1 -keypass prueba1 -alias p -keyalg RSA -dname CN=p 2>/dev/null
java -jar bundletool.jar build-apks --connected-device --bundle=app/build/outputs/bundle/release/app-release.aab --output=salida/x.apks --ks=p.jks --ks-pass=pass:prueba1 --ks-key-alias=p && java -jar bundletool.jar install-apks --apks=salida/x.apks || mal=1
rm -f salida/x.apks p.jks
adb logcat -c; adb shell am start -W -n cl.tenute.casero/.Principal; sleep 12
adb exec-out screencap -p > salida/entrega-$api.png
adb shell pidof cl.tenute.casero || mal=1
adb logcat -d | grep -E 'FATAL|AndroidRuntime|chromium' > salida/registro-$api.txt; ! grep -q FATAL salida/registro-$api.txt || mal=1
adb shell dumpsys meminfo cl.tenute.casero | head -40 > salida/memoria-$api.txt
adb shell cmd uimode night yes; sleep 3; adb exec-out screencap -p > salida/oscuro-$api.png
adb shell input keyevent KEYCODE_HOME; sleep 2; adb shell input swipe 540 1500 540 300 200; sleep 4; adb exec-out screencap -p > salida/icono-$api.png
head -20 salida/registro-$api.txt; grep -E "TOTAL PSS|Graphics" salida/memoria-$api.txt; ls -l salida salida/capturas app/build/outputs/bundle/release
exit $mal
