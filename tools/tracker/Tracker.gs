// Lets the members portal read the marketing tracker and make small, checked
// edits to it. The sheet stays the only record; nothing is copied elsewhere.
//
// Script properties: SHEET_ID, SECRET (shared with the portal), MODE.
// MODE is OFF, READ or WRITE. Anything else counts as OFF.

const TABS = ['Marketing Projects', 'Finance & Grants Projects'];
const DELIVERABLES = 'Deliverables';
const DELIVERABLE_HEADERS = ['ID', 'Business', 'Deliverable', 'Assigned to', 'Due', 'Status', 'Link', 'Updated'];
const DELIVERABLE_STATUSES = ['To do', 'In progress', 'In review', 'Done'];
const LOG = 'Change log';
const LOG_HEADERS = ['ID', 'When', 'Who', 'Tab', 'Record', 'Field', 'Before', 'After', 'Undone'];
const ZONE = 'America/New_York';
const FIELDS = {status: 'Status', nextStep: 'Next step', overseer: 'Overseer'};

function doPost(event) {
  let result;
  try {
    const props = PropertiesService.getScriptProperties();
    const envelope = JSON.parse(event.postData.contents);
    authenticate_(envelope, props.getProperty('SECRET'));
    const request = JSON.parse(envelope.body);
    const mode = props.getProperty('MODE');
    if (mode !== 'READ' && mode !== 'WRITE') throw Error('off');
    const book = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
    if (request.action === 'list') {
      result = {data: Object.assign(list_(book), {canWrite: mode === 'WRITE'})};
    } else {
      if (mode !== 'WRITE') throw Error('read_only');
      const lock = LockService.getScriptLock();
      if (!lock.tryLock(15000)) throw Error('busy');
      try {
        result = {data: write_(book, request)};
        SpreadsheetApp.flush();
      } finally {
        lock.releaseLock();
      }
    }
  } catch (error) {
    const known = ['unauthorized', 'expired', 'off', 'read_only', 'busy', 'not_found', 'ambiguous', 'changed', 'invalid', 'not_set_up', 'already_undone'];
    const code = String(error && error.message);
    result = {error: known.indexOf(code) >= 0 ? code : 'failed'};
    if (result.error === 'failed') console.error(error);
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function authenticate_(envelope, secret) {
  if (!secret || secret.length < 32 || typeof envelope.body !== 'string') throw Error('unauthorized');
  if (!(Math.abs(Date.now() - Number(envelope.ts)) < 300000)) throw Error('expired');
  const expected = Utilities.base64Encode(Utilities.computeHmacSha256Signature(envelope.ts + '.' + envelope.body, secret, Utilities.Charset.UTF_8));
  const given = String(envelope.sig);
  let diff = expected.length ^ given.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  if (diff) throw Error('unauthorized');
}

function table_(book, name) {
  const sheet = book.getSheetByName(name);
  if (!sheet) return null;
  const rows = sheet.getDataRange().getDisplayValues();
  return {sheet: sheet, name: name, headers: rows[0].map(function (h) { return h.trim(); }), rows: rows.slice(1)};
}

function cell_(table, row, header) {
  const index = table.headers.indexOf(header);
  return index < 0 ? '' : String(row[index]).trim();
}

// Check-in headers look like "Sat Dec 12 check-in" and carry no year. The
// current one is the latest that has started, or the first if none has.
function checkInHeader_(headers, today) {
  const dated = headers.map(function (header) {
    const match = /([A-Z][a-z]{2}) (\d{1,2}) check-in$/.exec(header);
    if (!match) return null;
    const options = [-1, 0, 1].map(function (shift) {
      return new Date(match[1] + ' ' + match[2] + ', ' + (today.getFullYear() + shift));
    });
    options.sort(function (a, b) { return Math.abs(a - today) - Math.abs(b - today); });
    return {header: header, date: options[0]};
  }).filter(Boolean).sort(function (a, b) { return a.date - b.date; });
  const started = dated.filter(function (item) { return item.date <= today; });
  const current = started.length ? started[started.length - 1] : dated[0];
  return current ? current.header : '';
}

function version_(table, row, checkIn) {
  const text = JSON.stringify(['Business', 'Status', 'Notes', 'Next step', 'Overseer', checkIn].map(function (h) { return cell_(table, row, h); }));
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8)).slice(0, 16);
}

