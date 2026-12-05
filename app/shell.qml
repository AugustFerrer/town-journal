import QtQuick
import Quickshell
import Quickshell.Wayland
import Quickshell.Io
import QtCore

PanelWindow {
    anchors { top: true; right: true; bottom: true; left: true }
    WlrLayershell.layer: WlrLayer.Bottom
    WlrLayershell.namespace: "isamelia-calendar"
    exclusionMode: ExclusionMode.Ignore
    color: "transparent"
    mask: Region { item: journal }
    FileView {
        id: themeFile
        path: StandardPaths.writableLocation(StandardPaths.ConfigLocation).toString().replace(/^file:\/\//, "") + "/gtk-4.0/dank-colors.css"
        watchChanges: true
        onFileChanged: reload()
        onLoaded: {
            const colors = {}
            const css = text()
            const pattern = /@define-color\s+(\w+)\s+(#[0-9a-fA-F]{6})\s*;/g
            let match
            while ((match = pattern.exec(css)) !== null) colors[match[1]] = match[2]
            journal.theme = colors
        }
    }
    Process {
        id: cardReader
        command: ["python3", Qt.resolvedUrl("card_a.py").toString().replace(/^file:\/\//, ""), "--watch"]
        running: true
        stdout: SplitParser { onRead: line => { if (line.trim()) journal.saveState = JSON.parse(line) } }
    }
    Process {
        id: motionPreference
        command: ["gsettings", "get", "org.gnome.desktop.interface", "enable-animations"]
        running: true
        stdout: StdioCollector {
            onStreamFinished: journal.reducedMotion = text.trim() === "false"
        }
    }
    Process {
        id: motionPreferenceMonitor
        command: ["gsettings", "monitor", "org.gnome.desktop.interface", "enable-animations"]
        running: true
        stdout: SplitParser {
            onRead: line => journal.reducedMotion = /:\s*false/i.test(line)
        }
    }
    Timer { interval: 1500; running: !cardReader.running; repeat: false; onTriggered: cardReader.running = true }
    Process {
        id: backup
        command: cardReader.command.slice(0, 2).concat(["--backup"])
        stdout: StdioCollector {
            onStreamFinished: {
                if (text.trim()) journal.backupStatus = JSON.parse(text).message
            }
        }
        onExited: (exitCode, exitStatus) => {
            if (exitCode !== 0 || exitStatus !== 0) journal.backupStatus = "Backup failed"
        }
    }
    Journal {
        id: journal
        backingUp: backup.running
        onBackupRequested: {
            backupStatus = ""
            backup.running = true
        }
    }
}
