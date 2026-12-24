import AppKit
import ApplicationServices

func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

func value(_ element: AXUIElement, _ name: String) -> CFTypeRef? {
    var result: CFTypeRef?
    return AXUIElementCopyAttributeValue(element, name as CFString, &result) == .success ? result : nil
}

func text(_ element: AXUIElement, _ attribute: String) -> String {
    value(element, attribute) as? String ?? ""
}

func children(_ element: AXUIElement) -> [AXUIElement] {
    value(element, "AXChildren") as? [AXUIElement] ?? []
}

func descendants(_ root: AXUIElement, depth: Int = 0) -> [AXUIElement] {
    guard depth < 48 else { return [] }
    return [root] + children(root).flatMap { descendants($0, depth: depth + 1) }
}

func flat(_ raw: String) -> String {
    raw.replacingOccurrences(of: "\n", with: " ").replacingOccurrences(of: "\t", with: " ")
}

func named(_ element: AXUIElement, _ name: String) -> Bool {
    ["AXTitle", "AXDescription"].contains { attribute in
        let label = flat(text(element, attribute))
        let core = name.trimmingCharacters(in: ["*"])
        switch (name.hasPrefix("*"), name.hasSuffix("*")) {
        case (true, true): return label.contains(core)
        case (false, true): return label.hasPrefix(core)
        case (true, false): return label.hasSuffix(core)
        case (false, false): return label == name
        }
    }
}

func outermost(_ root: AXUIElement, named name: String, depth: Int = 0) -> [AXUIElement] {
    guard depth < 48 else { return [] }
    if ["AXWindow", "AXSheet", "AXGroup", "AXTabGroup"].contains(text(root, "AXRole")) && named(root, name) { return [root] }
    return children(root).flatMap { outermost($0, named: name, depth: depth + 1) }
}

func state(_ element: AXUIElement) -> String {
    var flags: [String] = []
    if ["AXCheckBox", "AXRadioButton"].contains(text(element, "AXRole")), let number = value(element, "AXValue") as? Int {
        flags.append(number == 0 ? "off" : number == 1 ? "on" : "mixed")
    }
    if text(element, "AXRole") == "AXIncrementor", let number = value(element, "AXValue") as? Int { flags.append(String(number)) }
    if value(element, "AXEnabled") as? Bool == false, text(element, "AXRole") != "AXWindow" { flags.append("disabled") }
    return flags.joined(separator: ",")
}

struct Options {
    var positional: [String] = []
    var scope: String?
    var nth: Int?
    var gone = false
    var timeout = 8.0

    init(_ arguments: [String]) {
        var rest = arguments[...]
        while let argument = rest.popFirst() {
            switch argument {
            case "--in":
                guard let name = rest.popFirst() else { fail("--in needs a window, dialog or group name.") }
                scope = name
            case "--nth":
                guard let raw = rest.popFirst(), let number = Int(raw), number > 0 else { fail("--nth needs a positive number.") }
                nth = number
            case "--timeout":
                guard let raw = rest.popFirst(), let seconds = Double(raw), seconds > 0 else { fail("--timeout needs a positive number of seconds.") }
                timeout = seconds
            case "--gone":
                gone = true
            default:
                positional.append(argument)
            }
        }
    }
}

let args = CommandLine.arguments
guard args.count >= 3, let pid = Int32(args[1]), pid > 0 else { fail("Expected a positive Bako process ID and an action.") }
let app = AXUIElementCreateApplication(pid)
let options = Options(Array(args.dropFirst(3)))

if args[2] == "window-id" {
    let rows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    let windows = rows.filter { row in
        row[kCGWindowOwnerPID as String] as? Int32 == pid
            && row[kCGWindowLayer as String] as? Int == 0
            && (options.scope == nil || row[kCGWindowName as String] as? String == options.scope)
    }
    guard windows.count == 1, let id = windows.first?[kCGWindowNumber as String] as? UInt32 else {
        fail("Expected exactly one visible Bako window for a screenshot, found \(windows.count). Pass --in WINDOW.")
    }
    print(id)
    exit(0)
}

guard AXIsProcessTrusted() else { fail("Grant Accessibility to the terminal running this skill in macOS System Settings.") }

func openWindows() -> [AXUIElement] {
    let candidates = value(app, "AXWindows") as? [AXUIElement] ?? []
    return candidates.filter { text($0, "AXRole") == "AXWindow" }
}

func requireWindows() {
    guard poll({ openWindows().isEmpty ? nil : true }) == true else {
        fail("Bako exposes no windows to Accessibility. Unlock the desktop session, then retry.")
    }
}

func roots() -> [AXUIElement] {
    let windows = openWindows()
    guard let scope = options.scope else { return windows }
    let matches = windows.flatMap { outermost($0, named: scope) }
    return matches.count == 1 ? matches : []
}

func elements() -> [AXUIElement] {
    roots().flatMap { descendants($0) }
}

