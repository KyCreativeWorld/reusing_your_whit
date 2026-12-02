/**
 * Reusing Your Whit: shop + rentals backend.
 *
 * Paste this whole file into Extensions → Apps Script in your Google Sheet,
 * then follow google-apps-script/SETUP.md to deploy it as a web app.
 *
 * Shop items live in the "Items" tab of the spreadsheet this script is
 * attached to. Rental items live in their own, separate spreadsheet (its ID is
 * the RENTALS_SPREADSHEET_ID script property, which the `setup` function
 * creates for you). One row per item. Photos are saved to a Google Drive
 * folder and the row stores a link to the photo.
 */

const PHOTO_FOLDER_NAME = 'Reusing Your Whit item photos';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB after decoding

// Each "kind" is one tab. Keep the column order the same as the headers.
// `separate: true` means the tab lives in the rentals spreadsheet instead of
// the spreadsheet this script is attached to.
const KINDS = {
  items: {
    sheet: 'Items',
    headers: [
      'id', 'createdAt', 'name', 'price', 'category', 'size',
      'condition', 'color', 'description', 'imageUrl',
    ],
    numbers: ['price'],
    required: ['name', 'category', 'condition', 'color'],
  },
  rentals: {
    sheet: 'Rentals',
    headers: [
      'id', 'createdAt', 'name', 'rentalPrice', 'deposit', 'category', 'size',
      'condition', 'color', 'eventType', 'description', 'imageUrl',
    ],
    numbers: ['rentalPrice', 'deposit'],
    required: ['name', 'category', 'condition', 'color', 'eventType'],
    separate: true,
  },
};

const FIELD_LIMITS = {
  name: 80, category: 40, size: 20, condition: 40, color: 40,
  eventType: 40, description: 300,
};

/* ---------------- HTTP handlers ---------------- */

function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = params.action || 'list';
  try {
    if (action === 'list') return json({ ok: true, items: listItems(getKind(params.kind)) });
    return json({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'Bad request' });
  }

  const passcode = PropertiesService.getScriptProperties().getProperty('STAFF_PASSCODE');
  if (!passcode) return json({ ok: false, error: 'Staff passcode has not been set up yet' });
  if (body.passcode !== passcode) return json({ ok: false, error: 'Wrong passcode' });

  try {
    if (body.action === 'verify') return json({ ok: true });
    if (body.action === 'add') {
      return json({ ok: true, item: addItem(getKind(body.kind), body.item || {}) });
    }
    return json({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  }
}

// Requests from before rentals existed don't send a kind: treat as shop items.
function getKind(name) {
  const kind = KINDS[name || 'items'];
  if (!kind) throw new Error('Unknown kind');
  return kind;
}

/* ---------------- Items ---------------- */

function listItems(kind) {
  const sheet = getSheet(kind);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const nameCol = kind.headers.indexOf('name');
  const rows = sheet.getRange(2, 1, lastRow - 1, kind.headers.length).getValues();
  return rows
    .filter((row) => row[0] !== '' && row[nameCol] !== '') // skip blank rows
    .map((row) => {
      const item = {};
      kind.headers.forEach((h, i) => {
        item[h] = row[i] instanceof Date ? row[i].toISOString() : row[i];
      });
      kind.numbers.forEach((h) => { item[h] = Number(item[h]) || 0; });
      item.id = String(item.id);
      return item;
    })
    .reverse(); // newest first
}

function addItem(kind, input) {
  const item = {
    id: Utilities.getUuid(),
    createdAt: new Date().toISOString(),
  };

  kind.headers.forEach((h) => {
    if (h === 'id' || h === 'createdAt' || h === 'imageUrl') return;
    if (kind.numbers.indexOf(h) !== -1) {
      const n = Number(input[h]);
      if (!isFinite(n) || n < 0) throw new Error(h + ' must be 0 or more');
      item[h] = Math.round(n * 100) / 100;
    } else {
      item[h] = clean(input[h], FIELD_LIMITS[h] || 80);
    }
  });

  kind.required.forEach((h) => {
    if (!item[h]) throw new Error(h + ' is required');
  });

  item.imageUrl = input.image ? savePhoto(input.image, item.name) : '';

  // Lock so two staff adding at once don't overwrite each other's rows.
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    getSheet(kind).appendRow(kind.headers.map((h) => safeCell(item[h])));
  } finally {
    lock.releaseLock();
  }
  return item;
}

