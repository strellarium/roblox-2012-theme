![2012 Theme for Roblox](screenshots/banner.png)

# 2012 Theme for Roblox

Makes roblox.com look like it did in 2012: blue header, black title bars, slanted tabs, green buttons and Builders Club. It is a small browser extension that restyles the real site, so your account, games and messages all keep working.

**Unofficial fan project. Not made by, endorsed by or connected to Roblox Corporation.**

## Install

Works in Brave, Chrome, Edge and other Chromium browsers on a computer. I have only tested it in Brave.

1. Download `roblox-2012-theme.zip` from the [latest release](../../releases/latest) and unzip it somewhere you will keep it. The browser reads it from that folder, so don't delete it afterwards.
2. Open `brave://extensions` (or `chrome://extensions`, `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the `roblox-2012-theme` folder.
5. Open or refresh roblox.com.

## What it changes

- **Whole site:** 2012 header, menus, footer, fonts, buttons and boxes, using artwork from the time
- **Pages:** games, game pages, catalog, items, profiles, friends, groups, inbox, character, inventory, money, settings and login
- **Builders Club:** Roblox Plus is shown on an old Builders Club page, with today's real plans and prices
- **Forum:** the Developer Forum is laid out like the 2012 ROBLOX Forum, with its original icons and colors
- **Avatars:** your avatar and other players' are redrawn standing in the old pose (when you're signed in)
- **Chat:** styled like the old chat box, and called Party again
- **Hidden:** things that weren't there yet, like Try On, the 3D button, the shopping cart and events

## Settings

Click the gear at the top right of Roblox:

- **Classic only** (on by default) shows games made before 2017 in recommendations and hides copycat catalog items. You can still search for and open any game.
- **Dark version** is a dark take on the 2012 look. The real 2012 site never had one.

To turn the whole theme off, click the extension's icon.

## Screenshots

| Games | Catalog |
|---|---|
| ![Games page](screenshots/games.png) | ![Catalog](screenshots/catalog.png) |
| **Item** | **Game** |
| ![Item page](screenshots/item.png) | ![Game page](screenshots/game.png) |
| **Dark catalog** | **Forum** |
| ![Dark catalog](screenshots/catalog-dark.png) | ![Forum](screenshots/forum.png) |

## Good to know

- It can break when Roblox changes its site. If something looks wrong, open an issue with a screenshot, and cover your personal info first.
- A few modern things stay because people need them: the header search box, like/dislike votes and the extra catalog filters.
- Some pages, such as groups, had no 2012 screenshot to copy, so they are a best match.
- It only runs on roblox.com, Roblox's help site and the Developer Forum, and only talks to Roblox. It collects nothing.

## Building it yourself

Edit the files in `src`, then run this on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File src\build.ps1
```

It writes the finished extension to `roblox-2012-theme`. The pictures are in `src/sprites.zip`, and the first build unpacks them to `src/img`.

## Credits and license

- Made by [strellarium](https://github.com/strellarium) with [Claude](https://claude.com/claude-code), Anthropic's AI, which wrote the code
- [2011-Roblox](https://github.com/Xammand/2011-Roblox) by Xammand (GPL-3.0), for old site artwork and styles
- [Web Design Museum](https://www.webdesignmuseum.org/gallery/roblox-2012), for 2012 screenshots to compare against
- The [Internet Archive](https://web.archive.org/), for the 2012 forum's own pages, colors and icons
- The Roblox Wiki, for the old logo, characters and map in the picture at the top

The code is licensed under [GPL-3.0](LICENSE). Roblox names, logos and original site artwork belong to Roblox Corporation and are not covered by that license.