func poll<Result>(_ probe: () -> Result?) -> Result? {
    let deadline = Date().addingTimeInterval(options.timeout)
    while true {
        if let result = probe() { return result }
        guard Date() < deadline else { return nil }
        usleep(150_000)
    }
}

func target(_ label: String, where matches: (AXUIElement) -> Bool) -> AXUIElement {
    var found = 0
    let element = poll { () -> AXUIElement? in
        let candidates = elements().filter(matches)
        found = candidates.count
        let index = (options.nth ?? 1) - 1
        guard options.nth == nil ? candidates.count == 1 : candidates.indices.contains(index) else { return nil }
        return value(candidates[index], "AXEnabled") as? Bool == false ? nil : candidates[index]
    }
    guard let element else {
        let place = options.scope.map { " in \($0)" } ?? ""
        fail("Expected one enabled \(label)\(place), found \(found). Use --in or --nth when a name repeats.")
    }
    return element
}

func press(_ element: AXUIElement, _ name: String) {
    let result = AXUIElementPerformAction(element, kAXPressAction as CFString)
    guard result == .success else { fail("AXPress failed on \(name): \(result.rawValue).") }
}

func openOptions() -> [AXUIElement] {
    let windows = openWindows()
    let lists = windows.flatMap { descendants($0) }.filter { text($0, "AXRole") == "AXList" }
    return lists.flatMap { descendants($0) }.filter { text($0, "AXRole") == "AXStaticText" && !text($0, "AXTitle").isEmpty }
}

func responsible(for process: pid_t) -> pid_t {
    typealias Lookup = @convention(c) (pid_t) -> pid_t
    guard let symbol = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "responsibility_get_pid_responsible_for_pid") else { fail("macOS did not expose the panel owner.") }
    return unsafeBitCast(symbol, to: Lookup.self)(process)
}

func panelService() -> pid_t {
    var processes = [pid_t](repeating: 0, count: 8192)
    let count = Int(proc_listallpids(&processes, Int32(processes.count * MemoryLayout<pid_t>.size)))
    let owned = processes.prefix(count).filter { process in
        var path = [CChar](repeating: 0, count: 4096)
        guard proc_pidpath(process, &path, UInt32(path.count)) > 0 else { return false }
        return String(cString: path).hasSuffix("openAndSavePanelService") && responsible(for: process) == responsible(for: pid)
    }
    guard owned.count == 1 else { fail("Expected one file panel service for this run, found \(owned.count).") }
    return owned[0]
}

func panelElement(_ identifier: String) -> AXUIElement? {
    let windows = openWindows()
    return windows.flatMap { descendants($0) }.first { text($0, "AXIdentifier") == identifier }
}

func bringToFront() {
    let isFrontmost = { NSWorkspace.shared.frontmostApplication?.processIdentifier == pid }
    let settled = poll { () -> Bool? in
        if isFrontmost() { return true }
        AXUIElementSetAttributeValue(app, kAXFrontmostAttribute as CFString, kCFBooleanTrue)
        RunLoop.current.run(until: Date().addingTimeInterval(0.1))
        return isFrontmost() ? true : nil
    }
    guard settled == true else {
        fail("Could not bring Bako to the front; \(NSWorkspace.shared.frontmostApplication?.localizedName ?? "another app") stayed there.")
    }
}

func pick(_ path: String) {
    let destination = URL(fileURLWithPath: path)
    guard poll({ panelElement("OKButton") }) != nil else { fail("No native file panel is open.") }
    bringToFront()
    let isSaving = panelElement("saveAsNameTextField") != nil
    let service = panelService()
    strike(5, flags: [.maskCommand, .maskShift], to: service)
    guard poll({ panelElement("PathTextField") }) != nil else { fail("The file panel did not open its path field.") }
    let location = isSaving ? destination.deletingLastPathComponent().path : destination.path
    for character in location { strike(0, String(character), to: service) }
    strike(36, "\r", to: service)
    guard poll({ panelElement("PathTextField") == nil ? true : nil }) == true else { fail("The file panel did not accept \(location).") }
    if isSaving {
        guard let field = panelElement("saveAsNameTextField"),
              AXUIElementSetAttributeValue(field, kAXValueAttribute as CFString, destination.lastPathComponent as CFString) == .success else { fail("Could not name the file.") }
        usleep(300_000)
    }
    guard let confirm = poll({ panelElement("OKButton").flatMap { value($0, "AXEnabled") as? Bool == true ? $0 : nil } }) else { fail("The file panel cannot confirm \(path).") }
    press(confirm, "confirm button")
    guard poll({ panelElement("OKButton") == nil ? true : nil }) == true else { fail("The file panel stayed open after picking \(path).") }
}

