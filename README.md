# Web Go/Baduk Board
Using this js-library you can view/edit sgf/ngf/gib files right in your browser. It's pure html5+javascript.

## Chrome extension

The Manifest V3 extension requires Chrome 128 or later to match HTTP response headers.
In `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and
select `WebBuilds/Chrome Extension`.

- Click the toolbar icon to open the board. Drop an SGF, GIB or NGF file on it, or use **Ctrl+O**. Save the game as SGF with **Ctrl+S**.
- To open `file://` links directly, enable **Allow access to file URLs** in the extension details. Drag and drop works without that setting.
- HTTP and HTTPS host access lets the extension recognize and load games from different sites. Declarative rules redirect game downloads in the current tab. A read-only `webRequest` listener opens games from embedded frames in a separate tab.
- Edited sessions stay in the browser's local storage. To check recovery, add a move, reload the game URL and choose **Restore last session**.

### Browser test

With Node.js, Playwright and its Chromium browser installed, run
`node --test WebBuilds/Tests/ChromeExtension.test.cjs`. Set `CHROME_PATH` to use
a Chrome for Testing executable or `TEST_EXTENSION` to test an extracted ZIP.
The test uses a temporary browser profile, local game files and a loopback HTTP server.
