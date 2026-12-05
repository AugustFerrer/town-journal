// Shared palette definitions and accessible semantic colors for the widget and preview.
const palettes = [
    { name: "System", colors: null },
    { name: "Moss", colors: ["#19241c", "#243328", "#e7f0de", "#b8d6a2", "#35513b"] },
    { name: "Berry", colors: ["#291d2a", "#39283a", "#f9e5f4", "#edb9db", "#643851"] },
    { name: "Lagoon", colors: ["#16252e", "#203641", "#e0f2f8", "#a5d7e8", "#274a5c"] },
    { name: "Honey", colors: ["#292119", "#3a2d21", "#f8ead1", "#f1cf8d", "#62482a"] },
    { name: "Lilac", colors: ["#221e36", "#302849", "#f0e8ff", "#d0bcfa", "#4a3b6a"] },
    { name: "Peach", colors: ["#30211e", "#412d28", "#ffefe7", "#ffc5a6", "#684336"] },
    { name: "Mint", colors: ["#152922", "#203c32", "#e5fbef", "#a8e7cb", "#295648"] },
    { name: "Sky", colors: ["#1b2438", "#272f49", "#ebf1ff", "#b9d2fc", "#3b5078"] },
    { name: "Coral", colors: ["#331d25", "#442936", "#ffebef", "#ffadbb", "#6f3e4f"] },
    { name: "Slate", colors: ["#20242b", "#2c3440", "#ebf0f6", "#ccd9eb", "#404b5d"] },
    { name: "Maple", colors: ["#2b2119", "#423023", "#fcf0df", "#f3b781", "#683d29"] }
]

const semanticSeeds = {
    calendar: "#f4ca63",
    progress: "#8ed078",
    season: "#f09a5a",
    residents: "#83c9e5"
}

function rgb(value, fallback) {
    const match = String(value || fallback || "#000000").match(/^#?([0-9a-f]{6})$/i)
    if (!match) return [0, 0, 0]
    return [0, 2, 4].map(index => parseInt(match[1].slice(index, index + 2), 16))
}

function hex(channels) {
    return "#" + channels.map(value => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, "0")).join("")
}

function mix(first, second, amount) {
    const a = rgb(first)
    const b = rgb(second)
    return hex(a.map((value, index) => value + (b[index] - value) * amount))
}

function luminance(value) {
    const channels = rgb(value).map(channel => channel / 255).map(channel => channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4))
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
}

function contrast(first, second) {
    const light = Math.max(luminance(first), luminance(second))
    const dark = Math.min(luminance(first), luminance(second))
    return (light + 0.05) / (dark + 0.05)
}

function minimumContrast(value, backgrounds, minimum) {
    const adequate = candidate => backgrounds.every(background => contrast(candidate, background) >= minimum)
    if (adequate(value)) return value
    const dark = "#172019"
    const light = "#fff9ed"
    const floor = candidate => Math.min(...backgrounds.map(background => contrast(candidate, background)))
    const target = floor(dark) >= floor(light) ? dark : light
    for (let step = 1; step <= 100; step++) {
        const candidate = mix(value, target, step / 100)
        if (adequate(candidate)) return candidate
    }
    return target
}

function contrastInk(background) {
    const dark = "#172019"
    const light = "#fff9ed"
    return contrast(dark, background) >= contrast(light, background) ? dark : light
}

function paletteTokens(name, systemColors) {
    const option = palettes.find(entry => entry.name === name) || palettes[0]
    let paper, surface, ink, accent, cover
    if (option.colors) {
        ;[paper, surface, ink, accent, cover] = option.colors
    } else {
        const system = systemColors || {}
        paper = system.window_bg_color || "#1f171d"
        surface = system.card_bg_color || system.view_bg_color || "#30252e"
        ink = system.window_fg_color || "#f4e0ed"
        accent = system.accent_bg_color || system.accent_color || "#debdd6"
        cover = system.accent_fg_color || contrastInk(accent)
    }

    ink = minimumContrast(ink, [paper, surface], 4.5)
    const muted = minimumContrast(mix(ink, paper, 0.28), [paper, surface], 4.5)
    const roles = {}
    const roleText = {}
    const roleLabel = {}
    const roleBorder = {}
    for (const key of Object.keys(semanticSeeds)) {
        const tone = minimumContrast(mix(semanticSeeds[key], accent, 0.18), [paper, surface], 3)
        roles[key] = tone
        roleText[key] = contrastInk(tone)
        roleLabel[key] = minimumContrast(tone, [paper, surface], 4.5)
        roleBorder[key] = minimumContrast(tone, [surface], 3)
    }
    const hover = minimumContrast(mix(surface, accent, 0.10), [ink], 4.5)
    const accentInk = contrastInk(accent)
    const accentLabel = minimumContrast(accent, [paper, surface], 4.5)
    const headerText = contrast(accent, cover) >= 4.5 ? accent : minimumContrast(accent, [cover], 4.5)
    const focus = minimumContrast(accent, [paper, surface], 3)
    const border = minimumContrast(mix(paper, ink, luminance(paper) < 0.42 ? 0.32 : 0.23), [surface], 1.6)
    const error = minimumContrast(mix("#d95c58", accent, 0.16), [paper, surface], 3)

    return {
        paper: paper,
        canvas: mix(paper, surface, 0.5),
        surface: surface,
        inset: surface,
        ink: ink,
        muted: muted,
        accent: accent,
        accentInk: accentInk,
        accentLabel: accentLabel,
        accentLabel: accentLabel,
        cover: cover,
        headerText: headerText,
        border: border,
        focus: focus,
        hover: hover,
        selection: accent,
        roles: roles,
        roleText: roleText,
        roleLabel: roleLabel,
        roleBorder: roleBorder,
        success: roles.progress,
        warning: roles.season,
        error: error,
        info: roles.residents
    }
}