/* ---------------- Photos ---------------- */

function savePhoto(dataUrl, itemName) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) throw new Error('Photo must be a JPEG, PNG, or WebP image');

  const bytes = Utilities.base64Decode(match[2]);
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error('Photo is too large');

  const ext = match[1].split('/')[1].replace('jpeg', 'jpg');
  const blob = Utilities.newBlob(bytes, match[1], `${itemName.slice(0, 40)}-${Date.now()}.${ext}`);
  const file = getPhotoFolder().createFile(blob);

  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (err) {
    file.setTrashed(true);
    throw new Error(
      'Photo saved, but Google would not let it be shared publicly. ' +
      'Your account may block "anyone with the link" sharing (common on school accounts). ' +
      'See SETUP.md for help.'
    );
  }
  return `https://drive.google.com/thumbnail?id=${file.getId()}&sz=w1200`;
}

function getPhotoFolder() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (err) { /* deleted: make a new one */ }
  }
  const folder = DriveApp.createFolder(PHOTO_FOLDER_NAME);
  props.setProperty('PHOTO_FOLDER_ID', folder.getId());
  return folder;
}

/* ---------------- Helpers ---------------- */

const RENTALS_ID_PROPERTY = 'RENTALS_SPREADSHEET_ID';

// The spreadsheet a kind is stored in. Rentals use their own spreadsheet once
// it has been created (by `setup`) or its ID has been set by hand; until then
// they fall back to a "Rentals" tab in the main spreadsheet.
function getSpreadsheet(kind) {
  if (kind.separate) {
    const id = PropertiesService.getScriptProperties().getProperty(RENTALS_ID_PROPERTY);
    if (id) return SpreadsheetApp.openById(id);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

// Returns the kind's sheet, creating it (with a header row) the first time.
function getSheet(kind) {
  const ss = getSpreadsheet(kind);
  let sheet = ss.getSheetByName(kind.sheet);
  if (!sheet) {
    sheet = ss.insertSheet(kind.sheet);
    sheet.appendRow(kind.headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, kind.headers.length).setFontWeight('bold');
  }
  return sheet;
}

function clean(value, maxLen) {
  return String(value == null ? '' : value).trim().slice(0, maxLen);
}

// Stop text like "=IMPORTXML(...)" from being run as a spreadsheet formula.
function safeCell(value) {
  if (typeof value === 'string' && /^[=+\-@]/.test(value)) return "'" + value;
  return value;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Run this once from the Apps Script editor (select it and press ▶ Run) to
 * create the Items tab, a separate Rentals spreadsheet, the photo folder, and
 * grant permissions. Safe to run again: it never creates a second rentals
 * spreadsheet.
 */
function setup() {
  const props = PropertiesService.getScriptProperties();
  getSheet(KINDS.items);

  if (!props.getProperty(RENTALS_ID_PROPERTY)) {
    const rentals = SpreadsheetApp.create('Reusing Your Whit - Rentals');
    props.setProperty(RENTALS_ID_PROPERTY, rentals.getId());
    getSheet(KINDS.rentals);
    // A new spreadsheet starts with an empty "Sheet1" tab; drop it.
    const blank = rentals.getSheetByName('Sheet1');
    if (blank && rentals.getSheets().length > 1) rentals.deleteSheet(blank);
    Logger.log('Created the rentals spreadsheet: ' + rentals.getUrl());
  } else {
    getSheet(KINDS.rentals);
    Logger.log('Rentals spreadsheet: ' + getSpreadsheet(KINDS.rentals).getUrl());
  }

  getPhotoFolder();
  Logger.log(props.getProperty('STAFF_PASSCODE')
    ? 'Setup complete.'
    : 'Setup complete, but STAFF_PASSCODE is not set yet. Add it under Project Settings → Script Properties.');
}