func strike(_ key: CGKeyCode, _ characters: String? = nil, flags: CGEventFlags = [], to process: pid_t = pid) {
    for isDown in [true, false] {
        guard let event = CGEvent(keyboardEventSource: nil, virtualKey: key, keyDown: isDown) else { fail("Could not create a keyboard event.") }
        if let characters {
            let units = Array(characters.utf16)
            event.keyboardSetUnicodeString(stringLength: units.count, unicodeString: units)
        }
        event.flags = flags
        event.postToPid(process)
    }
    usleep(15_000)
}

func type(_ content: String, into element: AXUIElement, _ name: String) {
    let deleteKey: CGKeyCode = 51
    guard AXUIElementSetAttributeValue(element, kAXFocusedAttribute as CFString, kCFBooleanTrue) == .success else { fail("Could not focus \(name).") }
    usleep(150_000)
    let current = text(element, "AXValue")
    if !current.isEmpty {
        var range = CFRange(location: 0, length: current.utf16.count)
        guard let selection = AXValueCreate(.cfRange, &range),
              AXUIElementSetAttributeValue(element, kAXSelectedTextRangeAttribute as CFString, selection) == .success else { fail("Could not select the text in \(name).") }
        usleep(50_000)
        if content.isEmpty { strike(deleteKey) }
    }
    for character in content { strike(0, String(character)) }
    usleep(300_000)
}

func describe(_ element: AXUIElement) -> String {
    let columns = ["AXRole", "AXTitle", "AXDescription", "AXValue"].map { text(element, $0) } + [state(element)]
    return columns.map(flat).joined(separator: "\t")
}

requireWindows()

switch (args[2], options.positional) {
case ("snapshot", []):
    guard !roots().isEmpty else { fail(options.scope.map { "Expected one container named \($0)." } ?? "Bako has no native windows.") }
    for element in elements() {
        let line = describe(element)
        if text(element, "AXRole") == "AXWindow" || line.split(separator: "\t").count > 1 { print(line) }
    }
case ("press", let names) where names.count == 2:
    let (role, name) = (names[0], names[1])
    let element = target("\(role) named \(name)") { text($0, "AXRole") == role && named($0, name) }
    press(element, name)
    print("Pressed \(role): \(name)")
case ("fill", let names) where names.count == 2:
    let (name, content) = (names[0], names[1])
    let element = target("field named \(name)") { ["AXTextField", "AXTextArea", "AXIncrementor"].contains(text($0, "AXRole")) && named($0, name) }
    type(content, into: element, name)
    let result = text(element, "AXRole") == "AXIncrementor" ? state(element) : text(element, "AXValue")
    guard result.isEmpty == content.isEmpty else { fail("\(name) holds \(result.isEmpty ? "nothing" : result) after typing.") }
    print("Filled \(name): \(result)")
case ("choose", let names) where names.count == 2:
    let (name, option) = (names[0], names[1])
    let element = target("select named \(name)") { text($0, "AXRole") == "AXComboBox" && named($0, name) }
    let choice = poll { () -> AXUIElement? in
        if openOptions().isEmpty { press(element, name) }
        usleep(300_000)
        return openOptions().first { named($0, option) }
    }
    guard let choice else {
        let offered = openOptions().map { text($0, "AXTitle") }.joined(separator: ", ")
        strike(53)
        fail("\(name) offers no option named \(option). Offered: \(offered)")
    }
    press(choice, option)
    usleep(300_000)
    print("Chose \(name): \(text(element, "AXValue"))")
case ("toggle", let names) where names.count == 2 && ["on", "off"].contains(names[1]):
    let (name, wanted) = (names[0], names[1])
    let element = target("checkbox named \(name)") { text($0, "AXRole") == "AXCheckBox" && named($0, name) }
    if state(element) != wanted { press(element, name) }
    guard poll({ state(element) == wanted ? true : nil }) == true else { fail("\(name) stayed \(state(element)).") }
    print("Turned \(wanted): \(name)")
case ("wait", let names) where names.count == 1:
    let expected = names[0]
    let settled = poll { () -> Bool? in
        let scopeReady = !roots().isEmpty
        let present = elements().contains { element in
            ["AXTitle", "AXDescription", "AXValue"].contains { flat(text(element, $0)).contains(expected) }
        }
        return scopeReady && present != options.gone ? true : nil
    }
    guard settled == true else { fail("Timed out waiting for \(expected)\(options.gone ? " to disappear" : "").") }
    print("\(options.gone ? "Gone" : "Visible"): \(expected)")
case ("pick", let names) where names.count == 1:
    pick(names[0])
    print("Picked \(names[0])")
case ("close", let names) where names.count == 1:
    let windows = openWindows().filter { text($0, "AXTitle") == names[0] }
    guard windows.count == 1, let button = value(windows[0], "AXCloseButton") else { fail("Expected one closable window named \(names[0]), found \(windows.count).") }
    press(button as! AXUIElement, "close button")
    print("Closed \(names[0])")
default:
    fail("Expected snapshot, press ROLE NAME, fill NAME TEXT, choose NAME OPTION, toggle NAME on|off, pick PATH, wait TEXT, close WINDOW or window-id.")
}
