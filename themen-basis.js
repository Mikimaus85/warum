/* Warum? – Helfer für die Themen-Dateien.
   Ein Thema: T({id, f:Fach m/p/c, k:Klasse, t:Titel, q:Leitfrage, w:[Warum-Stufen], g:Grafik, gt:Versuchsauftrag,
     b:{f:Aufgabe, s:[Schritte]}, x:typischer Irrtum, m:Merksatz, fo:[[Name,Formel]], s:Suchwörter, u:[Übungsgeneratoren]})
   Ein Generator gibt {f:Frage, a:Zahl, e:Einheit, tip:[], l:[Lösungsschritte], w:[[falscher Wert, Erklärung]]} zurück
   oder bei Auswahl {f, o:[richtig, falsch, ...], tip:[], l:[]}. */
const VORSCHAU = window.WARUM_VORSCHAU === true;
const THEMEN = [];
const T = t => { THEMEN.push(t); };
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const P = a => a[R(0, a.length - 1)];
const rd = (x, s = 2) => Math.round(x * 10 ** s + (x < 0 ? -1e-9 : 1e-9)) / 10 ** s;
const n = (x, s = 3) => String(rd(x, s)).replace('-', '−').replace('.', ',');
const kl = x => x < 0 ? '(' + n(x) + ')' : n(x);
const vz = x => (x < 0 ? '− ' : '+ ') + n(Math.abs(x));
const MC = (f, o, tip, l) => () => ({ f, o, tip: [].concat(tip), l: [].concat(l) });
/* Lösung als Text mit passender Stellenzahl */
const wertText = a => a.o ? a.o[0] : n(a.a, a.tol ? Math.max(1, Math.min(5, Math.round(-Math.log10(a.tol)))) : 3) + (a.e ? (a.e === '°' ? '' : ' ') + a.e : '');
