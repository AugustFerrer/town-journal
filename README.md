# Town Journal

A small Linux desktop widget for Animal Crossing on GameCube. It shows daily events and residents, tracks your progress, and can back up your save file.

**Status:** Work in progress.

## Screenshots

| Calendar | Color picker | Residents |
| --- | --- | --- |
| ![December calendar](docs/screenshots/calendar.png) | ![Color picker with theme swatches](docs/screenshots/colors.png) | ![Sample town residents](docs/screenshots/residents.png) |

## Run it

Requires Quickshell and Python 3.

```sh
quickshell -p ./app/shell.qml
```

The widget reads the US GameCube save from Nookery’s default Card A folder. Backup keeps the three newest copies in `~/Documents/Stuff/Backups/Nookery/Isamelia Journal`. Create the parent `Nookery` backup folder first.

The **Wallpaper** controls below the card save your preferred direction and speed.

## Files

- `app/` desktop widget and save reader
- `preview/` browser preview
- `app/shared/` themes, reminders, and game data
- `app/assets/` fonts and cover pattern
- `systemd/` optional user service

## Browser preview

```sh
python3 -m http.server 18742 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:18742/preview/) to try fonts, colors, and wallpaper motion.
