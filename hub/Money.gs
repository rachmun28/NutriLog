/**
 * Optional: shows your Household money summary in Home Hub.
 * Reads the newest file called home-hub-money.json from your Google Drive.
 * Google will ask for Drive access when you add this. The script only looks for that one file name.
 */
function readMoney_() {
  var files = DriveApp.getFilesByName('home-hub-money.json'), newest = null;
  while (files.hasNext()) {
    var f = files.next();
    if (!f.isTrashed() && (!newest || f.getLastUpdated() > newest.getLastUpdated())) newest = f;
  }
  return newest ? JSON.parse(newest.getBlob().getDataAsString()) : null;
}

// Run this once from the toolbar after adding the file, so Google asks for permission.
function testMoney() { Logger.log(readMoney_() ? 'Found your money summary.' : 'No money summary in Drive yet.'); }
