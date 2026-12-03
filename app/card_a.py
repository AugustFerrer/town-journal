"""Read Nookery's US GCI. Only the small journal summary is published."""
import datetime as dt
import fcntl
import json
import os
from pathlib import Path
import struct
import tempfile
import sys

DATA = Path(__file__).resolve().parent / "shared"
CARD = Path(os.environ.get("XDG_DATA_HOME", Path.home()/".local/share")) / "Nookery/save/card_a/DobutsunomoriP_MURA.gci"
BACKUPS = Path.home()/"Documents/Stuff/Backups/Nookery/Isamelia Journal"
VILLAGERS = json.loads((DATA/"villager-names.json").read_text())
ORDER = json.loads((DATA/"donation-order.json").read_text())


def rtc(block, offset):
    sec, minute, hour, day, _, month, year = struct.unpack_from(">6BH", block, offset)
    return dt.datetime(year, month, day, hour, minute, sec)


def decode(raw):
    if len(raw) != 467008 or raw[:6] != b"GAFE01":
        raise ValueError("Invalid US town GCI")
    copies = []
    for start in (0x26040, 0x4c040):
        block = raw[start:start + 0x26000]
        if block[4:8] == b"GAFE" and sum(struct.unpack(">77824H", block)) % 65536 == 0:
            copies.append(block)
    if not copies:
        raise ValueError("No valid town copy")
    b = max(copies, key=lambda block: rtc(block, 10))
    flags = {}
    counts = {}
    for group, offset in [("Fossil donations", 0), ("Painting donations", 13),
                          ("Fish donations", 21), ("Insect donations", 42)]:
        for i, key in enumerate(ORDER[group]):
            donor = b[0x213a8 + offset + i//2] >> (4*(i%2)) & 15
            flags[key] = 1 <= donor <= 5
        counts[group] = sum(flags[key] for key in ORDER[group])
    flags["art"] = counts["Painting donations"] == 15
    flags["fossils"] = counts["Fossil donations"] == 25
    flags["museum"] = sum(counts.values()) == 120
    shop = b[0x20466]
    for level, key in enumerate(["go", "way", "emporium"], 1):
        flags[key] = shop >> 6 >= level
    flags["bridge"] = bool(b[0x213f2] & 128)
    flags["residents"] = b[0x18] >= 15
    players = [0x20 + i * 0x2440 for i in range(4) if b[0x20 + i * 0x2440 + 0x1086] == 1]
    characters = [b[player:player+8].decode("ascii", "replace").rstrip(" \0") for player in players]
    roster = []
    for slot in range(15):
        record = 0x17438 + slot * 0x988
        villager_id = struct.unpack_from(">H", b, record)[0]
        if villager_id:
            column, row = b[record+0x899:record+0x89b]
            acre = f"{'ABCDEF'[row-1]}-{column}" if 1 <= row <= 6 and 1 <= column <= 5 else ""
            roster.append({"name": VILLAGERS.get(str(villager_id), f"Villager {villager_id:04X}"), "acre": acre})
    roster.sort(key=lambda villager: villager["name"])
    loan = None
    if len(players) == 1:
        player = players[0]
        loan = struct.unpack_from(">I", b, player + 0x90)[0]
        flags["fish"] = bool(b[player + 0x1102] & 1)
        flags["bugs"] = bool(b[player + 0x1102] & 4)
    prices = {}
    try:
        sunday = rtc(b, 0x20490).date()
        if sunday.weekday() == 6:
            for i, price in enumerate(struct.unpack_from(">7H", b, 0x20480)):
                if 10 <= price <= 2000:
                    prices[(sunday + dt.timedelta(days=i)).isoformat()] = price
    except ValueError:
        pass
    return dict(flags=flags, characters=characters, roster=roster, loan=loan, prices=prices, residents=b[0x18], fossils=counts["Fossil donations"],
                saved=rtc(b, 10).date().isoformat(), renovating=bool(shop & 32),
                town=b[0x9120:0x9128].decode("ascii", "replace").strip())


def backup(raw, directory):
    decode(raw)
    directory.mkdir(exist_ok=True)
    fd = os.open(directory, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        slots = [directory/f"Card A - {i}.gci" for i in range(1, 4)]
        target = next((slot for slot in slots if not slot.exists()), None)
        if target is None:
            target = min(slots, key=lambda slot: slot.stat().st_mtime_ns)
        with tempfile.NamedTemporaryFile(dir=directory, delete=False) as stream:
            temporary = Path(stream.name)
            try:
                stream.write(raw)
                stream.flush()
                os.fsync(stream.fileno())
                os.replace(temporary, target)
                os.fsync(fd)
            finally:
                temporary.unlink(missing_ok=True)
        return target.name
    finally:
        os.close(fd)


if __name__ == "__main__" and sys.argv[1:] == ["--backup"]:
    try:
        filename = backup(CARD.read_bytes(), BACKUPS)
        print(json.dumps({"message": f"Saved {filename}"}))
    except (OSError, ValueError) as error:
        print(json.dumps({"message": f"Backup failed: {error.strerror if isinstance(error, OSError) else error}"}))
elif __name__ == "__main__":
    try:
        state = decode(CARD.read_bytes())
    except (OSError, ValueError):
        state = {"error": "Card A unavailable"}
    payload = json.dumps(state)
    # The local preview reads this derived file. Never publish the GCI.
    cache = Path.home()/".cache/isamelia-journal"
    cache.mkdir(parents=True, exist_ok=True)
    target = cache/"card.json"
    if not target.exists() or target.read_text() != payload:
        with tempfile.NamedTemporaryFile(mode="w", dir=cache, delete=False) as stream:
            stream.write(payload)
        os.replace(stream.name, target)
    print(payload)
