/* Speicher: jede Person hat ein eigenes Profil mit eigenen Einträgen. Die Nummer des Profils entsteht aus dem Namen,
   deshalb gehört derselbe Name auf zwei Geräten zum selben Profil. */
const LS = { g(k, d = '') { try { const v = localStorage.getItem('warum_' + k); return v == null ? d : v; } catch (e) { return d; } }, s(k, v) { try { v == null ? localStorage.removeItem('warum_' + k) : localStorage.setItem('warum_' + k, String(v)); } catch (e) { } } };
const PROFILE = {}; let ICH = null, dbP = null, dbFehler = false;
const dbAuf = () => dbP || (dbP = new Promise((ok, nein) => { const r = indexedDB.open('warum-lernapp', 1); r.onupgradeneeded = () => r.result.createObjectStore('profile', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); }));
const dbTu = async (m, f) => { const d = await dbAuf(); return new Promise((ok, nein) => { const t = d.transaction('profile', m), q = f(t.objectStore('profile')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => nein(t.error); }); };
async function ladeProfile() { for (const p of await dbTu('readonly', s => s.getAll())) PROFILE[p.id] = p; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } }
async function sichere(p, still) { try { await dbTu('readwrite', s => s.put(p)); dbFehler = false; } catch (e) { if (!dbFehler) melde('Speichern hat nicht geklappt. Ist der Speicher des Geräts voll?'); dbFehler = true; } if (!still && typeof abgleichBald === 'function') abgleichBald(); }
const profilId = na => na.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
const aktiv = p => p && !(p.weg && p.weg >= p.mt);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function pinHash(pin, salz) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('warum:' + salz), iterations: 150000 }, k, 256)); }
async function registriere(na, kl, farbe, pin, bild) {
  const id = profilId(na), alt = PROFILE[id]; if (aktiv(alt)) throw new Error('Diesen Namen gibt es hier schon. Melde dich damit an.');
  const p = { id, na: na.trim().replace(/\s+/g, ' '), kl, farbe, bild: bild || undefined, pin: await pinHash(pin, id), mt: Date.now(), weg: alt ? alt.weg : 0, rec: {}, del: {} }; PROFILE[id] = p; await sichere(p); return p;
}
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function eintrag(o) { const r = { id: neueId(), t: Date.now(), ...o }; ICH.rec[r.id] = r; sichere(ICH); return r; }
function eintragWeg(id) { delete ICH.rec[id]; ICH.del[id] = Date.now(); sichere(ICH); }
/* Zusammenführen zweier Stände derselben Person: nichts geht verloren, bei gleichem Eintrag zählt der neuere */
function fuehreZusammen(a, b) {
  const k = (b.mt || 0) > (a.mt || 0) ? b : a, o = { id: a.id, na: k.na, kl: k.kl, farbe: k.farbe, pin: k.pin, bild: k.bild, mt: k.mt, weg: Math.max(a.weg || 0, b.weg || 0), rec: {}, del: { ...a.del } };
  for (const i in b.del || {}) o.del[i] = Math.max(o.del[i] || 0, b.del[i]);
  for (const q of [a.rec || {}, b.rec || {}]) for (const i in q) { const r = q[i]; if ((o.del[i] || 0) >= r.t || r.t <= o.weg) continue; if (!o.rec[i] || r.t > o.rec[i].t) o.rec[i] = r; }
  return o;
}
const sortiert = x => Array.isArray(x) ? x.map(sortiert) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => { if (x[k] !== undefined) o[k] = sortiert(x[k]); return o; }, {}) : x;
const fassung = p => JSON.stringify(sortiert(p));
/* Lernstand: gemeistert ab 5 richtigen, wenn von den letzten 5 mindestens 4 richtig sind. Danach Wiederholung nach 2, 7, 21, 60, 120 Tagen. */
const TAG = 864e5, ABST = [2, 7, 21, 60, 120];
function stand(p, th) {
  const l = Object.values(p.rec).filter(r => r.k === 'u' && r.th === th).sort((a, b) => a.t - b.t); let ok = 0, m = 0, s = 0, due = 0; const z = [];
  for (const r of l) { if (r.ok) ok++; z.push(r.ok ? 1 : 0); if (z.length > 5) z.shift(); if (!m) { if (ok >= 5 && z.reduce((a, b) => a + b, 0) >= 4) { m = r.t; due = r.t + 2 * TAG; } } else if (r.t >= due) { if (r.ok) { s = Math.min(4, s + 1); due = r.t + ABST[s] * TAG; } else { s = Math.max(0, s - 1); due = r.t + TAG; } } }
  return { ok, zahl: l.length, m, due, faellig: !!m && Date.now() >= due, pz: m ? 100 : Math.min(90, ok * 18) };
}
