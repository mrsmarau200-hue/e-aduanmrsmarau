/**
 * Sistem Aduan Kerosakan — Google Apps Script
 * Data ICT dan Teknikal disimpan dalam DUA Google Sheet berasingan.
 * Setiap aduan baharu dihantar melalui email kepada PIC unit berkenaan.
 *
 * LANGKAH PERTAMA: isi TETAPAN di bawah, kemudian jalankan fungsi `setup` sekali.
 */
const TETAPAN = {
  NAMA_SISTEM: 'Sistem Aduan Kerosakan',
  ict: {
    nama: 'ICT', prefix: 'ICT',
    emailPIC: ['pic.ict@contoh.com'],          // boleh lebih dari satu email
    pin: '1111',                               // PIN staf ICT (tukar!)
    sub: ['Komputer / Laptop', 'Pencetak', 'Rangkaian & WiFi', 'Perisian / Akaun', 'Projektor', 'Lain-lain']
  },
  tek: {
    nama: 'Teknikal', prefix: 'TEK',
    emailPIC: ['pic.teknikal@contoh.com'],
    pin: '2222',                               // PIN staf Teknikal (tukar!)
    sub: ['Elektrik (soket, suis, pendawaian)', 'Lampu', 'Penghawa dingin / Kipas', 'Paip & Tandas',
          'Bangunan (bumbung, dinding, lantai, siling)', 'Pintu, Tingkap & Kunci', 'Perabot', 'Lain-lain']
  }
};

const LAJUR = ['Tiket', 'Tarikh', 'Status', 'Keutamaan', 'Jenis', 'Nama', 'Telefon', 'Jabatan', 'Lokasi', 'Keterangan', 'Catatan staf', 'Sejarah'];
const STATUS = ['Baru', 'Dalam Tindakan', 'Selesai'];

/** Jalankan SEKALI: cipta dua Google Sheet berasingan dan simpan ID-nya. */
function setup() {
  const p = PropertiesService.getScriptProperties();
  ['ict', 'tek'].forEach(k => {
    if (p.getProperty('SHEET_' + k)) return;
    const ss = SpreadsheetApp.create('Aduan ' + TETAPAN[k].nama + ' — ' + TETAPAN.NAMA_SISTEM);
    const sh = ss.getSheets()[0];
    sh.setName('Aduan');
    sh.appendRow(LAJUR);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, LAJUR.length).setFontWeight('bold');
    p.setProperty('SHEET_' + k, ss.getId());
    Logger.log(TETAPAN[k].nama + ': ' + ss.getUrl());
  });
  MailApp.getRemainingDailyQuota(); // minta kebenaran email semasa setup
}

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle(TETAPAN.NAMA_SISTEM)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function sheet_(k) {
  if (!TETAPAN[k]) throw new Error('Kategori tidak sah');
  const id = PropertiesService.getScriptProperties().getProperty('SHEET_' + k);
  if (!id) throw new Error('Sistem belum disediakan. Jalankan fungsi setup.');
  return SpreadsheetApp.openById(id).getSheetByName('Aduan');
}
const str_ = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 500);
const pad_ = n => ('000' + n).slice(-4);
const tz_ = () => Session.getScriptTimeZone();

function baris_(r) {
  let sej = [];
  try { sej = JSON.parse(r[11] || '[]'); } catch (e) {}
  return {
    tiket: r[0], dicipta: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), status: r[2], keutamaan: r[3],
    subkategori: r[4], nama: r[5], tel: String(r[6]), jabatan: r[7], lokasi: r[8], keterangan: r[9], catatan: r[10], sejarah: sej
  };
}

/** Dipanggil oleh borang pengadu. */
function hantarAduan(k, d) {
  const c = TETAPAN[k];
  if (!c) throw new Error('Kategori tidak sah');
  const v = {
    sub: str_(d.subkategori, 100), nama: str_(d.nama, 100), tel: str_(d.tel, 30), jab: str_(d.jabatan, 100),
    lok: str_(d.lokasi, 200), ket: str_(d.keterangan, 2000), pri: ['Rendah', 'Sederhana', 'Tinggi'].indexOf(d.keutamaan) > -1 ? d.keutamaan : 'Sederhana'
  };
  if (c.sub.indexOf(v.sub) < 0) throw new Error('Jenis kerosakan tidak sah');
  if (!v.nama || !v.tel || !v.lok || !v.ket) throw new Error('Maklumat tidak lengkap');

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let tiket, now = new Date();
  try {
    const sh = sheet_(k);
    const p = PropertiesService.getScriptProperties();
    const n = Number(p.getProperty('KIRAAN_' + k) || 0) + 1;
    p.setProperty('KIRAAN_' + k, String(n));
    tiket = c.prefix + '-' + pad_(n);
    const sej = JSON.stringify([{ s: 'Baru', t: now.toISOString() }]);
    // Tanda ' di depan supaya Sheets tidak menukar teks kepada formula/nombor
    sh.appendRow([tiket, now, 'Baru', v.pri, v.sub, "'" + v.nama, "'" + v.tel, "'" + v.jab, "'" + v.lok, "'" + v.ket, '', sej]);
  } finally { lock.releaseLock(); }

  try { emailPIC_(k, tiket, v, now); } catch (e) { console.error('Email gagal: ' + e); }
  return tiket;
}

