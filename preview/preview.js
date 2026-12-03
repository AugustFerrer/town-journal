const content = document.querySelector("section")
const manual = new Set(JSON.parse(sessionStorage.getItem("previewChecks") || JSON.stringify(established)))
let state = {}, checked = new Set(manual)
function mergeChecks(){
    const flags = state.flags || {}
    checked = new Set([...Array.from(manual).filter(id=>!(id in flags)), ...Object.keys(flags).filter(id=>flags[id])])
}
const expanded = new Set(["Settle in"])
let date = new Date(), month, page = "day"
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
    for (const reminder of dailyAgenda(date,state)) {
        element("article",content,reminder).className = "event"
    }
    const bar = row()
    button(bar,"←",()=>date=shifted(date,-1))
    button(bar,date.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"}),()=>{
        month=new Date(date.getFullYear(),date.getMonth(),1,12)
        page="month"
    },true).setAttribute("aria-label","Open month calendar")
    button(bar,"→",()=>date=shifted(date,1))
}
function monthView() {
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
        button(grid,d,()=>{date=candidate;page="day"}).classList.toggle("active",candidate.toDateString()===date.toDateString())
    }
    const footer=row()
    button(footer,"Today",()=>{date=new Date();page="day"})
    button(footer,"Back",()=>page="day")
}
const total=groups.reduce((sum,[,items])=>sum+items.length,0)
function updateCount() { progressTab.textContent="Progress   "+checked.size+"/"+total }
function goalsView() {
    element("small",content,state.saved ? "Card A · "+state.town+" · saved "+state.saved : "Card A unavailable")
    const meter=element("progress",content)
    meter.max=total; meter.value=checked.size
    for(const [name,items] of groups){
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
                meter.value=checked.size;count();updateCount()
            }
        }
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
    residentsTab.classList.toggle("active",page==="residents")
    character.textContent=(state.characters || []).join(" · ")
    updateCount()
    if(page==="progress") goalsView()
    else if(page==="residents") residentsView()
    else if(page==="month") monthView()
    else dayView()
}
calendar.onclick=()=>{page="day";render()}
progressTab.onclick=()=>{page="progress";render()}
residentsTab.onclick=()=>{page="residents";render()}
render()

async function refreshCard(){
    let next
    try {
        const response = await fetch("../card-preview.json",{cache:"no-store"})
        next = await response.json()
    } catch { next = {error:"Card A unavailable"} }
    if(JSON.stringify(state) !== JSON.stringify(next)){
        state=next
        mergeChecks()
        render()
    }
}
refreshCard()
setInterval(refreshCard,15000)

const journal = document.querySelector("main")
for (const [id, property, storageKey] of [
    ["font-preview", "--title-font", "journalPreviewFont"],
    ["body-font-preview", "--body-font", "journalPreviewBodyFont"]
]) {
    const picker = document.getElementById(id)
    picker.value = sessionStorage.getItem(storageKey) || (id === "font-preview" ? "Bree Serif" : "Cantarell")
    const apply = () => {
        journal.style.setProperty(property, picker.value)
        sessionStorage.setItem(storageKey, picker.value)
    }
    picker.addEventListener("change", apply)
    apply()
}

const paletteToggle = document.querySelector("#palette-toggle")
const palettePicker = document.querySelector("#palette-picker")
const paletteVariables = ["--paper", "--inset", "--ink", "--accent", "--cover"]
function applyPalette(option) {
    paletteVariables.forEach((variable, index) => {
        if (option.colors) journal.style.setProperty(variable, option.colors[index])
        else journal.style.removeProperty(variable)
    })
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
    swatch.style.setProperty("--swatch", option.colors ? option.colors[3] : "#debdd6")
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

const motionButtons = document.querySelector("#motion-directions")
const speedPicker = document.querySelector("#motion-speed")
let motionDirection = directions.find(option => option.name === localStorage.getItem("townJournalDirection")) || directions[0]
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
speedPicker.value = speeds.find(option => option.name === localStorage.getItem("townJournalSpeed"))?.name || "Normal"
function applyMotion() {
    const speed = speeds.find(option => option.name === speedPicker.value)
    const { name, x, y } = motionDirection
    journal.style.setProperty("--drift-x", x * 780 + "px")
    journal.style.setProperty("--drift-y", y * 438.75 + "px")
    journal.style.setProperty("--drift-duration", (x ? 780 : 438.75) / (speed.pixelsPerSecond || 1) + "s")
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
