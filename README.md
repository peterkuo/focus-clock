# Focus Clock

[Open Focus Clock](https://peterkuo.github.io/focus-clock/) · [App directory](https://peterkuo.github.io/webApps/)

A quiet study timer for phones, tablets and desktop browsers. No account is needed. Available in 18 languages.

## On your desk

- Tap **Start** to focus for 25 minutes. A 5-minute break starts automatically. Start the next session when ready.
- Each green lap is exactly 60 minutes (6 degrees per minute). Each focus session and each break is limited to 60 minutes, including any time already spent. The amber bar shrinks from right to left in proportion to the time left in the current break. The small label gives the phase and its total duration. The large digits show minutes and seconds remaining.
- To change only the current phase, pause, tap the digits, enter the remaining minutes and seconds (00:01 up to the displayed limit), then save. The timer stays paused until you press Resume. The phase total updates to reflect time already spent plus the new time left. Your presets and earned focus time stay unchanged.
- Drag the idle ring clockwise to add minutes or counterclockwise to remove them (one minute per six degrees). Use the arrow keys on the ring, or tap the digits to edit both durations from 1 to 60 minutes. The sliders button also opens this form. Changes during a session apply to future phases.
- Controls disappear after 4.5 seconds. Tap anywhere to bring them back. Pause, then hold the end button for 1.2 seconds to finish early. With a keyboard, hold Enter or Space on that button.
- Choose quiet, rain, café or waves. Tap to audition a synthesized ambience for five seconds. The end chime has a separate switch. No recordings, streaming or microphone are used.
- The screen icon requests full screen. The clock requests a screen wake lock while running in a visible, supported secure context. The browser and operating system can decline these requests. This page cannot block other apps. Keep it visible and check volume. Switching apps, sleeping or muting may interrupt playback and alerts. After a reload, interact with the page to enable sound.
- Focus time is counted from the device clock, including time away up to the scheduled end. Pauses and breaks do not count. The total shows completed minutes since local midnight, including unfinished sessions. Changing the device clock may affect the result.

## Local data

GitHub Pages logs visitor IP addresses for security. See the [hosting documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

Settings, the current timer and today's focus total use browser storage on this device. They are not synced with other devices or exported with the HTML. Clearing site data removes them. Storage in private browsing and for downloaded files may be temporary or unavailable.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/focus-clock/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs and links from the app directory check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. If you have work in progress, reopen the app after finishing. Both modes can use their last complete copy offline. Clearing site data can remove cached versions.

To keep a version, download its offline HTML before updating. The saved file stays on that version even when connected to the internet. Keep the old file and download a new copy after updating the website.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML**. Open the saved file in a browser with JavaScript enabled. Download it again for updates.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen. Launch once online to cache the app.

Automatic uses the browser’s primary language or English if unsupported. Choose from 18 languages. The language preference is also saved locally.

## Version history

Open Help (?) and expand **Version history** while online. The three most recent older releases appear first. Choose **Open** to try a fixed version in a separate tab or **Download** to keep its standalone HTML. Each release has separate preferences. Your current tab and installed version stay in place.

On an authorized release, `node tools/publish.mjs` archives the previous published build and keeps the preview number. Verify the previous deployment first. To backfill a reviewed release, run `node tools/history.mjs <full-commit-id>` with its confirmed Git ID on the history of `origin/main`. Check the resulting `history/index.json`, matching HTML, license and isolated storage. Exclude unsafe versions in `tools/blocked-versions.json` and remove their files and index entries.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Check that origin/main reflects the last push. The first preview uses v001. Changes after a release use its next number. Starting the preview server also prepares the version and offline build. Repeat the preparation command after edits to regenerate the download without advancing the number. An unchanged published checkout keeps its original version.

Open [the preview](http://127.0.0.1:4173/). A different port can be passed as the last argument. After release authorization, use `node tools/publish.mjs` on clean main with the confirmed origin. Keep the localized directory names in sync with the app. The publisher always checks the names before archiving or pushing and verifies the preview number against the remote. The publisher uses the sibling webapp-kit and webApps checkouts and authenticated GitHub CLI to verify the public deployment and update the shared directory. Retry the same command after fixing a failed sync. Check the live UI separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
