const content = document.querySelector("section")
const manual = new Set(JSON.parse(sessionStorage.getItem("previewChecks") || JSON.stringify(established)))
let state = {}, checked = new Set(visibleCompletion([...manual], {}))
function mergeChecks(){
    const flags = state.flags || {}
    checked = new Set(visibleCompletion([...manual], flags))
}
const expanded = new Set(["Settle in"])
let showCompleted = false
const groupComplete = items => items.every(([id]) => checked.has(id))
let browsingDate = null, month, page = "day"
let seasonExpanded = true
let seasonTopic = "Fish", seasonQuery = ""
function element(tag, parent, text = "") {
    const node = document.createElement(tag)
    node.textContent = text
    parent.append(node)
    return node
}
function button(parent, title, action, wide = false) {
    const node = element("button", parent, title)
    node.onclick = () => { action(); render() }
    node.classList.toggle("wide", wide)
    return node
}
function row() {
    const node = element("div", content)
    node.className = "row"
    return node
}
function dayView() {
    const date = browsingDate || savedGameDate(state)
    if (!date) {
        element("article", content, "Save your game to load the town calendar.").className = "event"
        return
    }
    for (const reminder of dailyAgenda(date,state)) {
        element("article",content,reminder).className = "event"
    }
    const bar = row()
    button(bar,"←",()=>browsingDate=shifted(date,-1))
    button(bar,date.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"}),()=>{
        month=new Date(date.getFullYear(),date.getMonth(),1,12)
        page="month"
    },true).setAttribute("aria-label","Open month calendar")
    button(bar,"→",()=>browsingDate=shifted(date,1))
}
function monthView() {
    const date = browsingDate || savedGameDate(state)
    const actions = row()
    actions.classList.add("month-actions")
    button(actions, "← Back", () => page = "day").className = "text-action"
    button(actions, "Jump to today", () => { browsingDate = null; page = "day" }).className = "text-action"
    const bar=row()
    button(bar,"‹",()=>month.setMonth(month.getMonth()-1))
    element("strong",bar,month.toLocaleDateString("en-US",{month:"long",year:"numeric"})).style="flex:1;text-align:center;align-self:center"
    button(bar,"›",()=>month.setMonth(month.getMonth()+1))
    const grid=element("div",content)
    grid.className="grid"
    for(const label of ["Su","Mo","Tu","We","Th","Fr","Sa"]) element("span",grid,label)
    for(let i=0;i<month.getDay();i++) element("span",grid)
    for(let d=1;d<=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();d++){
        const candidate=shifted(month,d-1)
        button(grid,d,()=>{browsingDate=candidate;page="day"}).classList.toggle("active",candidate.toDateString()===date.toDateString())
    }
}
const total = visibleGoalIds.length
function updateCount() { progressTab.textContent="Progress   "+checked.size+"/"+total }
function goalsView() {
    element("small",content,state.saved ? "Card A · "+state.town+" · saved "+state.saved : "Card A unavailable")
    const meter=element("progress",content)
    meter.max=total; meter.value=checked.size
    if (visibleGroups.some(([, items]) => groupComplete(items))) {
        button(content, showCompleted ? "Hide completed sections" : "Show completed sections",
            () => showCompleted = !showCompleted).className = "text-action"
    }
    for(const [name,items] of visibleGroups){
        if (groupComplete(items) && !showCompleted) continue
        const group=element("details",content)
        group.open=expanded.has(name)
        group.ontoggle=()=>group.open?expanded.add(name):expanded.delete(name)
        const heading=element("summary",group)
        const count=()=>heading.textContent=name+"   "+items.filter(([id])=>checked.has(id)).length+"/"+items.length
        count()
        for(const [id,title] of items){
            const label=element("label",group)
            const input=element("input",label)
            input.type="checkbox";input.checked=checked.has(id)
            input.disabled=id in (state.flags || {})
            label.append(title)
            input.onchange=()=>{
                input.checked?manual.add(id):manual.delete(id)
                mergeChecks()
                sessionStorage.setItem("previewChecks",JSON.stringify([...manual]))
                if (groupComplete(items)) {
                    expanded.delete(name)
                    const scroll = content.scrollTop
                    render()
                    content.scrollTop = scroll
                } else {
                    meter.value=checked.size;count();updateCount()
                }
            }
        }
    }
}
function seasonView() {
    const season = seasonGuide(savedGameDate(state), critters, state.flags || {}, state.hometownDay)
    element("h2", content, season?.name || "Season").className = "season-name"
    if (!season) {
        element("p", content, "Save your game to load the seasonal guide.")
        return
    }
    element("p", content, season.date + " · GameCube date").className = "season-date"
    element("h3", content, "Last chance · ending in the next 14 days").className = "season-heading"
    const due = season.lastChance
    const deadlines = element("div", content)
    deadlines.className = "last-chance-list"
    if (!due.length) element("p", deadlines, seasonQuery ? "No matching deadline." : "Nothing ends in the next 14 days.")
    seasonEntries(deadlines, due)
    const guide = element("details", content)
    guide.className = "season-guide"
    guide.open = seasonExpanded
    guide.ontoggle = () => { seasonExpanded = guide.open }
    element("summary", guide, "Season guide · " + (seasonExpanded ? "hide" : "browse"))
    const body = element("div", guide)
    body.className = "season-guide-body"
    const search = element("input", body)
    search.type = "search"
    search.className = "season-search"
    search.placeholder = "Search by name"
    search.setAttribute("aria-label", "Search seasonal entries by name")
    search.value = seasonQuery
    const topics = element("div", body)
    topics.className = "season-topics"
    const topicNames = [["Fish", "Fish"], ["Bugs", "Bugs"], ["Events", "Events & Activities"], ["Rewards", "Seasonal Rewards/Collections"]]
    const topicButtons = []
    for (const [key, label] of topicNames) {
        const choice = element("button", topics, key)
        choice.type = "button"
        choice.setAttribute("aria-label", label)
        choice.setAttribute("aria-pressed", String(seasonTopic === key))
        topicButtons.push([key, choice])
        choice.onclick = () => {
            seasonTopic = key
            topicButtons.forEach(([item, node]) => node.setAttribute("aria-pressed", String(item === key)))
            renderSeasonResults(results, season)
        }
    }
    const results = element("div", body)
    search.oninput = () => {
        seasonQuery = search.value
        renderSeasonResults(results, season)
    }
    renderSeasonResults(results, season)
}
function seasonEntries(parent, rows) {
    for (const entry of rows) {
        const article = element("article", parent)
        article.className = "season-entry"
        article.dataset.kind = entry.kind || ""
        element("strong", article, entry.name)
        element("span", article, entry.seasonLabel || entry.kind || "Seasonal").className = "season-tag"
        if (entry.donation) element("span", article, entry.donation).className = "season-tag"
        element("div", article, entry.window).className = "season-window"
        if (entry.detail) element("div", article, entry.detail).className = "season-detail"
    }
}
function renderSeasonResults(parent, season) {
    parent.replaceChildren()
    const query = seasonQuery.trim().toLowerCase()
    const filter = rows => rows.filter(entry => !query || entry.name.toLowerCase().includes(query))
    if (seasonTopic === "Fish" || seasonTopic === "Bugs") {
        const group = seasonTopic === "Fish" ? season.fish : season.bugs
        const exclusive = filter(group.exclusive)
        const shared = filter(group.shared)
        if (exclusive.length) {
            element("h4", parent, "Only in this season").className = "season-subhead"
            seasonEntries(parent, exclusive)
        }
        if (shared.length) {
            element("h4", parent, "Also available in other seasons").className = "season-subhead"
            seasonEntries(parent, shared)
        }
        if (!exclusive.length && !shared.length) element("p", parent, "No matching species.")
    } else {
        const rows = filter(seasonTopic === "Events" ? season.events : season.rewards)
        if (rows.length) seasonEntries(parent, rows)
        else element("p", parent, "No matching entries.")
    }
}
function residentsView(){
    element("strong",content,state.saved ? "Town villagers · "+(state.roster || []).length : "Card A unavailable")
    for(const villager of state.roster || []){
        const box = element("div",content)
        box.className="resident"
        element("strong",box,villager.name+(villager.acre ? "   ·   "+villager.acre : ""))
        const detail = residentDetail(villager.name)
        if (detail) element("div",box,detail)
    }
}
function render(){
    content.replaceChildren()
    content.scrollTop=0
    calendar.classList.toggle("active",page==="day" || page==="month")
    progressTab.classList.toggle("active",page==="progress")
    seasonTab.classList.toggle("active",page==="season")
    residentsTab.classList.toggle("active",page==="residents")
    for (const [id, active] of [["calendar",page==="day" || page==="month"],["progressTab",page==="progress"],["seasonTab",page==="season"],["residentsTab",page==="residents"]])
        document.querySelector("#"+id).setAttribute("aria-pressed",String(active))
    document.querySelector("#town-name").textContent = state.town || "Town Journal"
    document.querySelector("#town-subtitle").hidden = !state.town
    character.textContent=(state.characters || []).join(" · ")
    updateCount()
    if(page==="progress") goalsView()
    else if(page==="season") seasonView()
    else if(page==="residents") residentsView()
    else if(page==="month") monthView()
    else dayView()
}
calendar.onclick=()=>{page="day";render()}
progressTab.onclick=()=>{page="progress";render()}
seasonTab.onclick=()=>{page="season";render()}
residentsTab.onclick=()=>{page="residents";render()}
render()

