#!/bin/bash
# Usage after the static captures, while the same simulator and HTTP server run:
# bash .github/interactive.sh "$udid" "$out"
set -euo pipefail
udid="${1:?simulator UDID}"
mkdir -p "${2:?output directory}"
out=$(cd "$2" && pwd)
tmp=$(mktemp -d "${RUNNER_TEMP:-/tmp}/iosjourney.XXXXXXXX")
cd "$tmp"
mkdir -p Verify.xcodeproj/xcshareddata/xcschemes
cat > Host.swift <<'SWIFT'
import SwiftUI
@main struct VerifyHost: App {
    var body: some Scene { WindowGroup { Text("Israbyte UI verification") } }
}
SWIFT
cat > Checks.swift <<'SWIFT'
import XCTest

final class SafariChecks: XCTestCase {
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    func snapshot(_ name:String) {
        let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        image.name = name
        image.lifetime = .keepAlways
        add(image)
        print("CAPTURE \(name)")
    }

    func find(_ label:String, exact:Bool = false) -> XCUIElement {
        let web = safari.webViews.firstMatch
        let predicate = NSPredicate(format:exact ? "label ==[c] %@" : "label CONTAINS[c] %@",label)
        let node = web.descendants(matching:.any).matching(predicate).firstMatch
        XCTAssertTrue(node.waitForExistence(timeout:6),"Missing webpage control: \(label)")
        return node
    }

    func press(_ name:String, exact:Bool = false) {
        let target = find(name,exact:exact)
        XCTAssertTrue(target.isHittable,"Covered control: \(name)")
        target.tap()
        Thread.sleep(forTimeInterval:0.5)
    }

    override func tearDown() {
        if testRun?.hasSucceeded == false { snapshot("19-failure") }
        super.tearDown()
    }

    func testMobileSafari() throws {
        continueAfterFailure = false
        safari.activate()
        XCTAssertTrue(safari.webViews.firstMatch.waitForExistence(timeout:10))
        // Fresh CI simulators have the English system language. No system settings changed.
        XCTAssertTrue(find("WhatsApp",exact:true).isHittable)
        snapshot("10-home")
        press("Menu",exact:true)
        XCTAssertTrue(find("RU",exact:true).isHittable)
        snapshot("11-menu")
        let services = safari.webViews.firstMatch.links.matching(NSPredicate(format:"label ==[c] %@", "Services")).allElementsBoundByIndex
        guard let link = services.filter({$0.isHittable}).min(by:{$0.frame.minY<$1.frame.minY}) else {
            XCTFail("No visible Services link in menu"); return
        }
        link.tap()
        Thread.sleep(forTimeInterval:0.55)
        XCTAssertTrue(find("Explore service").isHittable)
        snapshot("12-services")
        press("Hardware",exact:true)
        Thread.sleep(forTimeInterval:3.4)
        XCTAssertTrue(find("PC, Server & Hardware Supply").exists)
        snapshot("13-hardware")
        press("Explore service")
        XCTAssertTrue(find("All services").exists)
        snapshot("14-detail")
        let back = safari.buttons.matching(NSPredicate(format:"label ==[c] %@ OR identifier == %@", "Back","Back")).firstMatch
        if back.waitForExistence(timeout:2) && back.isHittable {
            back.tap()
        } else {
            // Safari's native left-edge Back gesture when the address bar collapses.
            let from = safari.coordinate(withNormalizedOffset:CGVector(dx:0.002,dy:0.52))
            let to = safari.coordinate(withNormalizedOffset:CGVector(dx:0.88,dy:0.52))
            from.press(forDuration:0.1,thenDragTo:to)
        }
        Thread.sleep(forTimeInterval:1.4)
        XCTAssertTrue(find("Explore service").isHittable)
        XCTAssertTrue(find("PC, Server & Hardware Supply").exists)
        snapshot("15-back")
        press("Menu",exact:true)
        press("RU",exact:true)
        XCTAssertTrue(find("Подробнее").isHittable)
        XCTAssertTrue(find("Поставка и сборка ПК").exists)
        snapshot("16-ru-hardware")
        press("B2C",exact:true)
        XCTAssertTrue(find("Помощь частным клиентам").exists)
        Thread.sleep(forTimeInterval:1.8)
        snapshot("17-ru-b2c")
    }
}
SWIFT
# Two local targets with no package or vendor dependencies, using Xcode's XCTest runner.
python3 - <<'PY'
from pathlib import Path
def key(n): return '%024X'%n
objects={}
def entry(n,isa,body):
    objects[n]='{ isa = '+isa+'; '+body+' };'
