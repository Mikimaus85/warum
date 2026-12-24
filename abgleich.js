/* Abgleich über Google Drive (freiwillig). Vor dem Hochladen wird alles mit dem Synchronisationsschlüssel verschlüsselt
   (AES-256-GCM, PBKDF2). Ohne Ordner: versteckter App-Ordner des eigenen Kontos. Mit Ordner: gemeinsamer, freigegebener Drive-Ordner.
   Eine Datei je Person, damit sich zwei Personen nie gegenseitig überschreiben. */
const AB = { laeuft: false, nochmal: false, fehler: '', tm: null, keys: {}, salz: null, rev: {}, fern: {} };
const G_APP = 'https://www.googleapis.com/auth/drive.appdata', G_ALL = 'https://www.googleapis.com/auth/drive', G_API = 'https://www.googleapis.com/drive/v3/files', G_UP = 'https://www.googleapis.com/upload/drive/v3/files';
const abOrdner = () => LS.g('ordner'), abAn = () => LS.g('ab') === '1' && !!LS.g('cid') && !!LS.g('skey');
const abScope = () => abOrdner() ? G_ALL : G_APP, abAdresse = () => location.origin + location.pathname.replace(/index\.html$/, '');
const ordnerId = v => { v = String(v || '').trim(); const m = v.match(/folders\/([\w-]{10,})/) || v.match(/[?&]id=([\w-]{10,})/) || v.match(/^([\w-]{10,})$/); return m ? m[1] : ''; };
function neuerSchluessel() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(20)); return [...b].map((x, i) => (i && i % 5 === 0 ? '-' : '') + a[x % 32]).join(''); }
function tokLies() { try { const o = JSON.parse(LS.g('tok', 'null')); if (o && o.e > Date.now() && o.s === abScope()) return o.t; } catch (e) { } return ''; }
(function rueckkehr() {
  const h = location.hash; if (!/access_token=|[#&]error=/.test(h)) return; const p = new URLSearchParams(h.slice(1)); history.replaceState(null, '', location.pathname);
  let st = ''; try { st = sessionStorage.getItem('warum_st') || ''; sessionStorage.removeItem('warum_st'); } catch (e) { }
  if (!st || p.get('state') !== st) { AB.fehler = 'Anmeldung abgelehnt (Sicherheitsprüfung). Bitte noch einmal verbinden.'; return; }
  if (p.get('access_token')) { if (String(p.get('scope') || '').split(/\s+/).includes(abScope())) { LS.s('tok', JSON.stringify({ t: p.get('access_token'), e: Date.now() + ((+p.get('expires_in') || 3600) - 120) * 1000, s: abScope() })); AB.zurueck = true; } else AB.fehler = 'Google hat den Zugriff auf Drive nicht erteilt. Bitte neu verbinden und den Haken bei Google Drive setzen.'; }
  else { const e = p.get('error') || ''; AB.fehler = /login_required|interaction_required|consent_required/.test(e) ? 'anmelden' : e === 'access_denied' ? 'Der Zugriff wurde abgelehnt.' : 'Google-Fehler: ' + e; }
})();
function googleAnmelden(still) {
  const st = hex(crypto.getRandomValues(new Uint8Array(16))); try { sessionStorage.setItem('warum_st', st); sessionStorage.setItem('warum_versucht', '1'); } catch (e) { }
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: LS.g('cid'), redirect_uri: abAdresse(), response_type: 'token', scope: abScope(), state: st, prompt: still ? 'none' : 'select_account' }));
}
/* Einmal je Sitzung still anmelden, damit der Abgleich von selbst läuft */
function stillAnmelden() { if (!abAn() || !navigator.onLine || tokLies() || AB.fehler) return false; try { if (sessionStorage.getItem('warum_versucht')) return false; } catch (e) { return false; } googleAnmelden(true); return true; }
async function abKey(salz) { const h = hex(salz); if (!AB.keys[h]) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(LS.g('skey')), 'PBKDF2', false, ['deriveKey']); AB.keys[h] = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salz, iterations: 600000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); } return AB.keys[h]; }
async function zu(o) { AB.salz = AB.salz || crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await abKey(AB.salz), new TextEncoder().encode(JSON.stringify(o)))), r = new Uint8Array(28 + c.length); r.set(AB.salz); r.set(iv, 16); r.set(c, 28); return r; }
async function auf(b) { try { const s = b.slice(0, 16), o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, await abKey(s), b.slice(28)))); AB.salz = AB.salz || s; return o; } catch (e) { throw { art: 'schluessel' }; } }
async function gHol(u, o = {}) { const t = tokLies(); if (!t) throw { art: 'anmelden' }; let r; try { r = await fetch(u, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + t } }); } catch (e) { throw { art: 'netz' }; } if (r.status === 401) { LS.s('tok', null); throw { art: 'anmelden' }; } if ((r.status === 404 || r.status === 403) && abOrdner()) throw { art: 'ordner' }; if (!r.ok) throw { art: 'http', s: r.status }; return r; }
async function gListe() { const f = abOrdner(); let out = [], pt = ''; do { const j = await (await gHol(G_API + '?' + new URLSearchParams({ ...(f ? { q: `'${f}' in parents and trashed=false`, supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' } : { spaces: 'appDataFolder' }), orderBy: 'createdTime', pageSize: '200', fields: 'nextPageToken,files(id,name,modifiedTime,headRevisionId)', ...(pt ? { pageToken: pt } : {}) }))).json(); out = out.concat(j.files || []); pt = j.nextPageToken || ''; } while (pt); return out.filter(x => /^warum-[0-9a-f]{24}\.bin$/.test(x.name)); }
const dateiName = async id => 'warum-' + hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))).slice(0, 24) + '.bin';
async function gSchreib(name, b, id) {
  const q = '&supportsAllDrives=true&fields=id,modifiedTime,headRevisionId'; if (id) return (await gHol(`${G_UP}/${id}?uploadType=media${q}`, { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: b })).json();
  const g = 'w' + neueId(), body = new Blob([`--${g}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [abOrdner() || 'appDataFolder'] })}\r\n--${g}\r\nContent-Type: application/octet-stream\r\n\r\n`, b, `\r\n--${g}--\r\n`]);
  return (await gHol(`${G_UP}?uploadType=multipart${q}`, { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + g }, body })).json();
}
const revOf = f => f.headRevisionId || f.modifiedTime;
async function gleicheAb() {
  if (!abAn()) return; if (AB.laeuft) { AB.nochmal = true; return; } if (!navigator.onLine) { AB.fehler = 'Kein Internet. Der Abgleich läuft, sobald du wieder online bist.'; abZeig(); return; }
  AB.laeuft = true; AB.fehler = ''; abZeig(); let neu = false;
  try {
    const liste = await gListe(), je = {};
    for (const f of liste) { (je[f.name] = je[f.name] || []).push(f); if (AB.rev[f.id] === revOf(f)) continue;
      const o = await auf(new Uint8Array(await (await gHol(`${G_API}/${f.id}?alt=media&supportsAllDrives=true`)).arrayBuffer())); if (!o || typeof o.id !== 'string' || !o.rec || await dateiName(o.id) !== f.name) continue;
      const da = PROFILE[o.id], alt = da ? fassung(da) : '', zus = fuehreZusammen(da || o, o);
      if (fassung(zus) !== alt) { neu = true; if (da) { for (const k in da) delete da[k]; Object.assign(da, zus); } else PROFILE[o.id] = zus; await sichere(PROFILE[o.id], true); }
      AB.rev[f.id] = revOf(f); AB.fern[f.id] = fassung(o); }
    for (const p of Object.values(PROFILE)) { const na = await dateiName(p.id), f = (je[na] || [])[0], jetzt = fassung(p); if (f && AB.fern[f.id] === jetzt) continue;
      const r = await gSchreib(na, await zu(JSON.parse(jetzt)), f && f.id); AB.rev[r.id] = revOf(r); AB.fern[r.id] = jetzt; }
    LS.s('zuletzt', Date.now());
  } catch (e) { AB.fehler = { anmelden: 'anmelden', schluessel: 'Der Synchronisationsschlüssel passt nicht zu den Daten in Google Drive. Es wurde nichts überschrieben.', ordner: 'Der gemeinsame Ordner ist nicht erreichbar. Ist er für dieses Google-Konto als „Bearbeiter“ freigegeben und der Link richtig?', netz: 'Keine Verbindung zu Google. Der nächste Versuch folgt automatisch.', http: `Google Drive antwortet nicht (Fehler ${e.s}). Der nächste Versuch folgt.` }[e.art] || 'Der Abgleich ist fehlgeschlagen.'; if (!e.art) console.error(e); }
  AB.laeuft = false; if (ICH && !aktiv(PROFILE[ICH.id])) { ICH = null; LS.s('ich', null); neu = true; } abZeig(neu); if (AB.nochmal) { AB.nochmal = false; abgleichBald(500); }
}
function abgleichBald(ms = 4000) { if (!abAn() || !tokLies()) return; clearTimeout(AB.tm); AB.tm = setTimeout(gleicheAb, ms); }
