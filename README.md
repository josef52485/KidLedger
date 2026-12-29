# KidLedger

A mobile-friendly family dashboard for four children. This is an installable web app for iPhone, with no account or server database required.

## What it does

- Shows all four children on the dashboard. Rename each child with the gear button.
- Set behavior from −4 to +4 using the score or the + and − controls. Scores rise by one per local calendar day, stopping at +4.
- Edit an allowance balance directly, add or deduct money, and review the transaction history.
- Set a weekly deposit amount and weekday separately for each child. Set the amount to zero to disable deposits.
- The initial settings are a score of 0 and a USD 5 deposit each Friday, beginning on the next Friday. Change the currency under Currency settings.
- Scheduled changes are calculated when the app is opened or brought back to the foreground. Missed weekly deposits are added once for each due date. The app does not send notifications or run continuously in the background.
- Data stays in this browser's local storage. Use Backup to export a JSON copy and restore it later. Clearing website data or removing the installed app may erase local data. Keep backups somewhere private.

## Install on iPhone

1. Publish the contents of this folder to an HTTPS static website. Keep `index.html`, the JavaScript and CSS files, the manifest, and both icons together in the same directory. A static hosting service can serve these files without a build command.
2. Open the website address in Safari on your iPhone while online.
3. Tap Share, then Add to Home Screen, and confirm. Open KidLedger from the new icon.
4. Open it once while connected so the offline files can be cached.

Opening the HTML file directly can be used for a desktop preview. Home Screen installation and offline caching require an HTTPS website. This package is not an App Store or signed native iOS app.

## Privacy and settings

There is no analytics, account, or remote database. Each device and browser has its own data. Changing the display currency does not convert balances. A schedule change starts on the next selected weekday after today.
