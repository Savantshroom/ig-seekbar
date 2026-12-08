# Install guide for AI coding agents (Claude Code, Codex, etc.)

This folder is a Manifest V3 browser extension that adds a seek bar to videos on instagram.com.
Reply to the user in the language they use.

## Getting the files

If the user gave you only the repository link, download
`https://github.com/Savantshroom/ig-seekbar/releases/latest/download/ig-seekbar.zip`
and unzip it into a new, empty temporary directory. It contains one folder, `instagram-seekbar`;
that is "this folder" below. If you already have the folder, skip this.

## Steps

1. Read `manifest.json`, `content.js` and `popup.html` (the toolbar popup, which only holds links). Tell the user in one or two sentences what the code does
   and what it can access, based on what you actually read.
2. Copy this folder to a permanent location:
   - macOS / Linux: `~/browser-extensions/instagram-seekbar`
   - Windows: `%USERPROFILE%\browser-extensions\instagram-seekbar`
   If something is already there, ask before replacing it.
3. Show the copied folder in the file manager (`open -R <path>` on macOS, `explorer /select,<path>` on Windows).
4. Ask the user to finish the install themselves:
   open `chrome://extensions`, turn on Developer mode, drag the `instagram-seekbar` folder onto the page.
   Do not try to automate this step and do not edit browser profile files.
5. After they confirm, ask them to reload an Instagram Reel and check for the bar at the bottom of the video.

## Updating

Replace the files in the permanent folder, then have the user click the reload icon on the extension's card
in `chrome://extensions` and reload Instagram.