entry(1,'PBXProject',f'buildConfigurationList = {key(2)}; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; knownRegions = (en, Base); mainGroup = {key(3)}; productRefGroup = {key(4)}; projectDirPath = ""; projectRoot = ""; targets = ({key(10)}, {key(20)}); attributes = {{ TargetAttributes = {{ {key(20)} = {{ TestTargetID = {key(10)}; }}; }}; }};')
entry(2,'XCConfigurationList',f'buildConfigurations = ({key(5)}); defaultConfigurationIsVisible = 0; defaultConfigurationName = Debug;')
entry(3,'PBXGroup',f'children = ({key(14)}, {key(24)}, {key(4)}); sourceTree = "<group>";')
entry(4,'PBXGroup',f'children = ({key(13)}, {key(23)}); name = Products; sourceTree = "<group>";')
entry(5,'XCBuildConfiguration','name = Debug; buildSettings = { SDKROOT = iphoneos; IPHONEOS_DEPLOYMENT_TARGET = 16.0; SWIFT_VERSION = 5.0; TARGETED_DEVICE_FAMILY = 1; CLANG_ENABLE_MODULES = YES; SWIFT_OPTIMIZATION_LEVEL = "-Onone"; };')
entry(6,'PBXContainerItemProxy',f'containerPortal = {key(1)}; proxyType = 1; remoteGlobalIDString = {key(10)}; remoteInfo = Host;')
entry(7,'PBXTargetDependency',f'target = {key(10)}; targetProxy = {key(6)};')
for n,name,ext,kind,prod in [(10,'Host','app','application','application'),(20,'Checks','xctest','cfbundle','bundle.ui-testing')]:
    dep=key(7) if n==20 else ''
    opt='TEST_TARGET_NAME = Host;' if n==20 else 'INFOPLIST_KEY_UILaunchScreen_Generation = YES; INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES;'
    entry(n,'PBXNativeTarget',f'buildConfigurationList = {key(n+1)}; buildPhases = ({key(n+6)}, {key(n+7)}, {key(n+8)}); buildRules = (); dependencies = ({dep}); name = {name}; productName = {name}; productReference = {key(n+3)}; productType = "com.apple.product-type.{prod}";')
    entry(n+1,'XCConfigurationList',f'buildConfigurations = ({key(n+2)}); defaultConfigurationIsVisible = 0; defaultConfigurationName = Debug;')
    entry(n+2,'XCBuildConfiguration',f'name = Debug; buildSettings = {{ GENERATE_INFOPLIST_FILE = YES; PRODUCT_BUNDLE_IDENTIFIER = net.israbyte.localtest.{name}; PRODUCT_NAME = "{name}"; {opt} }};')
    entry(n+3,'PBXFileReference',f'explicitFileType = wrapper.{kind}; includeInIndex = 0; path = {name}.{ext}; sourceTree = BUILT_PRODUCTS_DIR;')
    entry(n+4,'PBXFileReference',f'lastKnownFileType = sourcecode.swift; path = {name}.swift; sourceTree = "<group>";')
    entry(n+5,'PBXBuildFile',f'fileRef = {key(n+4)};')
    for d,k in enumerate(['Sources','Frameworks','Resources']):
        files=key(n+5) if d==0 else ''
        entry(n+6+d,'PBX'+k+'BuildPhase',f'buildActionMask = 2147483647; files = ({files}); runOnlyForDeploymentPostprocessing = 0;')
base=Path('Verify.xcodeproj')
(base/'project.pbxproj').write_text('// !$*UTF8*$!\n{ archiveVersion = 1; classes = {}; objectVersion = 56; objects = {\n'+''.join(f'{key(n)} = {body}\n' for n,body in objects.items())+'}; rootObject = '+key(1)+'; }\n')
def ref(n,a,p):
    return f'<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="{key(n)}" BuildableName="{p}" BlueprintName="{a}" ReferencedContainer="container:Verify.xcodeproj"/>'
host=ref(10,'Host','Host.app')
tests=ref(20,'Checks','Checks.xctest')
(base/'xcshareddata/xcschemes/Verify.xcscheme').write_text(f'''<?xml version="1.0" encoding="UTF-8"?>
<Scheme LastUpgradeVersion="1640" version="1.7">
<BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries>
<BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="NO" buildForArchiving="NO" buildForAnalyzing="NO">{host}</BuildActionEntry>
<BuildActionEntry buildForTesting="YES" buildForRunning="NO" buildForProfiling="NO" buildForArchiving="NO" buildForAnalyzing="NO">{tests}</BuildActionEntry>
</BuildActionEntries></BuildAction>
<TestAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" shouldUseLaunchSchemeArgsEnv="YES"><Testables><TestableReference skipped="NO">{tests}</TestableReference></Testables></TestAction>
<LaunchAction buildConfiguration="Debug"><BuildableProductRunnable runnableDebuggingMode="0">{host}</BuildableProductRunnable></LaunchAction>
</Scheme>''')
PY
xcrun simctl openurl "$udid" 'http://127.0.0.1:4173/'
sleep 3
result=0
xcodebuild -quiet -project Verify.xcodeproj -scheme Verify -destination "platform=iOS Simulator,id=$udid" -derivedDataPath "$tmp/derived" -parallel-testing-enabled NO -resultBundlePath "$tmp/run.xcresult" test > "$tmp/script.log" 2>&1 || result=$?
tail -60 "$tmp/script.log" | tee "$out/interactive.log"
if [[ -d "$tmp/run.xcresult" ]]; then
 xcrun xcresulttool export attachments --path "$tmp/run.xcresult" --output-path "$tmp/frames" || true
 python3 - "$out" <<'PY'
from pathlib import Path
import json,sys,shutil,re
d=Path('frames')
if not (d/'manifest.json').exists():sys.exit(0)
for test in json.loads((d/'manifest.json').read_text()):
    for a in test.get('attachments',[]):
        name=re.match(r'(1[0-9]-[a-z0-9-]+)',a.get('suggestedHumanReadableName',''))
        if not name:continue
        p=d/a['exportedFileName']
        if p.read_bytes()[:4]==b'\x89PNG': shutil.copyfile(p,Path(sys.argv[1])/(name[1]+'.png'))
PY
fi
xcrun simctl io "$udid" screenshot "$out/18-after-test.png" || true
echo "XCUITest result code: $result" | tee -a "$out/interactive.log"
exit "$result"
