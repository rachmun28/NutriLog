# Home Hub setup

The hub works without any of this. Each part is optional and adds something.

## 1. Google Sheet backup (about 10 minutes, on a computer)

Keeps your data safe, and the same on every device.

1. Make a new Google Sheet and name it **Home Hub data**. Keep it private.
2. Choose **Extensions > Apps Script**. Delete what's there, paste in everything from `Code.gs`, and save.
3. In **Project Settings** (the gear), check that the time zone is yours.
4. Pick **setup** in the toolbar and press **Run**. Google warns that the app isn't verified, because it's your own script: choose **Advanced**, go to the project, and **Allow**.
5. Copy **Your hub key** from the log.
6. Choose **Deploy > New deployment > Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Deploy, and copy the address that ends in `/exec`.
7. In the hub, open **Settings > Google Sheet backup**, paste both, and press **Connect**.

"Anyone" lets your phone reach the script without signing in. The script refuses anything without your key. Never put the key or the address on GitHub.

For a second device, press **Copy for another device** in Settings and paste it into the first box there.

The **Daily** tab is a plain table, one row a day, for your own charts. It's rebuilt on every save, so make charts on a separate tab.

## 2. Family Hub

In Family Hub, open **Settings > Copy connection link**. In Home Hub, paste it under **Settings > Family Hub**. Dinners and groceries are then shared both ways, and today's calendar shows up.

## 3. Money, from Household money

1. In the same Apps Script project, press **+ > Script**, name it `Money`, and paste in `Money.gs`.
2. Pick **testMoney** and press **Run**. Google asks for access to your Drive. The script only looks for one file, `home-hub-money.json`, but Google can't limit the permission to that.
3. Choose **Deploy > Manage deployments**, press the pencil, pick **New version**, and deploy.

The file comes from the Household money update, and has to be in the same Google account as the Sheet.

## 4. Steps from Apple Health

Make a shortcut in the iPhone's **Shortcuts** app. Button names can differ a little between iOS versions.

1. **Adjust Date**: subtract 1 day from Current Date.
2. **Find Health Samples** where Type is **Steps** and Start Date is on that adjusted date.
3. **Calculate Statistics**: Sum of the health samples.
4. **Format Date**: the adjusted date, with the custom format `yyyy-MM-dd`.
5. **Get Contents of URL**: your `/exec` address. Method **POST**, request body **JSON**, with these text fields:
   - `key`: your hub key
   - `action`: `steps`
   - `steps`: the statistics result
   - `date`: the formatted date

Run it once by hand and check that the reply says `"ok":true`. Then add a daily automation for a time when your phone is usually unlocked, since Health data can't be read while it's locked.

You can always type steps in by hand instead.

## Changing the script later

Use **Deploy > Manage deployments > pencil > New version**. That keeps the same address.
