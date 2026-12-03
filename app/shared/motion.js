const wallpaper = { tileSize: 102, defaultDirection: "Up left", defaultSpeed: "Very fast" }

const directions = [
    { name: "Left", symbol: "←", x: -1, y: 0 },
    { name: "Up", symbol: "↑", x: 0, y: -1 },
    { name: "Down", symbol: "↓", x: 0, y: 1 },
    { name: "Right", symbol: "→", x: 1, y: 0 },
    { name: "Up left", symbol: "↖", x: -1, y: -1 },
    { name: "Up right", symbol: "↗", x: 1, y: -1 },
    { name: "Down left", symbol: "↙", x: -1, y: 1 },
    { name: "Down right", symbol: "↘", x: 1, y: 1 }
]
const speeds = [
    { name: "Off", pixelsPerSecond: 0 },
    { name: "Very slow", pixelsPerSecond: 1.5 },
    { name: "Slow", pixelsPerSecond: 3 },
    { name: "Gentle", pixelsPerSecond: 5 },
    { name: "Normal", pixelsPerSecond: 7 },
    { name: "Brisk", pixelsPerSecond: 11 },
    { name: "Fast", pixelsPerSecond: 16 },
    { name: "Very fast", pixelsPerSecond: 24 }
]
