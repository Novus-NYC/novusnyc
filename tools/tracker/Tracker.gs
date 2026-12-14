// Lets the members portal read the marketing tracker and make checked edits to
// it. The sheet stays the only record; nothing is copied elsewhere.
//
// Script properties: SHEET_ID, SECRET (shared with the portal), MODE.
// MODE is OFF, READ or WRITE. Anything else counts as OFF.

const TABS = ['Marketing Projects', 'Finance & Grants Projects'];
const LEADS = 'Open Leads';
// Plain lists. The first column names the row.
const LISTS = [LEADS, 'People', 'Chicago Ambassadors', 'WhatsApp Groups', 'WhatsApp Numbers'];
const PRIVATE = ['Email', 'Owner email', 'Owner phone', 'WhatsApp', 'Old invite link', 'New invite link'];
const DELIVERABLES = 'Deliverables';
const DELIVERABLE_HEADERS = ['ID', 'Business', 'Deliverable', 'Assigned to', 'Due', 'Status', 'Link', 'Updated'];
const DELIVERABLE_STATUSES = ['To do', 'In progress', 'In review', 'Done'];
const LOG = 'Change log';
const LOG_HEADERS = ['ID', 'When', 'Who', 'Tab', 'Record', 'Field', 'Before', 'After', 'Undone'];
const ZONE = 'America/New_York';
// The two project tabs name one column differently, so each field lists the
// headers it can have.
const FIELDS = {
  status: ['Status'], overseer: ['Overseer'], nextStep: ['Next step'], track: ['Track'],
  wants: ['What they want'], owner: ['Owner'], ownerEmail: ['Owner email'], ownerPhone: ['Owner phone'],
  neighborhood: ['Neighborhood'], referredBy: ['Referred by (cc on intros)', 'Referred by'],
  students: ['Students'], studentEmails: ['Student emails'], studentWhatsApp: ['Student WhatsApp'],
  whatsappGroup: ['Project WhatsApp group'],
};
const DROPDOWNS = ['status', 'overseer'];
const DETAILS = Object.keys(FIELDS).filter(function (key) { return ['status', 'overseer', 'nextStep'].indexOf(key) < 0; });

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
    } else if (request.action === 'table') {
      result = {data: Object.assign(listTable_(book, request), {canWrite: mode === 'WRITE'})};
    } else if (request.action === 'row') {
      result = {data: row_(book, request)};
    } else if (request.action === 'details') {
      result = {data: details_(book, request)};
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
    const known = ['unauthorized', 'expired', 'off', 'read_only', 'busy', 'not_found', 'ambiguous', 'changed', 'invalid', 'duplicate', 'not_set_up', 'already_undone'];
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

function header_(table, key) {
  return FIELDS[key].filter(function (name) { return table.headers.indexOf(name) >= 0; })[0] || '';
}

// Check-in headers look like "Sat Dec 12 check-in" and carry no year. The
// current one is the latest that has started, or the first if none has. Once
// the newest is a week old this names the next one, which the first check-in
// saved that week adds to the sheet.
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
  if (!started.length) return dated.length ? dated[0].header : '';
  const current = started[started.length - 1];
  const next = new Date(current.date);
  while (true) {
    const after = new Date(next);
    after.setDate(after.getDate() + 7);
    if (after > today) break;
    next.setTime(after.getTime());
  }
  return next.getTime() === current.date.getTime() ? current.header : Utilities.formatDate(next, ZONE, 'EEE MMM d') + ' check-in';
}

function addCheckInColumn_(table, header) {
  let last = -1;
  table.headers.forEach(function (name, index) { if (/ check-in$/.test(name)) last = index; });
  table.sheet.insertColumnAfter(last + 1);
  put_(table.sheet.getRange(1, last + 2), header);
  table.headers.splice(last + 1, 0, header);
  table.rows.forEach(function (row) { row.splice(last + 1, 0, ''); });
}

