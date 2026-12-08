/**
 * Reusing Your Whit: shop + rentals backend.
 *
 * Paste this whole file into Extensions → Apps Script in your Google Sheet,
 * then follow google-apps-script/SETUP.md to deploy it as a web app.
 *
 * Shop items live in the "Items" tab and rental items in the "Rentals" tab of
 * the spreadsheet this script is attached to: one row per item. Photos are
 * saved to a Google Drive folder and the row stores a link to the photo.
 */

const PHOTO_FOLDER_NAME = 'Reusing Your Whit item photos';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB after decoding

// Each "kind" is one tab. Keep the column order the same as the headers.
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
      'id', 'createdAt', 'name', 'category', 'size',
      'condition', 'color', 'dressCode', 'description', 'imageUrl',
    ],
    numbers: [], // rentals are one flat price per outfit, set on the website
    required: ['name', 'category', 'condition', 'color', 'dressCode'],
  },
};

const FIELD_LIMITS = {
  name: 80, category: 40, size: 20, condition: 40, color: 40,
  dressCode: 200, description: 300, // dressCode holds a comma-separated list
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
    if (body.action === 'update') {
      return json({ ok: true, item: updateItem(getKind(body.kind), String(body.id || ''), body.item || {}) });
    }
    if (body.action === 'delete') {
      deleteItem(getKind(body.kind), String(body.id || ''));
      return json({ ok: true });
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

// Cleans and checks the fields staff type in (everything except id, createdAt
// and the photo link). Throws a readable error if something is missing.
function buildFields(kind, input) {
  const fields = {};
  kind.headers.forEach((h) => {
    if (h === 'id' || h === 'createdAt' || h === 'imageUrl') return;
    if (kind.numbers.indexOf(h) !== -1) {
      const n = Number(input[h]);
      if (!isFinite(n) || n < 0) throw new Error(h + ' must be 0 or more');
      fields[h] = Math.round(n * 100) / 100;
    } else {
      fields[h] = clean(input[h], FIELD_LIMITS[h] || 80);
    }
  });

  kind.required.forEach((h) => {
    if (!fields[h]) throw new Error(h + ' is required');
  });
  return fields;
}

function addItem(kind, input) {
  const item = Object.assign(
    { id: Utilities.getUuid(), createdAt: new Date().toISOString() },
    buildFields(kind, input)
  );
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

// Changes an existing item. The id and creation date stay the same. The photo
// is only replaced if a new one is sent (`image`), or removed if `removeImage`
// is true; otherwise the current photo is kept.
function updateItem(kind, id, input) {
  const fields = buildFields(kind, input);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet(kind);
    const lastRow = sheet.getLastRow();
    const ids = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    let row = -1;
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === id) { row = i + 2; break; }
    }
    if (row === -1) throw new Error('That item no longer exists. Refresh the page.');

    const existing = sheet.getRange(row, 1, 1, kind.headers.length).getValues()[0];
    const createdAt = existing[1] instanceof Date ? existing[1].toISOString() : existing[1];
    let imageUrl = existing[kind.headers.indexOf('imageUrl')];
    if (input.image) imageUrl = savePhoto(input.image, fields.name);
    else if (input.removeImage) imageUrl = '';

    const item = Object.assign({ id: id, createdAt: createdAt }, fields, { imageUrl: imageUrl });
    sheet.getRange(row, 1, 1, kind.headers.length)
      .setValues([kind.headers.map((h) => safeCell(item[h]))]);
    return item;
  } finally {
    lock.releaseLock();
  }
}

// Removes a sold shop item's row. Rentals are never deleted this way.
function deleteItem(kind, id) {
  if (kind !== KINDS.items) throw new Error('Only shop items can be marked as sold');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet(kind);
    const lastRow = sheet.getLastRow();
    const ids = lastRow < 2 ? [] : sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === id) { sheet.deleteRow(i + 2); return; }
    }
    throw new Error('That item no longer exists. Refresh the page.');
  } finally {
    lock.releaseLock();
  }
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

// Returns the kind's sheet, creating it (with a header row) the first time.
function getSheet(kind) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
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
 * create the Items and Rentals tabs, the photo folder, and grant permissions.
 */
function setup() {
  getSheet(KINDS.items);
  getSheet(KINDS.rentals);
  getPhotoFolder();
  const hasPasscode = !!PropertiesService.getScriptProperties().getProperty('STAFF_PASSCODE');
  Logger.log(hasPasscode
    ? 'Setup complete.'
    : 'Setup complete, but STAFF_PASSCODE is not set yet. Add it under Project Settings → Script Properties.');
}
