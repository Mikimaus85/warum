/* KI-Lernhelfer. Der Schlüssel liegt nur auf diesem Gerät. Der Name des Kindes wird nicht mitgeschickt. */
const KI_MODELLE = [['claude-sonnet-5-6', 'Gründlich (empfohlen)'], ['claude-haiku-5-5', 'Schnell und günstiger']];
const kiAn = () => LS.g('ki') === '1' && !!LS.g('kikey');
const kiHeute = p => { const d = new Date().setHours(0, 0, 0, 0); return Object.values(p.rec).filter(r => r.k === 'c').reduce((s, r) => s + r.ms.filter(m => m.r === 'user' && m.t >= d).length, 0); };
function kiAuftrag(th, aufg) {
  const F2 = { m: 'Mathematik', p: 'Physik', c: 'Chemie' };
  return `Du bist der Lernhelfer in einer Lern-App für Mathematik, Physik und Chemie. ${ICH.kl === 14 ? 'Du sprichst mit jemandem im Studium.' : `Du sprichst mit einem Jugendlichen in Klasse ${ICH.kl} an einer Schule in Hessen.`} Du bist eine KI. Sag das ehrlich, wenn du gefragt wirst.

So erklärst du:
- Antworte auf Deutsch, freundlich, per du, in kurzen Sätzen. Höchstens etwa 150 Wörter, außer es wird ausdrücklich mehr gewünscht.
- Das Warum steht im Mittelpunkt: Erst die Idee mit einem Bild aus dem Alltag, dann der Grund, dann die Regel. Kommt noch ein „Warum?“, geh eine Stufe tiefer.
- Das Thema gehört zu ${th ? (th.k === 14 ? 'Studium' : 'Klasse ' + th.k) : 'keiner festen Stufe'}. Ist es über seiner Klasse, erkläre fehlende Grundlagen kurz mit.
- Sag offen, wo ein Modell vereinfacht oder wo die Wissenschaft etwas noch nicht weiß.
- Verrate bei Aufgaben nicht sofort die Lösung. Gib einen Hinweis und stell eine Frage zurück. Wenn es danach noch hakt oder die Lösung ausdrücklich gewünscht wird, rechne Schritt für Schritt vor und begründe jeden Schritt.
- Rechne sorgfältig nach. Lobe konkret, nicht übertrieben. Sag klar, wenn etwas falsch ist.
- Kein LaTeX, keine Tabellen, keine Überschriften. Schreibe Formeln mit normalen Zeichen wie x², √, ·, H₂O, →.

Grenzen:
- Bleib bei Mathematik, Physik, Chemie und dem Lernen. Bei anderen Themen lenke freundlich zurück.
- Keine Anleitungen für gefährliche Versuche, Sprengstoffe, Gifte oder Drogen. Bei Versuchen zu Hause immer: nur mit Erwachsenen, nie an der Steckdose.
- Frag nicht nach persönlichen Daten wie Name, Adresse oder Schule. Werden sie genannt, geh nicht darauf ein.
- Wirkt der Jugendliche traurig, verängstigt oder in Not, nimm es ernst, bleib warm und bitte ihn, mit seinen Eltern oder einer anderen vertrauten Person zu reden. Nenne die Nummer gegen Kummer 116 111 (kostenlos und anonym), bei akuter Gefahr 112. Beende dann die Aufgabe nicht mit Mathe.
${th ? `
Aktuelles Thema: ${F2[th.f]}, ${th.t}. Leitfrage: ${th.q}
Das hat er oder sie schon gelesen:
${th.w.map((w, i) => `${i + 1}. ${w}`).join('\n')}
Typischer Irrtum: ${th.x}` : ''}${aufg ? `

Aktuelle Aufgabe: ${aufg.f}
Richtige Lösung (nicht sofort verraten): ${aufg.l.join(' ; ')}
Bisherige Antwort: ${aufg.antw || 'noch keine'}` : ''}`;
}
async function kiFrage(auftrag, ms) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 90000); let r, j; const l = ms.slice(-12); while (l.length && l[0].r !== 'user') l.shift();
  try { r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json', 'x-api-key': LS.g('kikey'), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: LS.g('kimodell', KI_MODELLE[0][0]), max_tokens: 4000, system: auftrag, messages: l.map(m => ({ role: m.r, content: m.x })) }) }); j = await r.json().catch(() => null); }
  catch (e) { throw new Error(e.name === 'AbortError' ? 'Die KI hat zu lange gebraucht. Versuch es noch einmal.' : 'Keine Verbindung. Ist das Internet an?'); } finally { clearTimeout(tm); }
  if (!r.ok) { const m = String(j && j.error && j.error.message || ''); throw new Error(r.status === 401 || r.status === 403 ? 'Der KI-Schlüssel wurde abgelehnt. Bitte im Elternbereich prüfen.' : /credit|billing/i.test(m) ? 'Das Guthaben für die KI ist aufgebraucht. Sag deinen Eltern Bescheid.' : r.status === 429 || r.status === 529 ? 'Gerade ist viel los. Versuch es in einer Minute noch einmal.' : `Die KI antwortet nicht (Fehler ${r.status}).`); }
  const x = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim(); if (!x) throw new Error('Es kam keine Antwort. Versuch es anders zu formulieren.'); return x;
}
