#!/usr/bin/env bash
# Run from the workflow workspace: bash qa/android/check.sh
# By default serve the checked-out landing locally, or select a directory
# with QA_SITE_DIR. QA_REMOTE=1 opts into the Vercel preview instead.
# A disposable Google Play AVD and its bundled Chrome. No external APK or accounts.
set -eu -o pipefail
out="$PWD/android-results"
mkdir -p "$out"
exec > >(tee "$out/check.log") 2>&1
tmp="$(mktemp -d "${RUNNER_TEMP:-/tmp}/israbyte-android.XXXXXXXX")"
pid=''
server_pid=''
cleanup() {
  if [[ -n "$server_pid" ]]; then
    timeout 5 adb -s emulator-5584 reverse --remove tcp:4173 >/dev/null 2>&1 || true
    kill "$server_pid" 2>/dev/null || true
  fi
  if [[ -n "$pid" ]]; then
    timeout 8 adb -s emulator-5584 emu kill >/dev/null 2>&1 || true
    kill "$pid" 2>/dev/null || true
  fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
export ANDROID_HOME="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
export ANDROID_AVD_HOME="$tmp/avd"
mkdir -p "$ANDROID_AVD_HOME"
export ANDROID_SERIAL=emulator-5584
if ! command -v sdkmanager >/dev/null; then echo "Android command-line tools missing"; exit 2; fi
image='system-images;android-34;google_apis_playstore;x86_64'
echo "Preparing $image"
# Only use SDK licenses already accepted in the runner image.
timeout 280 sdkmanager --install 'emulator' "$image" </dev/null >"$out/sdk.log" 2>&1 || { tail -c 1000 "$out/sdk.log"; exit 2; }
test -f "$ANDROID_HOME/system-images/android-34/google_apis_playstore/x86_64/system.img" || { echo 'SDK image unavailable'; exit 2; }
emu="$ANDROID_HOME/emulator/emulator"
printf 'no\n' | avdmanager create avd --device pixel_5 --name israbytePhone --package "$image"
adb start-server
launch=()
# Run only the official emulator in the runner's existing KVM group.
# No system rules, group membership or device permissions are changed.
if [[ -c /dev/kvm && "$(stat -c %G /dev/kvm)" == 'kvm' && ! -w /dev/kvm ]]; then
  launch=(sudo -n -u "$(id -un)" -g kvm env "HOME=$HOME" "ANDROID_HOME=$ANDROID_HOME" "ANDROID_AVD_HOME=$ANDROID_AVD_HOME" "PATH=$PATH")
fi
if "${launch[@]}" "$emu" -accel-check >"$out/accel.log" 2>&1 ; then
  accel=on
else
  launch=()
  export ANDROID_I_WANT_MY_TCG=yes
  accel=off
fi
echo "Starting emulator, hardware acceleration $accel"
"${launch[@]}" "$emu" -avd israbytePhone -port 5584 -no-metrics -no-window -no-snapshot -no-boot-anim \
  -no-audio -gpu swiftshader_indirect -accel "$accel" -cores 2 -memory 3072 >"$out/emulator.log" 2>&1 &
pid=$!
deadline=$((SECONDS + 460))
until [[ "$(timeout 6 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)" = 1 ]]; do
  if ! kill -0 "$pid" 2>/dev/null || ((SECONDS >= deadline)); then echo "Emulator unavailable"; tail -35 "$out/emulator.log"; exit 3; fi
  sleep 4
done
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell getprop ro.build.fingerprint
adb shell wm size
adb shell wm density
adb shell dumpsys package com.android.chrome | grep versionName | head -1 > "$out/device.txt" || true
adb shell getprop ro.build.version.release >> "$out/device.txt"
if ! adb shell pm path com.android.chrome | grep -q 'package:'; then echo 'Bundled Chrome missing'; exit 4; fi
adb shell dumpsys package com.android.chrome | grep 'versionName' | head -1 || true
export QA_OUTPUT="$out"
if [[ "${QA_REMOTE:-0}" != 1 ]]; then
  site="${QA_SITE_DIR:-.}"
  if [[ ! -f "$site/index.html" && -f "$site/candidate/index.html" ]]; then site="$site/candidate"; fi
  test -f "$site/index.html" || { echo 'Missing checked-out index.html. Set QA_SITE_DIR'; exit 5; }
  node .github/server.cjs >"$out/site.log" 2>&1 &
  server_pid=$!
  sleep 1
  kill -0 "$server_pid" || { echo 'Local server failed'; exit 5; }
  adb reverse tcp:4173 tcp:4173
  echo "Source: local checkout on Android localhost via adb reverse"
fi
timeout 175 python3 - <<'PY'
from pathlib import Path
import os, re, subprocess, time, xml.etree.ElementTree as ET
out = Path(os.environ['QA_OUTPUT'])
url = 'https://israbyte-landing-git-mobile-layout-israbyte-projects-09633688.vercel.app/'
if os.environ.get('QA_REMOTE') != '1':
    url = 'http://127.0.0.1:4173/'
def adb(*args):
    return subprocess.check_output(['adb',*args],timeout=20)
def shell(*args):
    return adb('shell',*args).decode('utf8','replace')
def screenshot(name):
    png = adb('exec-out','screencap','-p')
    assert png.startswith(b'\x89PNG'), 'invalid screencap'
    (out/(name+'.png')).write_bytes(png)
    print('Captured',name,flush=True)
def tree():
    try:
        shell('uiautomator','dump','/sdcard/qa-ui.xml')
        return ET.fromstring(adb('exec-out','cat','/sdcard/qa-ui.xml'))
    except (ET.ParseError,subprocess.SubprocessError):
        return ET.Element('unavailable')
def named(root,labels):
    for n in root.iter('node'):
        if n.get('package') not in ('com.android.chrome','com.google.android.permissioncontroller','com.android.permissioncontroller'): continue
        if not any(n.get(k,'').strip().casefold() in labels for k in ('text','content-desc')): continue
        nums=re.findall(r'\d+',n.get('bounds',''))
        if len(nums)!=4: continue
        left,top,right,bottom=map(int,nums)
        if right>left and bottom>top: return (str((left+right)//2),str((top+bottom)//2))
def tap(xy):
    shell('input','tap',*xy)
    time.sleep(1)
def launch(destination):
    print(shell('am','start','-W','-a','android.intent.action.VIEW','-d',destination,'-p','com.android.chrome'),flush=True)
    time.sleep(3)
launch(url)
for i in range(10):
    ui=tree()
    if named(ui,{'whatsapp'}): break
    # Only dismiss onboarding without identity, sync or additional permissions.
    skip=named(ui,{'use without an account','continue without an account','use without account','no thanks','not now','skip','don’t allow',"don't allow",'got it','dismiss'})
    if skip: tap(skip)
    elif i in (3,7): launch(url)
    else: time.sleep(2)
screenshot('01-home')
if not named(ui,{'whatsapp'}):
    raise SystemExit('Chrome did not display the landing. Check screenshot for onboarding or preview access.')
services=named(ui,{'services','услуги','שירותים'})
if services:
    print('Tapping home → services',services,flush=True)
    tap(services)
    time.sleep(3)
else:
    print('Missing accessible Services target. Testing direct URL only.',flush=True)
    launch(url+'#services')
    time.sleep(3)
screenshot('02-services')
ui=tree()
hardware=named(ui,{'hardware'})
if not hardware:
    raise SystemExit('Could not confirm service tabs. Inspect screenshots.')
print('Tapping Hardware',hardware,flush=True)
tap(hardware)
time.sleep(3)
screenshot('03-hardware')
b2c=named(tree(),{'b2c'})
if b2c:
    tap(b2c)
    time.sleep(2)
    screenshot('03b-b2c')
    time.sleep(.65)
    screenshot('03c-b2c')
if services:
    shell('input','keyevent','KEYCODE_BACK')
    time.sleep(2)
    screenshot('04-back')
    if not named(tree(),{'whatsapp'}): raise SystemExit('Back not confirmed')
    print('Observed WhatsApp after Android Back.',flush=True)
print('Evidence captured. Inspect screenshots for framing and selected tab.',flush=True)
PY
