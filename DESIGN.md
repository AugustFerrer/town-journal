# Town Journal design

The village bulletin board is the visual guide. The saved town name leads, the “Town Journal” label stays secondary, and the four areas use consistent colors to help the player find a page quickly.

## Colors

Keep the warm village-noticeboard identity and the existing dark palette surfaces. Each named palette keeps its paper, card, ink, accent, and header colors. Calendar (gold), Progress (leaf), Season (persimmon), and Residents (sky) remain distinct semantic accents; each one is gently mixed with the selected palette accent so the four page cues harmonize with that palette.

The shared palette helper supplies canvas, paper, raised surface, primary and secondary text, border, focus, hover, selection, and accessible text colors for each role. Role text is chosen against its selected fill, while role labels and focus rings are adjusted to keep their contrast against the app surfaces. The System palette reads DankShell's GTK window, card, text, and accent colors and follows changes to the watched DankShell color file. The user's saved palette choice and checklist settings remain in the existing QSettings file.

The browser preview shares the same semantic palette helper and follows `prefers-color-scheme`; its structure is not the reference for the native widget. The Nook pattern stays in the draggable header.

## Type

- Town name and season title: Bree Serif.
- Controls, dates, body copy and resident details: Cantarell.

## Motion and input

The existing diagonal wallpaper direction and speed remain user-selected. The widget turns off wallpaper motion and UI transitions when GNOME's `org.gnome.desktop.interface enable-animations` preference is false. The browser preview honors `prefers-reduced-motion`. Keyboard focus has a visible outline, and season search and topic controls have accessible names.

## Seasonal guide

Fish and Bugs separate entries that appear only in the current GameCube season from entries shared with other seasons. Events & Activities and Seasonal Rewards/Collections have direct topic buttons. Search matches entry names. Last chance remains outside that search and sorts by the next ending date. Available windows, location, time and museum donation status are separate labels where the local GameCube tables provide them.