function lines_(text) {
  return text.split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
}

function options_(table, header) {
  const index = table.headers.indexOf(header);
  if (index < 0) return [];
  const rule = table.sheet.getRange(2, index + 1).getDataValidation();
  const values = rule ? rule.getCriteriaValues()[0] : [];
  return Array.isArray(values) ? values.map(String) : [];
}

// Owner and student phone numbers and emails are left out on purpose. Anyone
// who needs to contact someone opens the sheet.
function list_(book) {
  const today = new Date();
  const projects = [];
  const options = {};
  TABS.forEach(function (name) {
    const table = table_(book, name);
    if (!table) return;
    const checkIn = checkInHeader_(table.headers, today);
    options[name] = {status: options_(table, 'Status'), overseer: options_(table, 'Overseer')};
    table.rows.forEach(function (row, index) {
      const business = cell_(table, row, 'Business');
      if (!business) return;
      projects.push({
        tab: name, business: business, row: index + 2, version: version_(table, row, checkIn),
        focus: name === TABS[0] ? 'Social & content' : (cell_(table, row, 'Track') || 'Finance & grants'),
        wants: cell_(table, row, 'What they want'), owner: cell_(table, row, 'Owner'),
        students: lines_(cell_(table, row, 'Students')), overseer: cell_(table, row, 'Overseer'),
        hasOverseer: table.headers.indexOf('Overseer') >= 0,
        status: cell_(table, row, 'Status'), nextStep: cell_(table, row, 'Next step'),
        notes: lines_(cell_(table, row, 'Notes')),
        checkInLabel: checkIn, checkIn: checkIn ? cell_(table, row, checkIn) : '',
      });
    });
  });
  const work = table_(book, DELIVERABLES);
  const log = table_(book, LOG);
  return {
    sheetUrl: book.getUrl(), options: options, projects: projects,
    deliverableStatuses: DELIVERABLE_STATUSES, ready: !!(work && log),
    deliverables: work ? work.rows.filter(function (row) { return cell_(work, row, 'ID'); }).map(function (row) {
      return {id: cell_(work, row, 'ID'), business: cell_(work, row, 'Business'), title: cell_(work, row, 'Deliverable'),
        assignedTo: cell_(work, row, 'Assigned to'), due: cell_(work, row, 'Due'), status: cell_(work, row, 'Status'),
        link: cell_(work, row, 'Link')};
    }) : [],
    changes: log ? log.rows.slice(-40).reverse().map(function (row) {
      return {id: cell_(log, row, 'ID'), when: cell_(log, row, 'When'), who: cell_(log, row, 'Who'),
        record: cell_(log, row, 'Record'), field: cell_(log, row, 'Field'), undone: !!cell_(log, row, 'Undone')};
    }) : [],
  };
}

function write_(book, request) {
  const log = table_(book, LOG);
  if (!log || !table_(book, DELIVERABLES)) throw Error('not_set_up');
  const who = clean_(request.who, 120, true);
  if (request.action === 'update') return update_(book, log, who, request);
  if (request.action === 'addDeliverable') return addDeliverable_(book, log, who, request);
  if (request.action === 'updateDeliverable') return updateDeliverable_(book, log, who, request);
  if (request.action === 'undo') return undo_(book, log, who, request);
  throw Error('invalid');
}

function clean_(value, max, required) {
  if (value !== undefined && value !== null && typeof value !== 'string') throw Error('invalid');
  const text = String(value || '').replace(/\r/g, '').trim();
  if (text.length > max || (required && !text)) throw Error('invalid');
  return text;
}

