// North American GameCube outdoor seasons. Wildlife availability comes from the
// local GameCube fish and bug tables, not from later Animal Crossing editions.
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const harvestMoonDates = [[9,21],[9,10],[9,28],[9,18],[10,7],[9,26],[9,15],[10,4],[9,23],[9,12],
    [9,30],[9,19],[9,9],[9,28],[9,16],[10,5],[9,25],[9,14],[10,1],[9,20],
    [9,10],[9,29],[9,18],[10,7],[9,26],[9,15],[10,3],[9,22],[9,11]]

function dayShift(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12)
}

function seasonAt(date) {
    const year = date.getFullYear()
    const month = date.getMonth() + 1
    const day = date.getDate()
    if (month === 12 && day >= 10)
        return {name: "Winter", start: new Date(year, 11, 10, 12), end: new Date(year + 1, 1, 24, 12)}
    if (month === 1 || (month === 2 && day < 25))
        return {name: "Winter", start: new Date(year - 1, 11, 10, 12), end: new Date(year, 1, 24, 12)}
    if ((month === 2 && day >= 25) || month === 3 || month === 4 || (month === 5 && day <= 25))
        return {name: "Spring", start: new Date(year, 1, 25, 12), end: new Date(year, 4, 25, 12)}
    if ((month === 5 && day >= 26) || month === 6 || month === 7 || month === 8 || (month === 9 && day < 16))
        return {name: "Summer", start: new Date(year, 4, 26, 12), end: new Date(year, 8, 15, 12)}
    return {name: "Autumn", start: new Date(year, 8, 16, 12), end: new Date(year, 11, 9, 12)}
}

function shortDate(date) {
    return monthNames[date.getMonth()] + " " + date.getDate()
}

function windowLabel(start, end) {
    if (start.getTime() === end.getTime()) return shortDate(start) + ", " + start.getFullYear()
    if (start.getFullYear() === end.getFullYear())
        return shortDate(start) + " – " + shortDate(end) + ", " + end.getFullYear()
    return shortDate(start) + ", " + start.getFullYear() + " – " + shortDate(end) + ", " + end.getFullYear()
}

function lastWeekday(year, month, weekday) {
    const last = new Date(year, month, 0, 12)
    return dayShift(last, -((last.getDay() - weekday + 7) % 7))
}

