import ApplicationServices
import Foundation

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

func descendants(_ root: AXUIElement, depth: Int = 0) -> [AXUIElement] {
    guard depth < 28 else { return [] }
    let children = value(root, "AXChildren") as? [AXUIElement] ?? []
    return [root] + children.flatMap { descendants($0, depth: depth + 1) }
}

let args = CommandLine.arguments
guard args.count >= 3, let pid = Int32(args[1]), pid > 0 else { fail("Expected a positive Bako process ID and an action.") }
let app = AXUIElementCreateApplication(pid)

if args[2] == "window-id" {
    let rows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    let windows = rows.filter { $0[kCGWindowOwnerPID as String] as? Int32 == pid && $0[kCGWindowLayer as String] as? Int == 0 }
    guard windows.count == 1, let id = windows.first?[kCGWindowNumber as String] as? UInt32 else {
        fail("Expected exactly one visible Bako window for a screenshot. Use an AX snapshot for multiple windows.")
    }
    print(id)
    exit(0)
}

guard AXIsProcessTrusted() else { fail("Grant Accessibility to the terminal running this skill in macOS System Settings.") }
let windows = value(app, "AXWindows") as? [AXUIElement] ?? []
guard !windows.isEmpty else { fail("Bako has no native windows yet.") }
let elements = windows.flatMap { descendants($0) }
let columns = ["AXRole", "AXTitle", "AXDescription", "AXValue"]

switch args[2] {
case "snapshot":
    for element in elements {
        let row = columns.map { text(element, $0) }
        if row[0] == "AXWindow" || row.dropFirst().contains(where: { !$0.isEmpty }) {
            print(row.map { $0.replacingOccurrences(of: "\n", with: " ").replacingOccurrences(of: "\t", with: " ") }.joined(separator: "\t"))
        }
    }
case "press" where args.count == 5:
    let role = args[3]
    let name = args[4]
    let matches = elements.filter { element in
        text(element, "AXRole") == role && ["AXTitle", "AXDescription"].contains { text(element, $0) == name }
    }
    guard matches.count == 1, let target = matches.first else { fail("Expected one \(role) named \(name), found \(matches.count).") }
    let result = AXUIElementPerformAction(target, kAXPressAction as CFString)
    guard result == .success else { fail("AXPress failed on \(name): \(result.rawValue).") }
    print("Pressed \(role): \(name)")
default:
    fail("Expected snapshot, window-id or press ROLE NAME.")
}