async function refreshCard(){
    let next
    try {
        const response = await fetch("../card-preview.json",{cache:"no-store"})
        if (!response.ok) return
        next = await response.json()
    } catch { return }
    if (!savedGameDate(next)) return
    if(JSON.stringify(state) !== JSON.stringify(next)){
        const formerlyComplete = new Set(visibleGroups.filter(([, items]) => groupComplete(items)).map(([name]) => name))
        state=next
        mergeChecks()
        for (const [name, items] of visibleGroups) {
            if (groupComplete(items) && !formerlyComplete.has(name)) expanded.delete(name)
        }
        const scroll = content.scrollTop
        render()
        content.scrollTop = scroll
    }
}
async function watchCard() {
    try {
        await refreshCard()
    } finally {
        setTimeout(watchCard, 1000)
    }
}
watchCard()

const journal = document.querySelector("main")
const paletteToggle = document.querySelector("#palette-toggle")
const palettePicker = document.querySelector("#palette-picker")
const rootStyle = document.documentElement.style
const paletteVariables = {
    "--canvas": "canvas", "--paper": "paper", "--inset": "surface", "--ink": "ink", "--muted": "muted",
    "--accent": "accent", "--accent-ink": "accentInk", "--accent-label": "accentLabel", "--cover": "cover",
    "--header-text": "headerText", "--line": "border", "--focus": "focus", "--selection": "selection", "--hover": "hover",
    "--calendar": "roles.calendar", "--progress": "roles.progress", "--season": "roles.season", "--residents": "roles.residents",
    "--calendar-ink": "roleText.calendar", "--progress-ink": "roleText.progress", "--season-ink": "roleText.season", "--residents-ink": "roleText.residents",
    "--calendar-label": "roleLabel.calendar", "--progress-label": "roleLabel.progress", "--season-label": "roleLabel.season", "--residents-label": "roleLabel.residents",
    "--calendar-border": "roleBorder.calendar", "--progress-border": "roleBorder.progress", "--season-border": "roleBorder.season", "--residents-border": "roleBorder.residents"
}
function systemPalette() {
    const computed = getComputedStyle(document.documentElement)
    const value = name => computed.getPropertyValue(name).trim()
    return {
        window_bg_color: value("--system-paper"), card_bg_color: value("--system-inset"),
        window_fg_color: value("--system-ink"), accent_bg_color: value("--system-accent"),
        accent_fg_color: value("--system-cover")
    }
}
function tokenValue(tokens, path) {
    return path.split(".").reduce((value, part) => value[part], tokens)
}
function applyPalette(option) {
    const tokens = paletteTokens(option.name, systemPalette())
    for (const [variable, path] of Object.entries(paletteVariables)) rootStyle.setProperty(variable, tokenValue(tokens, path))
    sessionStorage.setItem("journalPalette", option.name)
    paletteToggle.title = "Colors · " + option.name
    paletteToggle.setAttribute("aria-label", paletteToggle.title)
    for (const item of palettePicker.children) item.classList.toggle("active", item.dataset.palette === option.name)
}
function showPalette(show) {
    palettePicker.classList.toggle("open", show)
    palettePicker.inert = !show
    paletteToggle.setAttribute("aria-expanded", String(show))
}
for (const option of palettes) {
    const choice = element("button", palettePicker)
    choice.dataset.palette = option.name
    const swatch = element("span", choice)
    swatch.className = "swatch"
    swatch.style.setProperty("--swatch", paletteTokens(option.name, systemPalette()).accent)
    choice.append(option.name)
    choice.onclick = () => {
        applyPalette(option)
        showPalette(false)
        paletteToggle.focus()
    }
}
paletteToggle.onclick = () => showPalette(palettePicker.inert)
document.addEventListener("pointerdown", event => {
    if (!event.target.closest("#palette-toggle, #palette-picker")) showPalette(false)
})
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !palettePicker.inert) {
        showPalette(false)
        paletteToggle.focus()
    }
})
applyPalette(palettes.find(option => option.name === sessionStorage.getItem("journalPalette")) || palettes[0])
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if ((sessionStorage.getItem("journalPalette") || "System") === "System") applyPalette(palettes[0])
})

