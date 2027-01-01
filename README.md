![2012 Theme for Roblox](screenshots/banner.png)

# 2012 Theme for Roblox

Turns the Roblox website back into the old one. You get the blue header, the slanted tabs, the green Play button, Tix in the corner, the catalog, Builders Club and even the old forum.

It's a browser extension that restyles the real roblox.com. You use your own account, and your games, friends and messages all still work.

**[Download the latest version](https://github.com/strellarium/roblox-2012-theme/releases/latest/download/roblox-2012-theme.zip)** · [How to install](#how-to-install) · [What it changes](#what-it-changes) · [Questions](#questions)

## Before and after

Same pages, same day. Roblox as it is now on the left, and with the theme on the right. Click a picture to see it full size.

![Roblox games page now and with the 2012 theme](screenshots/compare-games.png)

![Roblox Marketplace now and as the old 2012 catalog](screenshots/compare-catalog.png)

![Roblox game page now and with the 2012 theme](screenshots/compare-game.png)

![Roblox item page now and with the 2012 theme](screenshots/compare-item.png)

![Roblox Developer Forum now and as the old ROBLOX Forum](screenshots/compare-forum.png)

Profiles are built from the real May 2012 profile page, with the original ROBLOX badges:

![A Roblox profile with the 2012 theme, with Active Places and ROBLOX Badges](screenshots/profile.png)

The plain screenshots are in the [screenshots folder](screenshots).

## How to install

You need a computer with Brave, Chrome, Edge or another Chromium browser. It takes about a minute.

1. **Download** [roblox-2012-theme.zip](https://github.com/strellarium/roblox-2012-theme/releases/latest/download/roblox-2012-theme.zip) and unzip it. Put the folder somewhere it can stay, like Documents, because the browser reads the theme from there.
2. **Open your extensions page.** Copy the address for your browser into the address bar and press Enter:

   | Browser | Address |
   |---|---|
   | Brave | `brave://extensions` |
   | Chrome | `chrome://extensions` |
   | Edge | `edge://extensions` |

3. **Turn on Developer mode.**
4. **Click Load unpacked** and pick the `roblox-2012-theme` folder. It's the one with `manifest.json` inside.
5. **Refresh Roblox.** Done.

![The extensions page with Developer mode marked 3 and Load unpacked marked 4](screenshots/install.png)

**Updating:** download the new zip, replace the old folder with the new one, then click the reload arrow on the theme's card on the extensions page.

**Removing:** click Remove on the theme's card. To switch it off for a while, click its icon in the toolbar.

### If it doesn't show up

- Refresh the Roblox tab. Tabs that were already open keep Roblox's own look until you do.
- If the browser says the manifest file is missing, you picked the wrong folder. Some unzip tools put a folder inside a folder, so go one level deeper.
- If it stopped working one day, check that the folder hasn't been moved or deleted.

## What it changes

| Part of the site | What you get |
|---|---|
| Header and menus | The 2012 logo, blue menu bar, message and friend counters, ROBUX and Tix |
| Games | Small tiles with red player counts, and a sidebar with the old genres |
| Catalog and items | The 2012 catalog, item pages and Limited labels |
| My ROBLOX | Three columns: your character and best friends, games, and recently played |
| Profiles | Active Places, ROBLOX Badges, Player Badges, Favorites and Stuff, as in 2012 |
| Friends, groups, inbox, inventory, money, settings | Rebuilt with 2012 boxes and tabs |
| Character page | Picture buttons for the wardrobe, a Faces button, a button that resets your pose, and more hats and hairs at once |
| Builders Club | Roblox Plus on an old Builders Club page, with today's real plans and prices |
| Forum | The Developer Forum laid out like the ROBLOX Forum, with its original icons and colors |
| Avatars | Your avatar and other players' in the old standing pose, once you're signed in. A button on each profile shows their real avatar |
| Chat | The old chat box, called Party again |

It also hides newer things that weren't there in 2012, like Try On, the 3D button, the shopping cart and events.

## Settings

Click the gear at the top right of Roblox.

![The theme's settings menu, with Classic only and Dark version](screenshots/settings.png)

- **Classic only** is on to begin with. Recommendations show games made before 2017, and copycat items are hidden from the catalog. You can still search for and play anything.
- **Dark version** is for night time. The 2012 site never had one, so this is a guess at how it might have looked.

![The catalog in the light and dark versions](screenshots/compare-dark.png)

## Questions

**Is this made by Roblox?**
No. It's an unofficial fan project, not made by, endorsed by or connected to Roblox Corporation.

**Does it change the games or the Roblox app?**
The look is only in your browser, so nobody else sees it. Two things on the Character page do change your avatar for everyone, and only when you click them: **Reset to Default Pose**, and wearing extra hats or a second hair. Roblox allows two hairs and ten accessories in total.

**Does it collect anything?**
No. It runs only on roblox.com, Roblox's help site and the Developer Forum, and it only talks to Roblox. All the code is here to read.

**Which browsers has it been tested in?**
Brave. Chrome and Edge run the same kind of extension, so it should work there, but I haven't tested them. Firefox and phones aren't supported.

**Why isn't everything exactly like 2012?**
A few newer things stay because you need them, like the search box in the header, likes and dislikes, and extra catalog filters. Some pages, such as groups, had no 2012 screenshot to copy, so they're a best match.

**Something looks broken.**
Roblox changes its site often, and that can break things. [Open an issue](https://github.com/strellarium/roblox-2012-theme/issues) with a screenshot and the page's address. Cover anything private first.

## Building it yourself

Edit the files in `src`, then run this on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File src\build.ps1
```

The finished extension goes to `roblox-2012-theme`. The pictures are in `src/sprites.zip`, and the first build unpacks them to `src/img`.

## Credits

- Made by [strellarium](https://github.com/strellarium) with [Claude](https://claude.com/claude-code), Anthropic's AI, which wrote the code
- [2011-Roblox](https://github.com/Xammand/2011-Roblox) by Xammand (GPL-3.0), for old site artwork and styles
- [Web Design Museum](https://www.webdesignmuseum.org/gallery/roblox-2012), for 2012 screenshots to compare against
- The [Internet Archive](https://web.archive.org/), for the 2012 forum and profile pages, and the original badges and icons
- [roblox-avatar-thumbnail-reset](https://github.com/Sobxdzz/roblox-avatar-thumbnail-reset) by Sobxdzz, for how the pose reset works
- The Roblox Wiki, for the old logo, characters and maps in the pictures

The code is licensed under [GPL-3.0](LICENSE). Roblox names, logos and original site artwork belong to Roblox Corporation and are not covered by that license.
