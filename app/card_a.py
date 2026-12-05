"""Read Nookery's US GCI. Only the small journal summary is published."""
import ctypes
import datetime as dt
import fcntl
import json
import os
from pathlib import Path
import select
import struct
import tempfile
import time
import sys

DATA = Path(__file__).resolve().parent / "shared"
CARD = Path(os.environ.get("XDG_DATA_HOME", Path.home()/".local/share")) / "Nookery/save/card_a/DobutsunomoriP_MURA.gci"
BACKUPS = Path.home()/"Documents/Stuff/Backups/Nookery/Isamelia Journal"
VILLAGERS = json.loads((DATA/"villager-names.json").read_text())
ORDER = json.loads((DATA/"donation-order.json").read_text())


def rtc(block, offset):
    sec, minute, hour, day, _, month, year = struct.unpack_from(">6BH", block, offset)
    return dt.datetime(year, month, day, hour, minute, sec)


# US GameCube mEv_event_save_common IDs and active hours (last hour inclusive).
# A morning end on the second date is the end of the same visit.
SPECIAL_EVENTS = {
    74: ("Wendell", "wallpaper trader", 6, 5),
    75: ("Crazy Redd", "furniture and art", 18, 17),
    76: ("Gracie", "fashion visitor", 6, 5),
    77: ("Katrina", "fortune teller", 21, 20),
    78: ("Nook’s sale", "shop special", None, 23),
    79: ("Saharah", "carpet trader", 6, 5),
}


def saved_special_event(block):
    """Read the same date slots used by Copper's schedule."""
    info = SPECIAL_EVENTS.get(block[0x20554])
    if info is None:
        return None
    name, activity, start_hour, last_hour = info
    year = struct.unpack_from(">H", block, 0x21398)[0]
    announced, begins, ends = struct.unpack_from(">3H", block, 0x2055E)
    try:
        announcement_date = dt.date(year, announced >> 8, announced & 255)
        start = dt.date(year + int(begins < announced), begins >> 8, begins & 255)
        end = dt.date(start.year + int(ends < begins), ends >> 8, ends & 255)
    except ValueError:
        return None
    if not 0 <= (start - announcement_date).days <= 7 or not 0 <= (end - start).days <= 1:
        return None
    if start_hour is None:
        start_hour = struct.unpack_from(">H", block, 0x20566)[0]
        if not 0 <= start_hour <= 23:
            return None
    return dict(name=name, activity=activity, start=start.isoformat(), end=end.isoformat(),
                startHour=start_hour, closeHour=(last_hour + 1) % 24)


def decode(raw):
    if len(raw) != 467008 or raw[:6] != b"GAFE01":
        raise ValueError("Invalid US town GCI")
    copies = []
    for start in (0x26040, 0x4c040):
        block = raw[start:start + 0x26000]
        if block[4:8] == b"GAFE" and sum(struct.unpack(">77824H", block)) % 65536 == 0:
            try:
                copies.append((rtc(block, 10), block))
            except ValueError:
                continue
    if not copies:
        raise ValueError("No valid town copy")
    timestamp, b = max(copies, key=lambda copy: copy[0])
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
    return dict(flags=flags, specialEvent=saved_special_event(b), characters=characters, roster=roster, loan=loan, prices=prices, residents=b[0x18], fossils=counts["Fossil donations"],
                saved=timestamp.date().isoformat(), gameTime=timestamp.isoformat(), renovating=bool(shop & 32), hometownDay=b[0x2418a],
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
def publish(state, cache=True):
    payload = json.dumps(state)
    if cache:
        directory = Path.home()/".cache/isamelia-journal"
        directory.mkdir(parents=True, exist_ok=True)
        target = directory/"card.json"
        if not target.exists() or target.read_text() != payload:
            with tempfile.NamedTemporaryFile(mode="w", dir=directory, delete=False) as stream:
                stream.write(payload)
            os.replace(stream.name, target)
    print(payload, flush=True)


def signature(stat):
    return stat.st_dev, stat.st_ino, stat.st_size, stat.st_mtime_ns, stat.st_ctime_ns


def stable_read(path):
    with path.open("rb") as stream:
        before = signature(os.fstat(stream.fileno()))
        raw = stream.read(467009)
        after = signature(os.fstat(stream.fileno()))
    if before != after or after != signature(path.stat()):
        raise ValueError("Card A changed during the read")
    return after, decode(raw)


def watch(path, cache):
    # Watch the directory so both writes and rename-over saves wake the reader.
    libc = ctypes.CDLL(None)
    fd = libc.inotify_init1(os.O_NONBLOCK | os.O_CLOEXEC)
    folder = None
    previous = None
    try:
        while True:
            try:
                folder_stat = path.parent.stat()
                identity = folder_stat.st_dev, folder_stat.st_ino
                if fd >= 0 and identity != folder:
                    events = 0x0008 | 0x0080 | 0x0100 | 0x0200 | 0x0400 | 0x0800
                    if libc.inotify_add_watch(fd, os.fsencode(path.parent), events) >= 0:
                        folder = identity
                if signature(path.stat()) != previous:
                    result, state = stable_read(path)
                    publish(state, cache)
                    previous = result
            except (OSError, ValueError):
                # Retain the last published snapshot and retry even without another event.
                pass
            if fd >= 0:
                if select.select([fd], [], [], 0.5)[0]:
                    os.read(fd, 65536)
            else:
                time.sleep(0.5)
    finally:
        if fd >= 0:
            os.close(fd)


if __name__ == "__main__" and sys.argv[1:2] == ["--watch"]:
    fixture = len(sys.argv) == 3
    watch(Path(sys.argv[2]) if fixture else CARD, cache=not fixture)
elif __name__ == "__main__" and not sys.argv[1:]:
    try:
        _, state = stable_read(CARD)
    except (OSError, ValueError):
        print(json.dumps({"error": "Card A unavailable"}))
    else:
        publish(state)