const motionButtons = document.querySelector("#motion-directions")
const speedPicker = document.querySelector("#motion-speed")
let motionDirection = directions.find(option => option.name === localStorage.getItem("townJournalDirection")) || directions.find(option => option.name === wallpaper.defaultDirection)
for (const option of directions) {
    const choice = element("button", motionButtons, option.symbol)
    choice.dataset.direction = option.name
    choice.setAttribute("aria-label", "Wallpaper " + option.name.toLowerCase())
    choice.onclick = () => {
        motionDirection = option
        applyMotion()
    }
}
for (const option of speeds) element("option", speedPicker, option.name)
speedPicker.value = speeds.find(option => option.name === localStorage.getItem("townJournalSpeed"))?.name || wallpaper.defaultSpeed
function applyMotion() {
    const speed = speeds.find(option => option.name === speedPicker.value)
    const { name, x, y } = motionDirection
    journal.style.setProperty("--wallpaper-tile-size", wallpaper.tileSize + "px")
    journal.style.setProperty("--drift-x", x * wallpaper.tileSize + "px")
    journal.style.setProperty("--drift-y", y * wallpaper.tileSize + "px")
    const axisSpeed = (speed.pixelsPerSecond || 1) / Math.hypot(x, y)
    journal.style.setProperty("--drift-duration", wallpaper.tileSize / axisSpeed + "s")
    journal.style.setProperty("--drift-state", speed.pixelsPerSecond ? "running" : "paused")
    for (const choice of motionButtons.children) {
        const selected = choice.dataset.direction === name
        choice.classList.toggle("active", selected)
        choice.setAttribute("aria-pressed", String(selected))
    }
    localStorage.setItem("townJournalDirection", name)
    localStorage.setItem("townJournalSpeed", speed.name)
}
speedPicker.onchange = applyMotion
applyMotion()