// A leading apostrophe makes Sheets keep the rest as text instead of a formula.
function literal_(text) {
  return /^[=+\-@']/.test(text) ? "'" + text : text;
}

function findRow_(table, header, value) {
  const hits = [];
  table.rows.forEach(function (row, index) { if (cell_(table, row, header) === value) hits.push(index); });
  if (!hits.length) throw Error('not_found');
  if (hits.length > 1) throw Error('ambiguous');
  return hits[0];
}

function update_(book, log, who, request) {
  if (TABS.indexOf(request.tab) < 0) throw Error('invalid');
  const table = table_(book, request.tab);
  if (!table) throw Error('not_found');
  const index = findRow_(table, 'Business', clean_(request.business, 300, true));
  const row = table.rows[index];
  const checkIn = checkInHeader_(table.headers, new Date());
  if (version_(table, row, checkIn) !== request.version) throw Error('changed');
  const changes = request.changes || {};
  const edits = [];
  Object.keys(FIELDS).forEach(function (key) {
    if (changes[key] === undefined) return;
    const header = FIELDS[key];
    if (table.headers.indexOf(header) < 0) throw Error('invalid');
    const next = clean_(changes[key], 500, key === 'status');
    const allowed = key === 'nextStep' ? null : options_(table, header);
    if (allowed && next && allowed.indexOf(next) < 0) throw Error('invalid');
    if (next !== cell_(table, row, header)) edits.push({header: header, value: next});
  });
  const stamp = Utilities.formatDate(new Date(), ZONE, 'MMM d');
  [['note', 'Notes'], ['checkIn', checkIn]].forEach(function (pair) {
    const text = clean_(changes[pair[0]], 2000, false).replace(/\n+/g, ' ');
    if (!text) return;
    if (!pair[1] || table.headers.indexOf(pair[1]) < 0) throw Error('invalid');
    edits.push({header: pair[1], append: stamp + ': ' + text});
  });
  if (!edits.length) throw Error('invalid');
  edits.forEach(function (edit) {
    const range = table.sheet.getRange(index + 2, table.headers.indexOf(edit.header) + 1);
    const before = cell_(table, row, edit.header);
    let after = edit.value;
    if (edit.append) {
      after = before ? before + '\n' + edit.append : edit.append;
      append_(range, after, edit.append);
    } else {
      range.setValue(literal_(after));
    }
    record_(log, who, table.name, request.business, edit.header, before, after);
  });
  return {changed: edits.length};
}

// Rebuilding the rich text keeps links people added inside a notes cell.
function append_(range, after, addition) {
  const old = range.getRichTextValue();
  const oldText = old ? old.getText() : '';
  if (!oldText) { range.setValue(after); return; }
  const builder = SpreadsheetApp.newRichTextValue().setText(oldText + '\n' + addition);
  old.getRuns().forEach(function (run) {
    if (run.getStartIndex() === run.getEndIndex()) return;
    builder.setTextStyle(run.getStartIndex(), run.getEndIndex(), run.getTextStyle());
    if (run.getLinkUrl()) builder.setLinkUrl(run.getStartIndex(), run.getEndIndex(), run.getLinkUrl());
  });
  range.setRichTextValue(builder.build());
}

function record_(log, who, tab, record, field, before, after) {
  log.sheet.appendRow([Utilities.getUuid(), Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd HH:mm'), who, tab, record, field, before, after, ''].map(function (value) {
    return literal_(String(value));
  }));
}