// Covers the whole row, so an edit is refused if any cell in it has changed.
function version_(row) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(row), Utilities.Charset.UTF_8)).slice(0, 16);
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

// Phone and email columns are left out on purpose. They load for one project at
// a time, when someone opens its details.
function list_(book) {
  const today = new Date();
  const projects = [];
  const options = {};
  TABS.forEach(function (name) {
    const table = table_(book, name);
    if (!table) return;
    const checkIn = checkInHeader_(table.headers, today);
    options[name] = {
      status: options_(table, 'Status'), overseer: options_(table, 'Overseer'),
      details: DETAILS.filter(function (key) { return header_(table, key); }),
    };
    table.rows.forEach(function (row, index) {
      const business = cell_(table, row, 'Business');
      if (!business) return;
      projects.push({
        tab: name, business: business, row: index + 2, version: version_(row),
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
    changes: changes_(log, TABS.concat(DELIVERABLES)),
  };
}

function changes_(log, tabs) {
  if (!log) return [];
  return log.rows.filter(function (row) { return tabs.indexOf(cell_(log, row, 'Tab')) >= 0; }).slice(-40).reverse().map(function (row) {
    return {id: cell_(log, row, 'ID'), when: cell_(log, row, 'When'), who: cell_(log, row, 'Who'),
      record: cell_(log, row, 'Record'), field: cell_(log, row, 'Field'), undone: !!cell_(log, row, 'Undone')};
  });
}

function listed_(book, request) {
  if (LISTS.indexOf(request.tab) < 0) throw Error('invalid');
  const table = table_(book, request.tab);
  if (!table) throw Error('not_found');
  return table;
}

// Some dropdowns only suggest, and one sits on the wrong column. A list is
// "fixed" when everything already in the column is on it, and ignored when
// nothing is.
function columns_(table) {
  const rules = table.sheet.getRange(2, 1, 1, table.headers.length).getDataValidations()[0];
  return table.headers.map(function (name, index) {
    const given = rules[index] ? rules[index].getCriteriaValues()[0] : [];
    const options = Array.isArray(given) ? given.map(String) : [];
    const used = table.rows.map(function (row) { return String(row[index]).trim(); }).filter(Boolean);
    const known = used.filter(function (value) { return options.indexOf(value) >= 0; }).length;
    const useful = options.length > 0 && (known > 0 || !used.length);
    return {name: name, options: useful ? options : [], fixed: useful && known === used.length, hidden: PRIVATE.indexOf(name) >= 0};
  }).filter(function (column) { return column.name; });
}

// Private columns say only whether they are filled in. The values load with
// row_, one row at a time.
function listTable_(book, request) {
  const table = listed_(book, request);
  const columns = columns_(table);
  const log = table_(book, LOG);
  return {
    sheetUrl: book.getUrl(), ready: !!log, columns: columns, changes: changes_(log, [table.name]),
    rows: table.rows.filter(function (row) { return String(row[0]).trim(); }).map(function (row) {
      const cells = {};
      columns.forEach(function (column) {
        const value = cell_(table, row, column.name);
        if (value) cells[column.name] = column.hidden ? 'On file' : value;
      });
      return cells;
    }),
  };
}

function row_(book, request) {
  const table = listed_(book, request);
  const row = table.rows[findRow_(table, table.headers[0], clean_(request.key, 300, true))];
  const cells = {};
  table.headers.forEach(function (name) { if (name) cells[name] = cell_(table, row, name); });
  return {version: version_(row), cells: cells};
}

function details_(book, request) {
  if (TABS.indexOf(request.tab) < 0) throw Error('invalid');
  const table = table_(book, request.tab);
  if (!table) throw Error('not_found');
  const row = table.rows[findRow_(table, 'Business', clean_(request.business, 300, true))];
  const fields = {};
  DETAILS.forEach(function (key) {
    const header = header_(table, key);
    if (header) fields[key] = cell_(table, row, header);
  });
  return {version: version_(row), fields: fields};
}

function write_(book, request) {
  const log = table_(book, LOG);
  if (!log || !table_(book, DELIVERABLES)) throw Error('not_set_up');
  const who = clean_(request.who, 120, true);
  if (request.action === 'update') return update_(book, log, who, request);
  if (request.action === 'addProject') return addProject_(book, log, who, request);
  if (request.action === 'updateRow') return updateRow_(book, log, who, request);
  if (request.action === 'addRow') return addRow_(book, log, who, request);
  if (request.action === 'removeRow') return removeRow_(book, log, who, request);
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

// The leading apostrophe is Sheets' own mark for text and isn't part of the
// value. Without it "=1+1" becomes a formula, "Dec 12" a date and a phone
// number a sum. Setting plain rich text doesn't prevent that.
//
// Short whole numbers and ISO dates go in as they are, so Hours / week and Form
// date still sort with the ones people typed.
function text_(value) {
  return !value || /^(0|[1-9]\d{0,5}|\d{4}-\d{2}-\d{2})$/.test(value) ? value : "'" + value;
}

function put_(range, value) {
  if (value) range.setValue(text_(value));
  else range.clearContent();
}

function appendText_(sheet, rows) {
  const row = sheet.getLastRow() + 1;
  const missing = row + rows.length - 1 - sheet.getMaxRows();
  if (missing > 0) sheet.insertRowsAfter(sheet.getMaxRows(), missing);
  sheet.getRange(row, 1, rows.length, rows[0].length).setValues(rows.map(function (values) { return values.map(text_); }));
}

function field_(table, key, value) {
  const header = header_(table, key);
  if (!header) throw Error('invalid');
  const next = clean_(value, DETAILS.indexOf(key) < 0 ? 500 : 2000, key === 'status');
  if (DROPDOWNS.indexOf(key) >= 0 && next && options_(table, header).indexOf(next) < 0) throw Error('invalid');
  return {header: header, value: next};
}

function stamped_(value) {
  const text = clean_(value, 2000, false).replace(/\n+/g, ' ');
  return text && Utilities.formatDate(new Date(), ZONE, 'MMM d') + ': ' + text;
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
  if (version_(row) !== request.version) throw Error('changed');
  const changes = request.changes || {};
  const edits = [];
  Object.keys(FIELDS).forEach(function (key) {
    if (changes[key] === undefined) return;
    const edit = field_(table, key, changes[key]);
    if (edit.value !== cell_(table, row, edit.header)) edits.push(edit);
  });
  [['note', 'Notes'], ['checkIn', checkIn]].forEach(function (pair) {
    const line = stamped_(changes[pair[0]]);
    if (!line) return;
    if (!pair[1]) throw Error('invalid');
    edits.push({header: pair[1], append: line});
  });
  if (!edits.length) throw Error('invalid');
  if (edits.some(function (edit) { return edit.header === checkIn; }) && table.headers.indexOf(checkIn) < 0) addCheckInColumn_(table, checkIn);
  record_(log, who, table.name, request.business, apply_(table, index, edits));
  return {changed: edits.length};
}

function apply_(table, index, edits) {
  return edits.map(function (edit) {
    const range = table.sheet.getRange(index + 2, table.headers.indexOf(edit.header) + 1);
    const before = cell_(table, table.rows[index], edit.header);
    let after = edit.value;
    if (edit.append) {
      after = before ? before + '\n' + edit.append : edit.append;
      append_(range, after, edit.append);
    } else {
      put_(range, after);
    }
    return {field: edit.header, before: before, after: after};
  });
}

function insert_(table, cells) {
  const target = Math.max(table.rows.length + 1, 2);
  if (table.rows.length) table.sheet.insertRowBefore(target);
  table.sheet.getRange(target, 1, 1, table.headers.length).setValues([table.headers.map(function (name) { return text_(cells[name] || ''); })]);
}

function hasKey_(table, key) {
  return table.rows.some(function (row) { return String(row[0]).trim().toLowerCase() === key.toLowerCase(); });
}

// Notes is a running log, so it is only ever added to.
function cells_(table, given) {
  const columns = columns_(table);
  return Object.keys(given || {}).map(function (name) {
    const column = columns.filter(function (item) { return item.name === name; })[0];
    if (!column || name === 'Notes') throw Error('invalid');
    const isKey = name === table.headers[0];
    const value = clean_(given[name], isKey ? 300 : 2000, isKey);
    return {header: name, value: value, column: column};
  });
}

function allowed_(edit) {
  if (edit.value && edit.column.fixed && edit.column.options.indexOf(edit.value) < 0) throw Error('invalid');
}

function updateRow_(book, log, who, request) {
  const table = listed_(book, request);
  const key = clean_(request.key, 300, true);
  const index = findRow_(table, table.headers[0], key);
  const row = table.rows[index];
  if (version_(row) !== request.version) throw Error('changed');
  const edits = cells_(table, request.cells).filter(function (edit) { return edit.value !== cell_(table, row, edit.header); });
  edits.forEach(allowed_);
  const renamed = edits.filter(function (edit) { return edit.header === table.headers[0]; })[0];
  if (renamed && renamed.value.toLowerCase() !== key.toLowerCase() && hasKey_(table, renamed.value)) throw Error('duplicate');
  const line = stamped_(request.note);
  if (line) {
    if (table.headers.indexOf('Notes') < 0) throw Error('invalid');
    edits.push({header: 'Notes', append: line});
  }
  if (!edits.length) throw Error('invalid');
  // Logged under the new name, which is the one undo has to find.
  record_(log, who, table.name, renamed ? renamed.value : key, apply_(table, index, edits));
  return {changed: edits.length};
}

function addRow_(book, log, who, request) {
  const table = listed_(book, request);
  const values = {};
  cells_(table, request.cells).forEach(function (edit) { allowed_(edit); values[edit.header] = edit.value; });
  const key = clean_(values[table.headers[0]], 300, true);
  if (hasKey_(table, key)) throw Error('duplicate');
  const line = stamped_(request.note);
  if (line && table.headers.indexOf('Notes') < 0) throw Error('invalid');
  if (line) values.Notes = line;
  insert_(table, values);
  record_(log, who, table.name, key, [{field: 'Added', before: '', after: key}]);
  return {changed: 1};
}

// The whole row goes into the Change log, which is what undo puts back.
function removeRow_(book, log, who, request) {
  const table = listed_(book, request);
  const key = clean_(request.key, 300, true);
  const index = findRow_(table, table.headers[0], key);
  if (version_(table.rows[index]) !== request.version) throw Error('changed');
  const cells = {};
  table.headers.forEach(function (name) { if (name && cell_(table, table.rows[index], name)) cells[name] = cell_(table, table.rows[index], name); });
  record_(log, who, table.name, key, [{field: 'Removed', before: JSON.stringify(cells), after: ''}]);
  table.sheet.deleteRow(index + 2);
  return {changed: 1};
}

// The row goes in just above the last one, so the sheet's filter, colors and
// dropdowns stretch to cover it.
function addProject_(book, log, who, request) {
  if (TABS.indexOf(request.tab) < 0) throw Error('invalid');
  const table = table_(book, request.tab);
  if (!table) throw Error('not_found');
  const business = clean_(request.business, 300, true);
  if (TABS.some(function (name) {
    const other = table_(book, name);
    return other && other.rows.some(function (row) { return cell_(other, row, 'Business').toLowerCase() === business.toLowerCase(); });
  })) throw Error('duplicate');
  const given = request.fields || {};
  const cells = [{header: 'Business', value: business}, field_(table, 'status', given.status)];
  Object.keys(FIELDS).forEach(function (key) {
    if (key !== 'status' && given[key]) cells.push(field_(table, key, given[key]));
  });
  // A lead that becomes a project brings its notes and leaves Open Leads. Cells
  // with no column on the project tab are kept as a note.
  const leads = request.lead && table_(book, LEADS);
  const lead = leads && leads.rows[findRow_(leads, 'Business', clean_(request.lead.key, 300, true))];
  if (lead && version_(lead) !== request.lead.version) throw Error('changed');
  const extra = !lead ? [] : ['What they want', 'Neighborhood', 'Form date', 'Priority'].filter(function (name) {
    return table.headers.indexOf(name) < 0 && cell_(leads, lead, name);
  }).map(function (name) { return name + ': ' + cell_(leads, lead, name); });
  cells.push({header: 'Notes', value: [lead ? cell_(leads, lead, 'Notes') : '', stamped_(extra.length ? 'From Open Leads. ' + extra.join('. ') : ''), stamped_(given.note)].filter(Boolean).join('\n')});
  const values = {};
  cells.forEach(function (cell) { values[cell.header] = cell.value; });
  insert_(table, values);
  record_(log, who, table.name, business, [{field: 'Added', before: '', after: business}]);
  if (lead) removeRow_(book, log, who, {tab: LEADS, key: request.lead.key, version: request.lead.version});
  return {changed: 1};
}

// Rebuilding the rich text keeps links people added inside a notes cell.
function append_(range, after, addition) {
  const old = range.getRichTextValue();
  const oldText = old ? old.getText() : '';
  if (!oldText) { put_(range, after); return; }
  const builder = SpreadsheetApp.newRichTextValue().setText(oldText + '\n' + addition);
  old.getRuns().forEach(function (run) {
    if (run.getStartIndex() === run.getEndIndex()) return;
    builder.setTextStyle(run.getStartIndex(), run.getEndIndex(), run.getTextStyle());
    if (run.getLinkUrl()) builder.setLinkUrl(run.getStartIndex(), run.getEndIndex(), run.getLinkUrl());
  });
  range.setRichTextValue(builder.build());
}

function record_(log, who, tab, record, changes) {
  const when = Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd HH:mm');
  appendText_(log.sheet, changes.map(function (change) {
    return [Utilities.getUuid(), when, who, tab, record, change.field, change.before, change.after, ''];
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
  appendText_(work.sheet, [work.headers.map(function (header) { return values[header] || ''; })]);
  record_(log, who, DELIVERABLES, values.ID, [{field: 'Added', before: '', after: values.Deliverable}]);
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
    put_(work.sheet.getRange(index + 2, work.headers.indexOf(header) + 1), values[header]);
  });
  if (!edits.length) return {changed: 0};
  record_(log, who, DELIVERABLES, id, edits.map(function (header) {
    return {field: header, before: cell_(work, work.rows[index], header), after: values[header]};
  }));
  work.sheet.getRange(index + 2, work.headers.indexOf('Updated') + 1).setValue(text_(Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd')));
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
  if (table && field === 'Removed') {
    if (hasKey_(table, cell_(log, entry, 'Record'))) throw Error('duplicate');
    insert_(table, JSON.parse(cell_(log, entry, 'Before')));
    undone_(log, logIndex, who);
    return {changed: 1};
  }
  if (!table || table.headers.indexOf(field) < 0) throw Error('not_found');
  const index = findRow_(table, table.headers[0], cell_(log, entry, 'Record'));
  const before = cell_(log, entry, 'Before');
  const after = cell_(log, entry, 'After');
  if (cell_(table, table.rows[index], field) !== after) throw Error('changed');
  const range = table.sheet.getRange(index + 2, table.headers.indexOf(field) + 1);
  const rich = range.getRichTextValue();
  if (before && rich && rich.getText().trim() === after && after.indexOf(before + '\n') === 0) {
    trim_(range, rich, before.length + rich.getText().indexOf(before));
  } else {
    put_(range, before);
  }
  undone_(log, logIndex, who);
  return {changed: 1};
}

function undone_(log, logIndex, who) {
  put_(log.sheet.getRange(logIndex + 2, log.headers.indexOf('Undone') + 1), Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd HH:mm') + ' ' + who);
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
