// North American GameCube edition. Dates use local civil time.
const holidays = {
    101: "New Year’s Day • Pick up a diary from Tortimer.",
    202: "Groundhog Day • Gather at the wishing well.",
    214: "Valentine’s Day • Check your mailbox.",
    401: "April Fools’ Day • Ask Tortimer for his prank gift.",
    422: "Nature Day • Visit Tortimer for a tree model.",
    501: "Spring Cleaning Day • Stop by the wishing well.",
    704: "Fireworks Show • Watch the pond after dark.",
    812: "Meteor Shower • Watch the reflections in the lake.",
    821: "Founder’s Day • Hear Tortimer’s town history.",
    1031: "Halloween • Bring candy and look for Jack tonight.",
    1111: "Officer’s Day • Collect the police model from Tortimer.",
    1201: "Snow Day • Visit Tortimer at the well.",
    1223: "Toy Day • Collect a present from Tortimer.",
    1224: "Jingle’s visit • Look for him around town tonight.",
    1231: "Countdown • Celebrate by the pond before midnight."
}

function shifted(date, offset) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12)
}

function events(date) {
    const month = date.getMonth() + 1
    const day = date.getDate()
    const weekday = date.getDay()
    const week = Math.ceil(day / 7)
    const key = month * 100 + day
    const rows = []
    if (holidays[key]) rows.push(holidays[key])
    if (key >= 405 && key <= 407) rows.push("Cherry Blossom Festival • Join the picnic at the well.")
    if (key >= 725 && key <= 831) rows.push("Morning aerobics • Stretch with Copper at the well, 6–7 AM.")
    if (key >= 1015 && key <= 1025) rows.push("Mushroom season • Search beneath trees early today.")
    if (month === 5 && weekday === 0 && week === 2) rows.push("Mother’s Day • Find Tortimer for a lovely phone.")
    if (month === 6 && weekday === 5 && week === 2) rows.push("Graduation Day • Visit Tortimer for a tailor model.")
    if (month === 6 && weekday === 0 && week === 3) rows.push("Father’s Day • Visit Tortimer for a locomotive model.")
    if ((month === 6 || month === 11) && weekday === 0) rows.push("Fishing Tourney • Bring your biggest bass to Chip.")
    if (month === 9 && weekday === 1 && week === 1) rows.push("Labor Day • Visit Tortimer for a shop model.")
    if (month === 10 && weekday === 1 && week === 2) rows.push("Explorer’s Day • Collect a bottled ship from Tortimer.")
    if (month === 11 && weekday === 2 && day >= 2 && day <= 8) rows.push("Mayor’s Day • Meet Tortimer at the wishing well.")
    if (month === 11 && weekday === 4 && week === 4) rows.push("Harvest Festival • Look for Franklin around town.")
    if (month === 11 && weekday === 5 && day >= 23 && day <= 29) rows.push("Sale Day • Browse the grab bags at Nook’s.")
    if (shifted(date, 1).getDate() === 1) rows.push("Raffle day • Bring this month’s tickets to Nook’s upgraded shop.")
    if (weekday === 6) rows.push("K.K. Slider · Train station, 8 PM–midnight")
    if (weekday === 0) rows.push("Joan · Turnips, 6 AM–noon")
    return rows
}

function clockLabel(hour) {
    if (hour === 0) return "midnight"
    if (hour === 12) return "noon"
    return (hour % 12) + (hour < 12 ? " AM" : " PM")
}

function dailyAgenda(date, state) {
    const rows = events(date).map(event => event.split(" • ")[0])
    const stamp = [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-")
    if (date.getMonth() === 6 && date.getDate() === state.hometownDay) rows.push("Hometown Day · Wishing well, 10 AM–6 PM")
    const closed = state.saved === stamp && state.renovating
    if (closed) rows.unshift("Nook’s is closed for renovations")

    const visit = state.specialEvent
    const visiting = visit && visit.start <= stamp && stamp <= visit.end
    if (visiting && !(closed && visit.name === "Nook’s sale")) {
        const hours = stamp === visit.start && stamp === visit.end
            ? clockLabel(visit.startHour) + "–" + clockLabel(visit.closeHour)
            : stamp === visit.start
                ? "from " + clockLabel(visit.startHour)
                : "until " + clockLabel(visit.closeHour)
        rows.push(visit.name + " · " + visit.activity + ", " + hours)
    }

    const weekday = date.getDay()
    if (weekday === 1 || weekday === 4) rows.push("Dump cleared at 6 AM")
    if (weekday === 0 || weekday === 3) rows.push("Dump pickup tomorrow · 6 AM")
    if (!visiting && rows.length === 0) rows.push("Ask Copper at the police station about visitors")
    return rows
}

function savedGameDate(state) {
    if (!state || !state.saved || !/^\d{4}-\d{2}-\d{2}$/.test(state.saved)) return null
    const [year, month, day] = state.saved.split("-").map(Number)
    return new Date(year, month - 1, day, 12)
}