function deliverable_(book, input, partial) {
  const out = {};
  if (!partial || input.title !== undefined) out.Deliverable = clean_(input.title, 300, true);
  if (!partial || input.assignedTo !== undefined) out['Assigned to'] = clean_(input.assignedTo, 300, false);
  if (!partial || input.due !== undefined) {
    out.Due = clean_(input.due, 10, false);
    if (out.Due && !/^\d{4}-\d{2}-\d{2}$/.test(out.Due)) throw Error('invalid');
  }
  if (!partial || input.status !== undefined) {
    out.Status = clean_(input.status || 'To do', 20, true);
    if (DELIVERABLE_STATUSES.indexOf(out.Status) < 0) throw Error('invalid');
  }
  if (!partial || input.link !== undefined) {
    out.Link = clean_(input.link, 1000, false);
    if (out.Link && !/^https:\/\//.test(out.Link)) throw Error('invalid');
  }
  return out;
}

function addDeliverable_(book, log, who, request) {
  const business = clean_(request.business, 300, true);
  const known = TABS.some(function (name) {
    const table = table_(book, name);
    return table && table.rows.some(function (row) { return cell_(table, row, 'Business') === business; });
  });
  if (!known) throw Error('not_found');
  const work = table_(book, DELIVERABLES);
  const values = deliverable_(book, request, false);
  values.ID = Utilities.getUuid().slice(0, 8);
  values.Business = business;
  values.Updated = Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd');
  work.sheet.appendRow(work.headers.map(function (header) { return literal_(String(values[header] || '')); }));
  record_(log, who, DELIVERABLES, values.ID, 'Added', '', values.Deliverable);
  return {id: values.ID};
}

function updateDeliverable_(book, log, who, request) {
  const work = table_(book, DELIVERABLES);
  const id = clean_(request.id, 40, true);
  const index = findRow_(work, 'ID', id);
  const values = deliverable_(book, request, true);
  const expected = request.expected || {};
  const names = {Deliverable: 'title', 'Assigned to': 'assignedTo', Due: 'due', Status: 'status', Link: 'link'};
  const edits = Object.keys(values).filter(function (header) { return values[header] !== cell_(work, work.rows[index], header); });
  edits.forEach(function (header) {
    if (String(expected[names[header]] || '') !== cell_(work, work.rows[index], header)) throw Error('changed');
  });
  edits.forEach(function (header) {
    work.sheet.getRange(index + 2, work.headers.indexOf(header) + 1).setValue(literal_(values[header]));
    record_(log, who, DELIVERABLES, id, header, cell_(work, work.rows[index], header), values[header]);
  });
  work.sheet.getRange(index + 2, work.headers.indexOf('Updated') + 1).setValue(Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd'));
  return {changed: edits.length};
}

function undo_(book, log, who, request) {
  const logIndex = findRow_(log, 'ID', clean_(request.id, 60, true));
  const entry = log.rows[logIndex];
  if (cell_(log, entry, 'Undone')) throw Error('already_undone');
  const tab = cell_(log, entry, 'Tab');
  const field = cell_(log, entry, 'Field');
  if (field === 'Added') throw Error('invalid');
  const table = table_(book, tab);
  if (!table || table.headers.indexOf(field) < 0) throw Error('not_found');
  const index = findRow_(table, tab === DELIVERABLES ? 'ID' : 'Business', cell_(log, entry, 'Record'));
  const before = cell_(log, entry, 'Before');
  const after = cell_(log, entry, 'After');
  if (cell_(table, table.rows[index], field) !== after) throw Error('changed');
  const range = table.sheet.getRange(index + 2, table.headers.indexOf(field) + 1);
  const rich = range.getRichTextValue();
  if (before && rich && rich.getText().trim() === after && after.indexOf(before + '\n') === 0) {
    trim_(range, rich, before.length + rich.getText().indexOf(before));
  } else {
    range.setValue(literal_(before));
  }
  log.sheet.getRange(logIndex + 2, log.headers.indexOf('Undone') + 1).setValue(Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd HH:mm') + ' ' + who);
  return {changed: 1};
}

function trim_(range, rich, length) {
  const builder = SpreadsheetApp.newRichTextValue().setText(rich.getText().slice(0, length));
  rich.getRuns().forEach(function (run) {
    const end = Math.min(run.getEndIndex(), length);
    if (run.getStartIndex() >= end) return;
    builder.setTextStyle(run.getStartIndex(), end, run.getTextStyle());
    if (run.getLinkUrl()) builder.setLinkUrl(run.getStartIndex(), end, run.getLinkUrl());
  });
  range.setRichTextValue(builder.build());
}

// Run once by hand. Adds the two new tabs if they are missing and changes
// nothing else.
function setUpTracker() {
  const book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
  [[DELIVERABLES, DELIVERABLE_HEADERS], [LOG, LOG_HEADERS]].forEach(function (pair) {
    if (book.getSheetByName(pair[0])) return;
    const sheet = book.insertSheet(pair[0], book.getNumSheets());
    sheet.getRange(1, 1, 1, pair[1].length).setValues([pair[1]]).setFontWeight('bold');
    // Plain text keeps dates and names exactly as the portal sent them.
    sheet.getRange(2, 1, sheet.getMaxRows() - 1, pair[1].length).setNumberFormat('@');
    sheet.setFrozenRows(1);
  });
}
