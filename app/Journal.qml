import QtQuick
import QtQuick.Controls
import QtCore
import "shared/events.js" as Calendar
import "shared/residents.js" as Villagers
import "shared/goals.js" as Goals
import "shared/palettes.js" as Palette
import "shared/motion.js" as Motion
import "shared/season.js" as Season
import "shared/critters.js" as Critters

Rectangle {
    id: card
    property var theme: ({})
    readonly property var paletteTokens: Palette.paletteTokens(prefs.palette, theme)
    readonly property string bodyFont: "Cantarell"
    property bool paletteOpen: false
    property bool showCompleted: false
    property bool reducedMotion: false
    property string seasonSection: "Fish"
    property string seasonQuery: ""
    readonly property string townName: saveState.town || ""
    FontLoader {
        id: titleFont
        source: "assets/fonts/breeserif/BreeSerif-Regular.ttf"
    }
    readonly property color paper: paletteTokens.paper
    readonly property color inset: paletteTokens.surface
    readonly property color ink: paletteTokens.ink
    readonly property color muted: paletteTokens.muted
    readonly property color accent: paletteTokens.accent
    readonly property color coverTone: paletteTokens.cover
    readonly property color calendarTone: paletteTokens.roles.calendar
    readonly property color progressTone: paletteTokens.roles.progress
    readonly property color seasonTone: paletteTokens.roles.season
    readonly property color residentsTone: paletteTokens.roles.residents
    readonly property color pageTone: paletteTokens.roles[page]
    readonly property color pageLabel: paletteTokens.roleLabel[page]
    readonly property color pageBorder: paletteTokens.roleBorder[page]
    readonly property var direction: Motion.directions.find(option => option.name === Motion.wallpaper.defaultDirection)
    readonly property var motionSpeed: Motion.speeds.find(option => option.name === Motion.wallpaper.defaultSpeed)
    readonly property bool wallpaperMotionEnabled: motionSpeed.pixelsPerSecond > 0 && !reducedMotion
    property alias storage: prefs.location
    Settings {
        id: prefs
        location: StandardPaths.writableLocation(StandardPaths.ConfigLocation) + "/isamelia-journal.ini"
        property string palette: "System"
        property real savedX: -1
        property real savedY: 24
        property string checks: JSON.stringify(Goals.established)
    }
    property var saveState: ({})
    readonly property var manual: JSON.parse(prefs.checks)
    readonly property var flags: saveState.flags || ({})
    readonly property var completed: Goals.visibleCompletion(manual, flags)
    readonly property int total: Goals.visibleGoalIds.length
    property string page: "calendar"
    readonly property bool progress: page === "progress"
    property bool backingUp: false
    property string backupStatus: ""
    signal backupRequested()
    readonly property var now: Calendar.savedGameDate(saveState)
    readonly property var seasonData: Season.seasonGuide(now, Critters.critters, flags, saveState.hometownDay)
    property bool seasonExpanded: true
    function seasonRows(section, grouping) {
        if (!seasonData) return []
        let rows = []
        if (section === "Fish") rows = seasonData.fish[grouping] || []
        else if (section === "Bugs") rows = seasonData.bugs[grouping] || []
        else if (section === "Events") rows = seasonData.events
        else rows = seasonData.rewards
        const query = seasonQuery.trim().toLowerCase()
        return query ? rows.filter(row => row.name.toLowerCase().includes(query)) : rows
    }
    function matchingLastChance() {
        if (!seasonData) return []
        return seasonData.lastChance
    }
    property var browsing: null
    readonly property var selected: browsing || now
    readonly property var entries: selected ? Calendar.dailyAgenda(selected, saveState) : ["Save your game to load the town calendar."]
    property bool monthOpen: false
    property date monthStart: new Date(2000, 0, 1, 12)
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
    width: Math.min(360, parent.width)
    height: Math.max(0, Math.min(parent.height, Math.max(body.y + body.contentHeight + 29, palettePicker.visible ? palettePicker.y + palettePicker.height + 10 : 0), page !== "calendar" || monthOpen ? 525 : 430))
    x: Math.max(0, Math.min(parent.width - width, prefs.savedX < 0 ? parent.width - width - 24 : prefs.savedX))
    y: Math.max(0, Math.min(parent.height - height, prefs.savedY))
    color: paper; radius: 20; border.color: pageBorder
    component SeasonEntry: Rectangle {
        required property var modelData
        readonly property string role: modelData.kind === "Fish" ? "calendar" : modelData.kind === "Insect" ? "residents" : modelData.kind === "Event" ? "season" : "progress"
        readonly property color tone: card.paletteTokens.roles[role]
        readonly property color labelTone: card.paletteTokens.roleLabel[role]
        width: parent.width; height: detailColumn.implicitHeight + 16
        radius: 11; color: card.inset; border.color: card.paletteTokens.roleBorder[role]
        Column {
            id: detailColumn
            x: 12; y: 8; width: parent.width - 22; spacing: 3
            Text {
                width: parent.width; wrapMode: Text.WordWrap
                text: parent.parent.modelData.name
                color: parent.parent.labelTone; font { family: card.bodyFont; pixelSize: 14; bold: true }
            }
            Text {
                width: parent.width; wrapMode: Text.WordWrap
                text: parent.parent.modelData.seasonLabel || parent.parent.modelData.kind
                color: card.ink; font { family: card.bodyFont; pixelSize: 12; bold: true }
            }
            Text {
                width: parent.width; wrapMode: Text.WordWrap
                text: parent.parent.modelData.window + (parent.parent.modelData.donation ? " · " + parent.parent.modelData.donation : "")
                color: card.muted; font { family: card.bodyFont; pixelSize: 12 }
            }
            Text {
                width: parent.width; wrapMode: Text.WordWrap; bottomPadding: 2
                text: parent.parent.modelData.detail
                color: card.ink; font { family: card.bodyFont; pixelSize: 13 }
            }
        }
    }
    component Chip: Button {
        id: chip
        hoverEnabled: true
        scale: down ? 0.96 : hovered ? 1.025 : 1
        Behavior on scale { NumberAnimation { duration: card.reducedMotion ? 0 : 125; easing.type: Easing.OutCubic } }
        property bool selectedStyle: false
        property color selectedTone: card.accent
        property color selectedInk: card.paletteTokens.accentInk
        implicitHeight: 30
        implicitWidth: Math.max(34, contentItem.implicitWidth + 20)
        contentItem: Text { text: chip.text; font.family: card.bodyFont; font.pixelSize: 13; color: chip.selectedStyle ? chip.selectedInk : card.ink; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter; elide: Text.ElideRight }
        background: Rectangle { radius: 14; color: chip.selectedStyle ? chip.selectedTone : chip.hovered ? card.paletteTokens.hover : card.inset; border.color: chip.visualFocus ? card.paletteTokens.focus : chip.selectedStyle ? chip.selectedTone : card.paletteTokens.border; border.width: chip.visualFocus ? 2 : 1; Behavior on color { ColorAnimation { duration: card.reducedMotion ? 0 : 140 } } }
    }
    component TextAction: Chip {
        id: action
        background: Item {}
        contentItem: Text {
            text: action.text
            color: card.pageLabel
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
            property size tileSize: Qt.size(Motion.wallpaper.tileSize, Motion.wallpaper.tileSize)
            property point offset: Qt.point(0, 0)
            property var patternMask: wallpaperMask
            fragmentShader: "assets/shaders/wallpaper.frag.qsb"

            FrameAnimation {
                running: card.wallpaperMotionEnabled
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
            color: card.paletteTokens.headerText
            font { family: card.bodyFont; pixelSize: 9; letterSpacing: 1; bold: true }
        }
        Text {
            x: 16; y: 27; width: parent.width - 32
            text: card.townName || "Town Journal"
            elide: Text.ElideRight
            color: card.paletteTokens.headerText
            font { family: titleFont.status === FontLoader.Ready ? titleFont.name : card.bodyFont; pixelSize: 29 }
        }
        Text {
            x: 17; y: 66
            visible: card.townName.length > 0
            text: "Town Journal"
            color: card.paletteTokens.headerText
            font { family: card.bodyFont; pixelSize: 12; letterSpacing: 0.6 }
        }
        Text {
            anchors.right: parent.right; anchors.rightMargin: 13
            y: 66; width: parent.width / 2
            horizontalAlignment: Text.AlignRight
            elide: Text.ElideRight
            text: (card.saveState.characters || []).join(" · ")
            color: card.paletteTokens.headerText; font { family: card.bodyFont; pixelSize: 12 }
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
                selectedTone: card.paletteTokens.selection
                selectedInk: card.paletteTokens.accentInk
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
        Chip { text: "Calendar"; selectedStyle: card.page === "calendar"; selectedTone: card.calendarTone; selectedInk: card.paletteTokens.roleText.calendar; onClicked: card.page = "calendar" }
        Chip { text: "Progress " + card.completed.length + "/" + card.total; selectedStyle: card.progress; selectedTone: card.progressTone; selectedInk: card.paletteTokens.roleText.progress; onClicked: card.page = "progress" }
        Chip { text: "Season"; selectedStyle: card.page === "season"; selectedTone: card.seasonTone; selectedInk: card.paletteTokens.roleText.season; onClicked: card.page = "season" }
        Chip { text: "Residents"; selectedStyle: card.page === "residents"; selectedTone: card.residentsTone; selectedInk: card.paletteTokens.roleText.residents; onClicked: card.page = "residents" }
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
        radius: 14; color: card.inset; border.color: card.paletteTokens.border
        visible: opacity > 0 || card.paletteOpen
        enabled: card.paletteOpen
        opacity: card.paletteOpen ? 1 : 0
        scale: card.paletteOpen ? 1 : 0.90
        transformOrigin: Item.TopRight
        Behavior on opacity { NumberAnimation { duration: card.reducedMotion ? 0 : 145 } }
        Behavior on scale { NumberAnimation { duration: card.reducedMotion ? 0 : 185; easing.type: Easing.OutCubic } }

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
                            color: Palette.paletteTokens(option.modelData.name, card.theme).accent
                            border.color: option.selectedStyle ? card.paletteTokens.focus : card.paletteTokens.border
                            border.width: option.selectedStyle ? 2 : 1
                        }
                        Text {
                            height: parent.height; verticalAlignment: Text.AlignVCenter
                            text: option.text; color: option.selectedStyle ? card.paletteTokens.accentInk : card.ink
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
        color: card.muted; font { family: card.bodyFont; pixelSize: 12 }
    }
    Flickable {
        id: body
        x: 17; y: 143 + (card.backupStatus ? 20 : 0); width: parent.width - 34; height: parent.height - y - 14
        contentHeight: card.page === "season" ? seasonContent.implicitHeight : card.page === "residents" ? residents.implicitHeight : card.progress ? list.implicitHeight : card.monthOpen ? month.implicitHeight : agenda.implicitHeight
        clip: true; boundsBehavior: Flickable.StopAtBounds
        SequentialAnimation {
            id: reveal
            NumberAnimation { target: body; property: "opacity"; from: 0.6; to: 1; duration: card.reducedMotion ? 0 : 180; easing.type: Easing.OutCubic }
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
                    width: agenda.width; height: Math.max(38, reminder.implicitHeight + 16)
                    radius: 12; color: card.inset; border.color: card.paletteTokens.roleBorder.calendar
                    Text {
                        id: reminder
                        anchors.fill: parent; anchors.leftMargin: 12; anchors.rightMargin: 12
                        verticalAlignment: Text.AlignVCenter; wrapMode: Text.WordWrap
                        text: modelData; color: card.ink; font { family: card.bodyFont; pixelSize: 15 }
                    }
                }
            }
            Row {
                visible: !!card.selected
                width: agenda.width; spacing: 6
                Chip { text: "←"; Accessible.name: "Previous day"; onClicked: card.browsing = Calendar.shifted(card.selected, -1) }
                Chip {
                    width: parent.width - 80
                    text: card.selected ? Qt.formatDate(card.selected, "dddd, MMMM d") : ""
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
                TextAction { id: dayViewAction; text: "← Back"; onClicked: card.monthOpen = false }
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
                    Text { required property string modelData; width: Math.floor((month.width - 12)/7); horizontalAlignment: Text.AlignHCenter; text: modelData; color: card.paletteTokens.accentLabel }
                }
                Repeater {
                    model: card.monthStart.getDay() + new Date(card.monthStart.getFullYear(), card.monthStart.getMonth()+1, 0).getDate()
                    Item {
                        required property int index
                        readonly property int day: index - card.monthStart.getDay() + 1
                        width: Math.floor((month.width - 12)/7); height: 30
                        Chip {
                            anchors.fill: parent; visible: parent.day > 0; text: parent.day
                            selectedTone: card.calendarTone
                            selectedInk: card.paletteTokens.roleText.calendar
                            selectedStyle: !!card.selected && card.selected.getMonth() === card.monthStart.getMonth() && card.selected.getFullYear() === card.monthStart.getFullYear() && card.selected.getDate() === parent.day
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
            id: seasonContent
            visible: card.page === "season"
            width: body.width - 10; spacing: 8
            Text {
                text: card.seasonData ? card.seasonData.name : "Season"
                color: card.paletteTokens.roleLabel.season; font { family: titleFont.name; pixelSize: 25 }
            }
            Text {
                text: card.seasonData ? card.seasonData.date + " · GameCube date" : "Save your game to load the seasonal guide."
                color: card.muted; font { family: card.bodyFont; pixelSize: 13 }
            }
            Rectangle { visible: !!card.seasonData; width: parent.width; height: 1; color: card.paletteTokens.roleBorder.season }
            Text { visible: !!card.seasonData; text: "Last chance · ending in the next 14 days"; color: card.paletteTokens.roleLabel.season; font { family: card.bodyFont; pixelSize: 15; bold: true } }
            Text {
                visible: !!card.seasonData && !card.matchingLastChance().length
                text: "Nothing ends in the next 14 days."
                color: card.muted; font { family: card.bodyFont; pixelSize: 13 }
            }
            Repeater { model: card.matchingLastChance(); SeasonEntry { width: seasonContent.width } }
            TextAction {
                visible: !!card.seasonData
                text: card.seasonExpanded ? "▾ Full season guide" : "▸ Full season guide"
                onClicked: card.seasonExpanded = !card.seasonExpanded
            }
            Column {
                visible: card.seasonData && card.seasonExpanded
                width: parent.width; spacing: 8
                TextField {
                    width: parent.width
                    placeholderText: "Search by name"
                    Accessible.name: "Search seasonal entries by name"
                    text: card.seasonQuery
                    onTextEdited: card.seasonQuery = text
                    id: seasonQueryField
                    color: card.ink; placeholderTextColor: card.muted
                    background: Rectangle { radius: 10; color: card.inset; border.color: seasonQueryField.visualFocus ? card.paletteTokens.focus : card.paletteTokens.roleBorder.season; border.width: seasonQueryField.visualFocus ? 2 : 1 }
                }
                Flow {
                    width: parent.width; spacing: 5
                    Repeater {
                        model: ["Fish", "Bugs", "Events", "Rewards"]
                        Chip {
                            required property string modelData
                            text: modelData
                            selectedStyle: card.seasonSection === modelData
                            selectedTone: modelData === "Fish" ? card.calendarTone : modelData === "Bugs" ? card.residentsTone : modelData === "Events" ? card.seasonTone : card.progressTone
                            selectedInk: card.paletteTokens.roleText[modelData === "Fish" ? "calendar" : modelData === "Bugs" ? "residents" : modelData === "Events" ? "season" : "progress"]
                            Accessible.name: modelData === "Events" ? "Events and Activities" : modelData === "Rewards" ? "Seasonal Rewards and Collections" : modelData
                            onClicked: card.seasonSection = modelData
                        }
                    }
                }
                Text {
                    width: parent.width; wrapMode: Text.WordWrap
                    text: card.seasonSection === "Events" ? "Events & Activities" : card.seasonSection === "Rewards" ? "Seasonal Rewards & Collections" : card.seasonSection
                    color: card.paletteTokens.roleLabel[card.seasonSection === "Fish" ? "calendar" : card.seasonSection === "Bugs" ? "residents" : card.seasonSection === "Events" ? "season" : "progress"]
                    font { family: card.bodyFont; pixelSize: 16; bold: true }
                }
                Column {
                    visible: card.seasonSection === "Fish" || card.seasonSection === "Bugs"
                    width: parent.width; spacing: 7
                    Text { visible: card.seasonRows(card.seasonSection, "exclusive").length > 0; text: "Only in this season"; color: card.ink; font { family: card.bodyFont; pixelSize: 13; bold: true } }
                    Repeater { model: card.seasonRows(card.seasonSection, "exclusive"); SeasonEntry { width: seasonContent.width } }
                    Text { visible: card.seasonRows(card.seasonSection, "shared").length > 0; text: "Also appears in other seasons"; color: card.ink; font { family: card.bodyFont; pixelSize: 13; bold: true } }
                    Repeater { model: card.seasonRows(card.seasonSection, "shared"); SeasonEntry { width: seasonContent.width } }
                    Text { visible: card.seasonRows(card.seasonSection, "exclusive").length + card.seasonRows(card.seasonSection, "shared").length === 0; text: "No matching species."; color: card.ink }
                }
                Column {
                    visible: card.seasonSection === "Events" || card.seasonSection === "Rewards"
                    width: parent.width; spacing: 7
                    Repeater { model: card.seasonRows(card.seasonSection, ""); SeasonEntry { width: seasonContent.width } }
                    Text { visible: card.seasonRows(card.seasonSection, "").length === 0; text: "No matching entries."; color: card.ink }
                }
            }
        }
        Column {
            id: residents
            visible: card.page === "residents"
            width: body.width; spacing: 6
            Text {
                text: card.saveState.saved ? "Town villagers · " + (card.saveState.roster || []).length : "Card A unavailable"
                color: card.paletteTokens.roleLabel.residents; font { family: card.bodyFont; pixelSize: 15; bold: true }
            }
            Repeater {
                model: card.saveState.roster || []
                Rectangle {
                    required property var modelData
                    readonly property string detail: Villagers.residentDetail(modelData.name)
                    width: residents.width; height: details.implicitHeight + 16; radius: 11; color: card.inset; border.color: card.paletteTokens.roleBorder.residents
                    Column {
                        id: details
                        x: 10; y: 7; width: parent.width - 20; spacing: 2
                        Text {
                            text: modelData.name + (modelData.acre ? "   ·   " + modelData.acre : "")
                            color: card.paletteTokens.roleLabel.residents; font { family: card.bodyFont; pixelSize: 14; bold: true }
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
            Text { text: card.saveState.saved ? "Card A · " + card.saveState.town + " · saved " + card.saveState.saved : "Card A unavailable"; color: card.muted; font.family: card.bodyFont; font.pixelSize: 12 }
            visible: card.progress; width: parent.width - 10; spacing: 8
            Rectangle {
                width: parent.width; height: 5; radius: 3; color: card.inset
                Rectangle { width: parent.width * card.completed.length / card.total; height: parent.height; radius: 3; color: card.progressTone; Behavior on width { NumberAnimation { duration: card.reducedMotion ? 0 : 180 } } }
            }
            TextAction {
                visible: Goals.visibleGroups.some(group => group[1].every(row => card.completed.includes(row[0])))
                text: card.showCompleted ? "Hide completed sections" : "Show completed sections"
                onClicked: card.showCompleted = !card.showCompleted
            }
            Repeater {
                model: Goals.visibleGroups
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
                        color: parent.hovered ? card.paletteTokens.hover : card.inset
                        border.color: parent.visualFocus ? card.paletteTokens.focus : card.paletteTokens.border
                        border.width: parent.visualFocus ? 2 : 1
                                Behavior on color { ColorAnimation { duration: card.reducedMotion ? 0 : 140 } }
                            }
                            enabled: !(modelData[0] in card.flags)
                            width: list.width; text: modelData[1]
                            checked: card.completed.includes(modelData[0])
                            onClicked: card.toggle(modelData[0])
                            indicator: Rectangle {
                                x: 1; y: (parent.height - height) / 2
                                implicitWidth: 19; implicitHeight: 19; radius: 6
                                color: parent.checked ? card.progressTone : card.inset
                                border.color: parent.visualFocus ? card.paletteTokens.focus : card.paletteTokens.roleBorder.progress
                                border.width: parent.visualFocus ? 2 : 1
                                Text { anchors.centerIn: parent; text: "✓"; visible: parent.parent.checked; color: card.paletteTokens.roleText.progress; font.bold: true }
                            }
                            contentItem: Text {
                                leftPadding: parent.indicator.width + 10
                                text: parent.text; color: parent.checked ? card.paletteTokens.roleLabel.progress : card.ink
                                wrapMode: Text.WordWrap; verticalAlignment: Text.AlignVCenter; font.family: card.bodyFont; font.pixelSize: 14
                            }
                        }
                    }
                }
            }
        }
    }
}