function eventsForYear(year, hometownDay) {
    const date = (month, day) => new Date(year, month - 1, day, 12)
    const nth = (month, weekday, week) => {
        const first = date(month, 1)
        return date(month, 1 + (weekday - first.getDay() + 7) % 7 + (week - 1) * 7)
    }
    const harvest = nth(11, 4, 4)
    const lastCamp = date(8, 31)
    const campingEnd = lastCamp.getDay() === 6 ? lastCamp : lastWeekday(year, 8, 0)
    const elapsed = year - 1980
    const equinox = base => Math.trunc(Math.fround(base + Math.fround(0.242194 * elapsed))) - Math.trunc(elapsed / 4)
    const springFair = date(3, equinox(Math.fround(20.8431)))
    const fallFair = date(9, equinox(Math.fround(23.2488)))
    const moon = harvestMoonDates[year - 2002]
    const rows = [
        ["New Year’s Day", date(1, 1), date(1, 1), "6–11 AM · Meet Tortimer", "Diary"],
        ["Igloo activity", date(1, 2), date(2, 23), "10 AM–10 PM · Play a camper’s furniture minigame", ""],
        ["Groundhog Day", date(2, 2), date(2, 2), "7–9 AM · Resetti at the well. 9 AM–5 PM · Visit Tortimer", "Event gift"],
        ["Valentine’s Day", date(2, 14), date(2, 14), "Check your mailbox for a villager letter", "Letter gift"],
        ["Spring Sports Fair", springFair, springFair, "9 AM–5 PM · Gymnastics, races, ball toss and tug-of-war", "Spring medal"],
        ["April Fools’ Day", date(4, 1), date(4, 1), "10 AM–6 PM · Visit Tortimer at the wishing well", "Super Tortimer"],
        ["Cherry Blossom Festival", date(4, 5), date(4, 7), "10 AM–10 PM · Picnic as fruit trees bloom pink", "Pink tree model"],
        ["Nature Day", date(4, 22), date(4, 22), "10 AM–6 PM · Talk to Tortimer", "Tree model"],
        ["Spring Cleaning Day", date(5, 1), date(5, 1), "10 AM–6 PM · Talk to Tortimer", "Dump model"],
        ["Mother’s Day", nth(5, 0, 2), nth(5, 0, 2), "10 AM–6 PM · Talk to Tortimer", "Lovely phone"],
        ["Summer camping", nth(6, 6, 1), campingEnd, "Saturday 9 AM–Sunday 3 PM · Meet the visiting camper", "Summer camper furniture"],
        ["June Fishing Tourney", nth(6, 0, 1), lastWeekday(year, 6, 0), "Sundays, 6 AM–6 PM · Enter bass with Chip", "Fishing trophy"],
        ["Graduation Day", nth(6, 5, 2), nth(6, 5, 2), "10 AM–6 PM · Talk to Tortimer", "Tailor model"],
        ["Father’s Day", nth(6, 0, 3), nth(6, 0, 3), "10 AM–6 PM · Talk to Tortimer", "Locomotive model"],
        ["Fireworks Show", date(7, 4), date(7, 4), "7–9 PM · Meet Tortimer by the pond", "Bottle rocket"],
        ["Morning aerobics", date(7, 25), date(8, 31), "6–7 AM · Dry weather only · Join Copper at the wishing well", "Aerobics radio after 14 stamps"],
        ["Meteor Shower", date(8, 12), date(8, 12), "6–9 PM · Look for meteor reflections in the lake", "Telescope"],
        ["Founder’s Day", date(8, 21), date(8, 21), "10 AM–6 PM · Visit Tortimer", "Weed model"],
        ["Labor Day", nth(9, 1, 1), nth(9, 1, 1), "10 AM–6 PM · Visit Tortimer", "Shop model"],
        ["Fall Sports Fair", fallFair, fallFair, "9 AM–5 PM · Gymnastics, races, ball toss and tug-of-war", "Autumn medal"],
        ["Explorer’s Day", nth(10, 1, 2), nth(10, 1, 2), "10 AM–6 PM · Visit Tortimer", "Bottled ship"],
        ["Mushroom season", date(10, 15), date(10, 25), "Look around trees for mushrooms each morning", "Seasonal mushrooms"],
        ["Halloween", date(10, 31), date(10, 31), "From 6 PM · Find Jack and trade candy", "Spooky furniture"],
        ["Mayor’s Day", dayShift(nth(11, 1, 1), 1), dayShift(nth(11, 1, 1), 1), "10 AM–6 PM · Visit Tortimer", "Well model"],
        ["November Fishing Tourney", nth(11, 0, 1), lastWeekday(year, 11, 0), "Sundays, 6 AM–6 PM · Enter bass with Chip", "Fishing trophy"],
        ["Officer’s Day", date(11, 11), date(11, 11), "10 AM–6 PM · Visit Tortimer", "Police model"],
        ["Harvest Festival", harvest, harvest, "3–9 PM · Help Franklin at the wishing well", "Cornucopia and Harvest furniture"],
        ["Sale Day", dayShift(harvest, 1), dayShift(harvest, 1), "Nook’s Grab Bags · Redd guaranteed in town · 10 AM–6 PM · Tortimer", "Market model"],
        ["Snow Day", date(12, 1), date(12, 1), "10 AM–6 PM · Visit Tortimer", "Snowman furniture"],
        ["Toy Day", date(12, 23), date(12, 23), "10 AM–6 PM · Visit Tortimer", "Toy gift"],
        ["Jingle’s visit", date(12, 24), date(12, 24), "8 PM–midnight · Find Jingle around town", "Jingle furniture"],
        ["Snowman season", date(12, 25), new Date(year + 1, 1, 17, 12), "Build a balanced snowman", "Snowman furniture"]
    ]
    rows.push(["New Year’s Countdown", date(12, 31), date(12, 31), "From 11 PM · Gather by the pond with Tortimer", "Noisemaker"])
    if (moon) rows.push(["Harvest Moon Festival", date(moon[0], moon[1]), date(moon[0], moon[1]), "6–9 PM · Visit Tortimer", "Moon"])
    if (hometownDay >= 1 && hometownDay <= 31) {
        const hometown = date(7, hometownDay)
        rows.push(["Hometown Day", hometown, hometown, "10 AM–6 PM · Visit Tortimer", "Station model"])
    }
    return rows.map(row => ({
        name: row[0], start: row[1], end: row[2], detail: row[3],
        reward: row[4], kind: "Event"
    }))
}

function collectionWindows(year) {
    const date = (month, day) => new Date(year, month - 1, day, 12)
    const harvestMoon = harvestMoonDates[year - 2002]
    const rows = [
        ["Winter camper furniture", date(1, 2), date(2, 23), "Igloo minigames · 10 AM–10 PM"],
        ["Summer camper furniture", date(6, 1), lastWeekday(year, 8, 0), "Weekend tents · Saturday 9 AM–Sunday 3 PM"],
        ["Seasonal mushrooms", date(10, 15), date(10, 25), "Town trees · morning"]
    ]
    if (year >= 2002 && year <= 2030)
        rows.push(["Harvest Moon item", date(harvestMoon[0], harvestMoon[1]), date(harvestMoon[0], harvestMoon[1]), "Wishing well · 6–9 PM"])
    return rows.map(row => ({
        name: row[0], start: row[1], end: row[2], detail: row[3],
        reward: "", kind: "Collection"
    }))
}

