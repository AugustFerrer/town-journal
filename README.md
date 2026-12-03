# Isamelia Journal

A small Linux desktop widget for Animal Crossing on GameCube. It shows daily events, tracks town progress and residents, and can back up Nookery’s Card A.

Work in progress.

## Run it

Requires Quickshell, Qt 5 Compatibility Graphical Effects for Qt 6, and Python 3.

```sh
quickshell -p ./shell.qml
```

The journal reads the US town save from Nookery’s default Card A folder. The Backup button keeps three copies in `~/Documents/Stuff/Backups/Nookery/Isamelia Journal`. The `Nookery` backup folder needs to exist first.

## Preview

```sh
python3 -m http.server 18742 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:18742/preview.html) to try title and body font pairings.
