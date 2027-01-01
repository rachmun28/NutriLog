/**
 * Home Hub backup. Lives in your own Google Sheet, and only answers requests that carry your key.
 * First time: choose "setup" in the toolbar, press Run and approve. Your key goes in the "Connect" tab.
 *
 * Tabs it keeps: "Daily", "Funny things" and the "Daily Move" tabs are for you to read and chart. "Hub data" is the backup itself.
 */
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', newKey_());
  sheet_('Hub data');
  var s = sheet_('Connect');
  s.getRange(1, 1, 4, 2).setValues([
    ['Web app address', s.getRange(1, 2).getValue()],
    ['Hub key', p.getProperty('KEY')],
    ['Copy this into Home Hub', ''],
    ['You can delete this tab once every device is connected.', '']]);
  s.getRange(3, 2).setFormula('=B1&"|"&B2');
  Logger.log('Ready. Your connection is in the Connect tab. ' + (readMoney_() ? 'Found your money summary.' : 'No money summary yet.'));
}

// Run this if the key ever leaks. Every device then needs the new key.
function resetKey() {
  PropertiesService.getScriptProperties().setProperty('KEY', newKey_());
  setup();
}

function newKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40); }

function doGet() { return ContentService.createTextOutput('Home Hub backup is running. Paste this address into the hub.'); }

function doPost(e) {
  var out, lock = LockService.getScriptLock();
  try {
    var req = JSON.parse(e.postData.contents), key = PropertiesService.getScriptProperties().getProperty('KEY');
    if (!key) throw new Error('Run "setup" in the script first.');
    if (req.key !== key) throw new Error('That hub key is not right.');
    lock.waitLock(20000);
    if (req.action === 'load') out = load_((req.args || {}).only);
    else if (req.action === 'save') out = save_((req.args || {}).units || {});
    else if (req.action === 'steps') out = steps_(req);
    else throw new Error('Unknown action. The script may need updating.');
    out = { ok: true, data: out };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

// "Hub data" is one row per piece of data: name, when it changed, and its value.
function rows_() {
  var s = sheet_('Hub data'), n = s.getLastRow();
  return n ? s.getRange(1, 1, n, 3).getValues() : [];
}

// Daily Move asks for only its own rows ("m/"), and Home Hub doesn't need Daily Move's full save.
function load_(only) {
  var units = {};
  rows_().forEach(function (r) { if (r[0] && (only ? r[0].indexOf(only) === 0 : !/^m\/(save|part|days|lifts)/.test(r[0]))) units[r[0]] = { t: +r[1], v: JSON.parse(r[2]) }; });
  if (only) return { units: units };
  // The money summary is optional. The backup still works without it.
  var money = null;
  try { money = readMoney_(); } catch (err) { console.error(err); }
  return { units: units, money: money };
}

// Optional: the newest home-hub-money.json in your Drive, for the money tile. Only reads, and only that file name.
function readMoney_() {
  var files = DriveApp.getFilesByName('home-hub-money.json'), newest = null;
  while (files.hasNext()) {
    var f = files.next();
    if (!f.isTrashed() && (!newest || f.getLastUpdated() > newest.getLastUpdated())) newest = f;
  }
  return newest ? JSON.parse(newest.getBlob().getDataAsString()) : null;
}

// The newer version of each piece wins, so an old device can't overwrite newer data.
function save_(units) {
  var s = sheet_('Hub data'), rows = rows_(), at = {}, added = [];
  rows.forEach(function (r, i) { at[r[0]] = i; });
  Object.keys(units).forEach(function (k) {
    var u = units[k], v = JSON.stringify(u.v === undefined ? null : u.v), i = at[k];
    if (!/^[a-z]\/[\w.-]{1,80}$/.test(k) || !(+u.t >= 0)) throw new Error('Bad data name: ' + k);
    if (v.length > 49000) throw new Error('One item is too big to back up: ' + k);
    if (i === undefined) added.push([k, +u.t, v]);
    else if (+u.t >= +rows[i][1]) {
      rows[i] = [k, +u.t, v];
      s.getRange(i + 1, 1, 1, 3).setNumberFormats([['@', '0', '@']]).setValues([rows[i]]);
    }
  });
  if (added.length) {
    var need = rows.length + added.length - s.getMaxRows();
    if (need > 0) s.insertRowsAfter(s.getMaxRows(), need);
    var range = s.getRange(rows.length + 1, 1, added.length, 3);
    range.setNumberFormats(added.map(function () { return ['@', '0', '@']; }));
    range.setValues(added);
  }
  readable_(rows.concat(added));
  return { saved: Object.keys(units).length };
}

// For the Apple Health shortcut: { key, action: "steps", steps: 8123, date: "2027-01-02" }
function steps_(req) {
  var n = Math.round(parseFloat(String(req.steps).replace(/[^0-9.]/g, '')));
  var d = /^\d{4}-\d{2}-\d{2}/.test(req.date || '') ? req.date.slice(0, 10) : Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  if (!(n >= 0)) throw new Error('No step count was sent.');
  var units = {};
  units['h/' + d] = { t: Date.now(), v: { steps: n } };
  save_(units);
  return { date: d, steps: n };
}

// Plain tables for reading, charts and your own formulas. Rebuilt on every save.
function readable_(rows) {
  var D = {}, H = {}, Q = [], habits = [];
  rows.forEach(function (r) {
    var k = r[0], v = JSON.parse(r[2]);
    if (v === null) return;
    if (k.indexOf('d/') === 0) D[k.slice(2)] = v;
    if (k.indexOf('h/') === 0) H[k.slice(2)] = v;
    if (k.indexOf('q/') === 0) Q.push(v);
    if (k === 'c/habits') habits = v;
    if (k === 'm/days' || k === 'm/lifts') table_(k === 'm/days' ? 'Daily Move' : 'Daily Move lifts', v.head, v.rows.map(function (x) {
      return x.map(function (c) { return typeof c === 'string' ? text_(c) : c; });
    }));
  });
  var when = { am: ' (morning)', pm: ' (night)' };
  var head = ['Date', 'Mood', 'Energy', 'Sleep (h)', 'Bedtime, night before', 'Steps', 'Coffees', 'Last coffee', 'Sick day']
    .concat(habits.map(function (h) { return text_(h.name + (when[h.g] || '')); }));
  var dates = Object.keys(D).concat(Object.keys(H).filter(function (d) { return !D[d]; })).sort();
  var or = function (v) { return v === undefined || v === null ? '' : v; };
  table_('Daily', head, dates.map(function (d) {
    var x = D[d] || { habits: {} }, h = x.habits || {};
    return [d, or(x.mood), or(x.energy), or(x.sleep), or(x.bed), or((H[d] || {}).steps), or(x.cof), or(x.cofAt), x.sick ? 1 : '']
      .concat(habits.map(function (b) { return h[b.id] ? 1 : ''; }));
  }));
  Q.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  table_('Funny things', ['Date', 'What they said'], Q.map(function (q) { return [q.date, text_(q.text)]; }));
}

function text_(s) { s = String(s || ''); return /^[=+@-]/.test(s) ? "'" + s : s; }

function table_(name, head, rows) {
  var s = sheet_(name), all = [head].concat(rows);
  s.clearContents();
  if (all.length > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), all.length - s.getMaxRows());
  if (head.length > s.getMaxColumns()) s.insertColumnsAfter(s.getMaxColumns(), head.length - s.getMaxColumns());
  s.getRange(1, 1, all.length, head.length).setValues(all);
  s.getRange(1, 1, 1, head.length).setFontWeight('bold');
  s.setFrozenRows(1);
}
