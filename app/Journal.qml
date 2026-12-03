import QtQuick
import QtQuick.Controls
import QtCore
import "shared/events.js" as Calendar
import "shared/residents.js" as Villagers
import "shared/goals.js" as Goals
import "shared/palettes.js" as Palette
import "shared/motion.js" as Motion

Rectangle {
    id: card
    property var theme: ({})
    readonly property var colors: (Palette.palettes.find(option => option.name === prefs.palette) || Palette.palettes[0]).colors
    readonly property string bodyFont: "Cantarell"
    property bool paletteOpen: false
    property bool showCompleted: false
    readonly property string townName: saveState.town || ""
    FontLoader {
        id: titleFont
        source: "assets/fonts/breeserif/BreeSerif-Regular.ttf"
    }
    readonly property color paper: colors ? colors[0] : theme.window_bg_color || "#1f171d"
    readonly property color inset: colors ? colors[1] : theme.card_bg_color || "#30252e"
    readonly property color ink: colors ? colors[2] : theme.window_fg_color || "#f4e0ed"
    readonly property color accent: colors ? colors[3] : theme.accent_bg_color || "#debdd6"
    readonly property color coverTone: colors ? colors[4] : theme.accent_fg_color || "#51384d"
    readonly property var direction: Motion.directions.find(option => option.name === prefs.motionDirection) || Motion.directions[0]
    readonly property int speedIndex: Math.max(0, Motion.speeds.findIndex(option => option.name === prefs.motionSpeed))
    readonly property var motionSpeed: Motion.speeds[speedIndex]
    property alias storage: prefs.location
    Settings {
        id: prefs
        location: StandardPaths.writableLocation(StandardPaths.ConfigLocation) + "/isamelia-journal.ini"
        property string palette: "System"
        property string motionDirection: "Left"
        property string motionSpeed: "Normal"
        property real savedX: -1
        property real savedY: 24
        property string checks: JSON.stringify(Goals.established)
    }
    property var saveState: ({})
    readonly property var manual: JSON.parse(prefs.checks)
    readonly property var flags: saveState.flags || ({})
    readonly property var completed: manual.filter(id => !(id in flags)).concat(Object.keys(flags).filter(id => flags[id]))
    readonly property int total: Goals.groups.reduce((n, group) => n + group[1].length, 0)
    property string page: "calendar"
    readonly property bool progress: page === "progress"
    property bool backingUp: false
    property string backupStatus: ""
    signal backupRequested()
    property date now: new Date()
    property var browsing: null
    readonly property date selected: browsing || now
    readonly property var entries: Calendar.dailyAgenda(selected, saveState)
    property bool monthOpen: false
    property date monthStart: new Date()
    function openMonth() {
        monthStart = new Date(selected.getFullYear(), selected.getMonth(), 1, 12)
        monthOpen = true
    }
    function changeMonth(delta) {
        monthStart = new Date(monthStart.getFullYear(), monthStart.getMonth() + delta, 1, 12)
    }
    function toggle(id) {
        prefs.checks = JSON.stringify(manual.includes(id) ? manual.filter(v => v !== id) : manual.concat(id))
        prefs.sync()
    }
    function moveTo(px, py) {
        prefs.savedX = Math.max(0, Math.min(parent.width - width, px))
        prefs.savedY = Math.max(0, Math.min(parent.height - height, py))
    }
    Timer { interval: 30000; running: true; repeat: true; onTriggered: card.now = new Date() }
    width: Math.min(360, parent.width)
    height: Math.max(0, Math.min(parent.height, Math.max(body.y + body.contentHeight + 29, palettePicker.visible ? palettePicker.y + palettePicker.height + 10 : 0), page !== "calendar" || monthOpen ? 525 : 430))
    x: Math.max(0, Math.min(parent.width - width, prefs.savedX < 0 ? parent.width - width - 24 : prefs.savedX))
    y: Math.max(0, Math.min(parent.height - height, prefs.savedY))
    color: paper; radius: 20; border.color: Qt.alpha(accent, 0.44)
    component Chip: Button {
        id: chip
        hoverEnabled: true
        scale: down ? 0.96 : hovered ? 1.025 : 1
        Behavior on scale { NumberAnimation { duration: 125; easing.type: Easing.OutCubic } }
        property bool selectedStyle: false
        implicitHeight: 30
        implicitWidth: Math.max(34, contentItem.implicitWidth + 20)
        contentItem: Text { text: chip.text; font.family: card.bodyFont; font.pixelSize: 13; color: chip.selectedStyle ? card.coverTone : card.ink; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter }
        background: Rectangle { radius: 14; color: chip.selectedStyle ? card.accent : chip.hovered ? Qt.tint(card.inset, Qt.alpha(card.accent, 0.20)) : card.inset; border.color: Qt.alpha(card.accent, 0.24); Behavior on color { ColorAnimation { duration: 140 } } }
    }
    component TextAction: Chip {
        id: action
        background: Item {}
        contentItem: Text {
            text: action.text
            color: card.accent
            font { family: card.bodyFont; pixelSize: 13; bold: true; underline: action.hovered }
            horizontalAlignment: Text.AlignHCenter
            verticalAlignment: Text.AlignVCenter
        }
    }
    Rectangle {
        x: 1; y: 1; width: parent.width - 2; height: 89; radius: 19
        color: card.coverTone
        Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 18; color: parent.color }
        Image {
            id: wallpaperMask
            source: "assets/nook-mask.png"
            visible: false
        }
        ShaderEffect {
            id: pattern
            anchors.fill: parent; anchors.margins: 2
            property color tint: card.accent
            property size coverSize: Qt.size(width, height)
            property size tileSize: Qt.size(780, 439)
            property point offset: Qt.point(0, 0)
            property var patternMask: wallpaperMask
            fragmentShader: "assets/shaders/wallpaper.frag.qsb"

            FrameAnimation {
                running: card.motionSpeed.pixelsPerSecond > 0
                onTriggered: {
                    const axes = Math.hypot(card.direction.x, card.direction.y)
                    const distance = Math.min(frameTime, 0.1) * card.motionSpeed.pixelsPerSecond / axes
                    pattern.offset = Qt.point(
                        (pattern.offset.x - card.direction.x * distance + pattern.tileSize.width) % pattern.tileSize.width,
                        (pattern.offset.y - card.direction.y * distance + pattern.tileSize.height) % pattern.tileSize.height
                    )
                }
            }
        }
        Text {
            x: 16; y: 11
            text: "ANIMAL CROSSING · GAMECUBE"
            color: card.accent
            font { family: card.bodyFont; pixelSize: 9; letterSpacing: 1; bold: true }
        }
        Text {
            x: 16; y: 27; width: parent.width - 32
            text: card.townName || "Town Journal"
            elide: Text.ElideRight
            color: card.accent
            font { family: titleFont.status === FontLoader.Ready ? titleFont.name : card.bodyFont; pixelSize: 29 }
        }
        Text {
            x: 17; y: 66
            visible: card.townName.length > 0
            text: "Town Journal"
            color: card.accent
            font { family: card.bodyFont; pixelSize: 12; letterSpacing: 0.6 }
        }
        Text {
            anchors.right: parent.right; anchors.rightMargin: 13
            y: 66; width: parent.width / 2
            horizontalAlignment: Text.AlignRight
            elide: Text.ElideRight
            text: (card.saveState.characters || []).join(" · ")
            color: card.accent; font { family: card.bodyFont; pixelSize: 12 }
        }
        MouseArea {
            anchors.fill: parent
            cursorShape: pressed ? Qt.ClosedHandCursor : Qt.OpenHandCursor
            property point grab
            onPressed: mouse => grab = Qt.point(mouse.x, mouse.y)
            onPositionChanged: mouse => {
                if (pressed) card.moveTo(card.x + mouse.x - grab.x, card.y + mouse.y - grab.y)
            }
            onReleased: prefs.sync()
        }
        Row {
            anchors.top: parent.top; anchors.right: parent.right
            anchors.topMargin: 9; anchors.rightMargin: 10
            spacing: 5
            Chip {
                width: 31
                text: "●"
                selectedStyle: card.paletteOpen
                Accessible.name: "Colors, " + prefs.palette
                ToolTip.visible: hovered && !card.paletteOpen
                ToolTip.text: "Colors · " + prefs.palette
                onClicked: card.paletteOpen = !card.paletteOpen
            }
            Chip {
                text: card.backingUp ? "Saving…" : "Backup"
                enabled: !card.backingUp
                onClicked: card.backupRequested()
            }
        }
    }
    Row {
        id: tabs
        x: 12; y: 100; width: parent.width - 24; spacing: 4
        Chip { text: "Calendar"; selectedStyle: card.page === "calendar"; onClicked: card.page = "calendar" }
        Chip { text: "Progress   " + card.completed.length + "/" + card.total; selectedStyle: card.progress; onClicked: card.page = "progress" }
        Chip { text: "Residents"; selectedStyle: card.page === "residents"; onClicked: card.page = "residents" }
    }
    MouseArea {
        anchors.fill: parent
        z: 2
        visible: card.paletteOpen
        onClicked: card.paletteOpen = false
    }
    Rectangle {
        id: palettePicker
        z: 3
        anchors.right: parent.right
        anchors.rightMargin: 10
        y: 45
        width: 242; height: paletteOptions.implicitHeight + 14
        radius: 14; color: card.inset; border.color: Qt.alpha(card.accent, 0.42)
        visible: opacity > 0 || card.paletteOpen
        enabled: card.paletteOpen
        opacity: card.paletteOpen ? 1 : 0
        scale: card.paletteOpen ? 1 : 0.90
        transformOrigin: Item.TopRight
        Behavior on opacity { NumberAnimation { duration: 145 } }
        Behavior on scale { NumberAnimation { duration: 185; easing.type: Easing.OutCubic } }

        Grid {
            id: paletteOptions
            columns: 2
            anchors.fill: parent; anchors.margins: 7
            spacing: 3
            Repeater {
                model: Palette.palettes
                Chip {
                    id: option
                    required property var modelData
                    width: (paletteOptions.width - paletteOptions.spacing) / 2
                    text: modelData.name
                    selectedStyle: prefs.palette === modelData.name
                    contentItem: Row {
                        leftPadding: 10; spacing: 8
                        Rectangle {
                            anchors.verticalCenter: parent.verticalCenter
                            width: 12; height: 12; radius: 6
                            color: option.modelData.colors ? option.modelData.colors[3] : (card.theme.accent_bg_color || "#debdd6")
                            border.color: option.selectedStyle ? card.coverTone : "transparent"
                        }
                        Text {
                            height: parent.height; verticalAlignment: Text.AlignVCenter
                            text: option.text; color: option.selectedStyle ? card.coverTone : card.ink
                            font { family: card.bodyFont; pixelSize: 13 }
                        }
                    }
                    onClicked: {
                        prefs.palette = modelData.name
                        prefs.sync()
                        card.paletteOpen = false
                    }
                }
            }
        }
    }
    Text {
        visible: text !== ""
        x: 17; y: 136
        text: card.backupStatus
        width: parent.width - 34; elide: Text.ElideRight
        color: card.accent; font { family: card.bodyFont; pixelSize: 12 }
    }
    Flickable {
        id: body
        x: 17; y: 143 + (card.backupStatus ? 20 : 0); width: parent.width - 34; height: parent.height - y - 14
        contentHeight: card.page === "residents" ? residents.implicitHeight : card.progress ? list.implicitHeight : card.monthOpen ? month.implicitHeight : agenda.implicitHeight
        clip: true; boundsBehavior: Flickable.StopAtBounds
        SequentialAnimation {
            id: reveal
            NumberAnimation { target: body; property: "opacity"; from: 0.6; to: 1; duration: 180; easing.type: Easing.OutCubic }
        }
        onContentHeightChanged: returnToBounds()
        Connections { target: card; function onPageChanged() { body.contentY = 0; reveal.restart() } }
        ScrollBar.vertical: ScrollBar {}
        Column {
            id: agenda
            visible: card.page === "calendar" && !card.monthOpen; width: parent.width; spacing: 10
            Repeater {
                model: card.entries
                Rectangle {
                    required property string modelData
                    width: agenda.width; height: 38
                    radius: 12; color: card.inset; border.color: Qt.alpha(card.accent, 0.25)
                    Text {
                        anchors.fill: parent; anchors.leftMargin: 12
                        verticalAlignment: Text.AlignVCenter
                        text: modelData; color: card.ink; font { family: card.bodyFont; pixelSize: 15 }
                    }
                }
            }
            Row {
                width: agenda.width; spacing: 6
                Chip { text: "←"; Accessible.name: "Previous day"; onClicked: card.browsing = Calendar.shifted(card.selected, -1) }
                Chip {
                    width: parent.width - 80
                    text: Qt.formatDate(card.selected, "dddd, MMMM d")
                    Accessible.name: "Open month calendar"
                    onClicked: card.openMonth()
                }
                Chip { text: "→"; Accessible.name: "Next day"; onClicked: card.browsing = Calendar.shifted(card.selected, 1) }
            }
        }
        Column {
            id: month
            visible: card.page === "calendar" && card.monthOpen
            width: body.width; spacing: 7
            Row {
                width: month.width
                TextAction { id: dayViewAction; text: "← Day view"; onClicked: card.monthOpen = false }
                Item { width: Math.max(0, parent.width - dayViewAction.width - todayAction.width); height: 1 }
                TextAction {
                    id: todayAction
                    text: "Jump to today"
                    onClicked: { card.browsing = null; card.monthOpen = false }
                }
            }
            Row {
                spacing: 6
                Chip { text: "‹"; Accessible.name: "Previous month"; onClicked: card.changeMonth(-1) }
                Text {
                    width: month.width - 80; height: 30
                    horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter
                    text: Qt.formatDate(card.monthStart, "MMMM yyyy"); color: card.ink; font.family: card.bodyFont; font.pixelSize: 19
                }
                Chip { text: "›"; Accessible.name: "Next month"; onClicked: card.changeMonth(1) }
            }
            Grid {
                columns: 7; spacing: 2
                Repeater {
                    model: ["Su","Mo","Tu","We","Th","Fr","Sa"]
                    Text { required property string modelData; width: Math.floor((month.width - 12)/7); horizontalAlignment: Text.AlignHCenter; text: modelData; color: card.accent }
                }
                Repeater {
                    model: card.monthStart.getDay() + new Date(card.monthStart.getFullYear(), card.monthStart.getMonth()+1, 0).getDate()
                    Item {
                        required property int index
                        readonly property int day: index - card.monthStart.getDay() + 1
                        width: Math.floor((month.width - 12)/7); height: 30
                        Chip {
                            anchors.fill: parent; visible: parent.day > 0; text: parent.day
                            selectedStyle: card.selected.getMonth() === card.monthStart.getMonth() && card.selected.getFullYear() === card.monthStart.getFullYear() && card.selected.getDate() === parent.day
                            onClicked: {
                                card.browsing = Calendar.shifted(card.monthStart, parent.day - 1)
                                card.monthOpen = false
                            }
                        }
                    }
                }
            }
        }
        Column {
            id: residents
            visible: card.page === "residents"
            width: body.width; spacing: 6
            Text {
                text: card.saveState.saved ? "Town villagers · " + (card.saveState.roster || []).length : "Card A unavailable"
                color: card.accent; font { family: card.bodyFont; pixelSize: 15; bold: true }
            }
            Repeater {
                model: card.saveState.roster || []
                Rectangle {
                    required property var modelData
                    readonly property string detail: Villagers.residentDetail(modelData.name)
                    width: residents.width; height: details.implicitHeight + 14; radius: 8; color: card.inset
                    Column {
                        id: details
                        x: 10; y: 7; width: parent.width - 20; spacing: 2
                        Text {
                            text: modelData.name + (modelData.acre ? "   ·   " + modelData.acre : "")
                            color: card.accent; font { family: card.bodyFont; pixelSize: 14; bold: true }
                        }
                        Text {
                            visible: text !== ""
                            text: parent.parent.detail
                            width: parent.width; wrapMode: Text.WordWrap
                            color: card.ink; font { family: card.bodyFont; pixelSize: 13 }
                        }
                    }
                }
            }
        }
        Column {
            id: list
            Text { text: card.saveState.saved ? "Card A · " + card.saveState.town + " · saved " + card.saveState.saved : "Card A unavailable"; color: card.accent; font.family: card.bodyFont; font.pixelSize: 12 }
            visible: card.progress; width: parent.width - 10; spacing: 8
            Rectangle {
                width: parent.width; height: 5; radius: 3; color: card.inset
                Rectangle { width: parent.width * card.completed.length / card.total; height: parent.height; radius: 3; color: card.accent; Behavior on width { NumberAnimation { duration: 180 } } }
            }
            TextAction {
                visible: Goals.groups.some(group => group[1].every(row => card.completed.includes(row[0])))
                text: card.showCompleted ? "Hide completed sections" : "Show completed sections"
                onClicked: card.showCompleted = !card.showCompleted
            }
            Repeater {
                model: Goals.groups
                Column {
                    required property var modelData
                    id: section
                    width: list.width
                    readonly property int doneCount: modelData[1].filter(row => card.completed.includes(row[0])).length
                    readonly property bool complete: doneCount === modelData[1].length
                    visible: !complete || card.showCompleted
                    property bool expanded: modelData[0] === "Settle in" && !complete
                    onCompleteChanged: { if (complete) expanded = false }
                    Chip {
                        width: section.width
                        text: section.modelData[0] + "    " + section.doneCount + "/" + section.modelData[1].length + (section.expanded ? "   ▾" : "   ▸")
                        onClicked: section.expanded = !section.expanded
                    }
                    Repeater {
                        model: modelData[1]
                        CheckBox {
                            required property var modelData
                            visible: section.expanded
                            hoverEnabled: true
                            background: Rectangle {
                                radius: 7
                                color: parent.hovered ? Qt.tint(card.inset, Qt.alpha(card.accent, 0.13)) : Qt.alpha(card.paper, 0.8)
                                Behavior on color { ColorAnimation { duration: 140 } }
                            }
                            enabled: !(modelData[0] in card.flags)
                            width: list.width; text: modelData[1]
                            checked: card.completed.includes(modelData[0])
                            onClicked: card.toggle(modelData[0])
                            indicator: Rectangle {
                                x: 1; y: (parent.height - height) / 2
                                implicitWidth: 19; implicitHeight: 19; radius: 6
                                color: parent.checked ? card.accent : card.inset
                                border.color: card.accent
                                Text { anchors.centerIn: parent; text: "✓"; visible: parent.parent.checked; color: card.coverTone; font.bold: true }
                            }
                            contentItem: Text {
                                leftPadding: parent.indicator.width + 10
                                text: parent.text; color: parent.checked ? card.accent : card.ink
                                wrapMode: Text.WordWrap; verticalAlignment: Text.AlignVCenter; font.family: card.bodyFont; font.pixelSize: 14
                            }
                        }
                    }
                }
            }
        }
    }
}
