# Home Hub setup

The hub works without any of this. Each part is optional and adds something.

## 1. Google Sheet backup (about 10 minutes, on a computer)

Keeps your data safe, and the same on every device.

1. Make a new Google Sheet and name it **Home Hub data**. Keep it private.
2. Choose **Extensions > Apps Script**. Delete what's there, paste in everything from `Code.gs`, and save.
3. In **Project Settings** (the gear), tick **Show "appsscript.json" manifest file in editor**. Back in the editor, open that file, replace what's there with this folder's `appsscript.json`, and save. It limits the script to this one sheet plus view-only Drive. Change the time zone in it if yours is different.
4. Open `Code.gs`, pick **setup** in the toolbar and press **Run**. Google warns that the app isn't verified, because it's your own script: choose **Advanced**, go to the project, and **Allow**.
5. Choose **Deploy > New deployment > Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Deploy, and copy the address that ends in `/exec`.
6. In the sheet's new **Connect** tab, paste that address into cell **B1**. Then copy cell **B3**.
7. In the hub, open **Settings > Google Sheet backup**, paste it into the first box, and press **Connect**.

"Anyone" lets your phone reach the script without signing in. The script refuses anything without your key. Never put the key or the address on GitHub. If the key ever gets out, run **resetKey**, then connect each device again with the new B3.

For a second device, press **Copy for another device** in Settings and paste it into the first box there.

The **Daily** tab is a plain table, one row a day, for your own charts. It's rebuilt on every save, so make charts on a separate tab.

## 2. Family Hub

In Family Hub, open **Settings > Copy connection link**. In Home Hub, paste it under **Settings > Family Hub**. Dinners and groceries are then shared both ways, and today's calendar shows up.

## 3. Money, from Household money

Nothing extra to install: `Code.gs` already looks for a file called `home-hub-money.json` in your Google Drive and shows it in the hub. Google can't limit Drive access to one file, so the permission covers viewing all of Drive, but the script only looks for that one name and can't change anything.

The file comes from the Household money update, and has to be in the same Google account as the Sheet. If you don't want the money tile, leave the `drive.readonly` line out of `appsscript.json` and delete `readMoney_() ? 'Found your money summary.' : ` from `setup`. The backup works the same.

## 4. Steps from Apple Health

Make a shortcut in the iPhone's **Shortcuts** app. Button names can differ a little between iOS versions.

1. **Adjust Date**: subtract 1 day from Current Date.
2. **Find Health Samples** where Type is **Steps** and Start Date is on that adjusted date.
3. **Calculate Statistics**: Sum of the health samples.
4. **Format Date**: the adjusted date, with the custom format `yyyy-MM-dd`.
5. **Get Contents of URL**: your `/exec` address. Method **POST**, request body **JSON**, with these text fields:
   - `key`: your hub key (cell B2 in the Connect tab)
   - `action`: `steps`
   - `steps`: the statistics result
   - `date`: the formatted date

Run it once by hand and check that the reply says `"ok":true`. Then add a daily automation for a time when your phone is usually unlocked, since Health data can't be read while it's locked.

You can always type steps in by hand instead.

## 5. Daily Move backup

Daily Move saves to this same Google Sheet, in the "Daily Move" tabs. In Daily Move, scroll to the bottom, press **Google backup** and paste cell B3 of the Connect tab. Do this once in each place you use the app, including the Home Screen icon. Home Hub's workout tile then works from the Home Screen too.

## Changing the script later

Use **Deploy > Manage deployments > pencil > New version**. That keeps the same address.
