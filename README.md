# Town Journal

A small Linux desktop widget for Animal Crossing on GameCube. It shows daily reminders, seasonal activities, residents, and game progress.

**Status:** Work in progress.

## Screenshots

| Calendar | Color picker | Season | Residents |
| --- | --- | --- | --- |
| ![Sample town calendar](docs/screenshots/calendar.png) | ![Theme color picker](docs/screenshots/colors.png) | ![Summer guide and last chance list](docs/screenshots/season.png) | ![Sample town residents](docs/screenshots/residents.png) |

## Run it

Requires Quickshell and Python 3.

```sh
quickshell -p ./app/shell.qml
```

The widget watches the US GameCube Card A save in Nookery’s default folder. The calendar uses the date from the last completed save. Backup keeps the three newest copies in `~/Documents/Stuff/Backups/Nookery/Isamelia Journal`. Create the `Nookery` parent folder first.

## Files

- `app/` desktop widget and save reader
- `app/shared/` themes, reminders, residents, and seasonal data
- `app/assets/` fonts and cover pattern
- `preview/` browser preview
- `systemd/` optional user service

## Browser preview

```sh
python3 -m http.server 18742 --bind 127.0.0.1
```

The preview can use the town summary written by the running widget:

```sh
ln -s "$HOME/.cache/isamelia-journal/card.json" card-preview.json
```

Open [the local preview](http://127.0.0.1:18742/preview/) to try the colors and wallpaper motion.