function emailPIC_(k, tiket, v, now) {
  const c = TETAPAN[k];
  const to = (c.emailPIC || []).filter(String).join(',');
  if (!to) return;
  const url = ScriptApp.getService().getUrl();
  const h = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const rows = [['No. tiket', tiket], ['Jenis', v.sub], ['Lokasi', v.lok], ['Keutamaan', v.pri], ['Pengadu', v.nama],
    ['Telefon', v.tel], ['Jabatan', v.jab || '-'], ['Tarikh', Utilities.formatDate(now, tz_(), 'd/M/yyyy h:mm a')], ['Keterangan', v.ket]];
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#101418">' +
    '<h2 style="margin:0 0 12px">Aduan ' + h(c.nama) + ' baharu: ' + h(tiket) + '</h2><table cellpadding="6" style="border-collapse:collapse">' +
    rows.map(r => '<tr><td style="color:#5b6570;vertical-align:top">' + h(r[0]) + '</td><td><b>' + h(r[1]).replace(/\n/g, '<br>') + '</b></td></tr>').join('') +
    '</table>' + (url ? '<p><a href="' + url + '#staf-' + (k === 'ict' ? 'ict' : 'teknikal') + '">Buka papan pemuka staf ' + h(c.nama) + '</a></p>' : '') + '</div>';
  MailApp.sendEmail({
    to: to,
    subject: '[' + (v.pri === 'Tinggi' ? 'SEGERA · ' : '') + 'Aduan ' + c.nama + '] ' + tiket + ' · ' + v.sub + ' · ' + v.lok,
    htmlBody: html,
    name: TETAPAN.NAMA_SISTEM
  });
}

/** Semakan status oleh pengadu (tanpa nombor telefon/nama). */
function semakTiket(no) {
  const m = String(no || '').toUpperCase().replace(/\s/g, '').match(/^(ICT|TEK)-?(\d{1,4})$/);
  if (!m) return null;
  const k = m[1] === 'ICT' ? 'ict' : 'tek';
  const id = m[1] + '-' + pad_(+m[2]);
  const data = sheet_(k).getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id) {
      const r = baris_(data[i]);
      return { tiket: r.tiket, kat: k, status: r.status, subkategori: r.subkategori, lokasi: r.lokasi, dicipta: r.dicipta, catatan: r.catatan, sejarah: r.sejarah };
    }
  }
  return null;
}

function semakPin_(k, pin) {
  if (!TETAPAN[k] || String(pin) !== String(TETAPAN[k].pin)) throw new Error('PIN salah');
}
function loginStaf(k, pin) { semakPin_(k, pin); return true; }

function senaraiAduan(k, pin) {
  semakPin_(k, pin);
  const data = sheet_(k).getDataRange().getValues();
  return data.slice(1).filter(r => r[0]).map(baris_);
}

function kemaskiniAduan(k, pin, tiket, status, catatan) {
  semakPin_(k, pin);
  if (STATUS.indexOf(status) < 0) throw new Error('Status tidak sah');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(k);
    const data = sh.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] !== tiket) continue;
      let sej = [];
      try { sej = JSON.parse(data[i][11] || '[]'); } catch (e) {}
      if (data[i][2] !== status) sej.push({ s: status, t: new Date().toISOString() });
      sh.getRange(i + 1, 3).setValue(status);
      sh.getRange(i + 1, 11).setValue("'" + str_(catatan, 2000));
      sh.getRange(i + 1, 12).setValue(JSON.stringify(sej));
      return baris_(sh.getRange(i + 1, 1, 1, LAJUR.length).getValues()[0]);
    }
    throw new Error('Tiket tidak dijumpai');
  } finally { lock.releaseLock(); }
}
