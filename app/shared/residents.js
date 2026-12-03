// GameCube profiles for the villagers currently in Isamelia.
const profiles = {
    Bob: ["Lazy cat", "K.K. Ragtime"],
    Coco: ["Normal rabbit", "No house music"],
    Goose: ["Jock chicken", "K.K. Country"],
    Olive: ["Normal bear cub", "Only Me"],
    Snooty: ["Snooty anteater", "No house music"],
    Twiggy: ["Peppy bird", "K.K. Calypso"]
}
function residentDetail(name) {
    const profile = profiles[name]
    if (!Array.isArray(profile)) return ""
    return profile[0] + " · " + (profile[1] === "No house music" ? profile[1] : "Plays " + profile[1] + " at home")
}