function availabilityRanges(year, months) {
    const ranges = []
    const first = new Date(year - 1, 0, 1, 12)
    const last = new Date(year + 1, 11, 31, 12)
    let start = null
    let end = null
    for (let date = first; date <= last; date = new Date(date.getFullYear(), date.getMonth() + 1, 1, 12)) {
        const available = months.indexOf(date.getMonth() + 1) >= 0
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12)
        if (available && !start) start = date
        if (available) end = monthEnd
        if (!available && start) {
            ranges.push({start, end})
            start = null
        }
    }
    if (start) ranges.push({start, end})
    return ranges
}

function seasonsInRange(start, end) {
    const names = []
    for (let date = start; date <= end;) {
        const season = seasonAt(date)
        const name = season.name
        if (names.indexOf(name) < 0) names.push(name)
        date = dayShift(season.end, 1)
    }
    return names
}

function donationLabel(id, flags) {
    if (!(id in flags)) return ""
    return flags[id] ? "Museum · Donated" : "Museum · Not donated"
}

function creatureWindows(season, species, flags) {
    const rows = []
    for (const [id, name, kind, months, place, hours, weather] of species) {
        const yearRound = months.length === 12
        for (const range of availabilityRanges(season.start.getFullYear(), months)) {
            if (range.start > season.end || range.end < season.start) continue
            const names = seasonsInRange(range.start, range.end)
            const others = names.filter(name => name !== season.name)
            rows.push({
                name,
                kind,
                start: yearRound ? season.start : range.start,
                end: yearRound ? season.end : range.end,
                window: yearRound ? "Year-round" : windowLabel(range.start, range.end),
                detail: [place, hours, weather].filter(Boolean).join(" · "),
                donation: donationLabel(id, flags),
                grouping: others.length ? "shared" : "exclusive",
                seasonLabel: others.length ? "Also in " + others.join(", ") : "Only in " + season.name,
                yearRound
            })
        }
    }
    return rows
}

function isSeasonRecord(row, season) {
    return row.start <= season.end && row.end >= season.start
}

function seasonGuide(date, species, flags, hometownDay) {
    if (!date) return null
    const season = seasonAt(date)
    const soon = dayShift(date, 14)
    const years = [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]
    let events = []
    let collections = []
    for (const year of years) {
        events = events.concat(eventsForYear(year, hometownDay))
        collections = collections.concat(collectionWindows(year))
    }
    const eventRows = events.filter(row => isSeasonRecord(row, season) && row.end >= date)
    const collectionRows = collections.filter(row => isSeasonRecord(row, season) && row.end >= date)
    const creatures = creatureWindows(season, species, flags).filter(row => row.end >= date)
    const fish = creatures.filter(row => row.kind === "Fish")
    const bugs = creatures.filter(row => row.kind === "Insect")
    const rewards = eventRows.filter(row => !!row.reward).map(row => ({
        name: row.reward, start: row.start, end: row.end, detail: row.name + " · " + row.detail,
        window: windowLabel(row.start, row.end), kind: "Reward"
    })).concat(collectionRows)
    const candidates = eventRows.concat(collectionRows, creatures)
    const lastChance = candidates.filter(row => !row.yearRound && date <= row.end && row.end <= soon)
        .sort((a, b) => a.end - b.end || a.name.localeCompare(b.name))
        .map(row => Object.assign({}, row, {window: windowLabel(row.start, row.end)}))
    const format = rows => rows.sort((a, b) => a.end - b.end || a.name.localeCompare(b.name))
        .map(row => Object.assign({}, row, {window: row.window || windowLabel(row.start, row.end)}))
    return {
        name: season.name,
        date: shortDate(date) + ", " + date.getFullYear(),
        start: season.start,
        end: season.end,
        lastChance,
        fish: {
            exclusive: format(fish.filter(row => row.grouping === "exclusive")),
            shared: format(fish.filter(row => row.grouping === "shared"))
        },
        bugs: {
            exclusive: format(bugs.filter(row => row.grouping === "exclusive")),
            shared: format(bugs.filter(row => row.grouping === "shared"))
        },
        events: format(eventRows),
        rewards: format(rewards),
        guide: format(fish).concat(format(bugs), format(eventRows), format(rewards))
    }
}
