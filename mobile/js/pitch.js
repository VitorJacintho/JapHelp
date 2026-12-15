// Acento tonal (a melodia das palavras) no japonês padrão, de Tóquio.
// O número do acento diz depois de qual batida a voz cai: 0 = não cai; 箸 = 1 (は↘し); 橋 = 2 (は↗し↘が).
// Dados: UniDic 2.1.2, © The UniDic Consortium, licença BSD (data/LICENCA-UniDic.txt).
import * as Kana from './kana.js';

let table = {};
let loading = null;
/** Carrega data/acento.json uma vez: { "橋|はし": "2", "心|こころ": "2,3" }. Sem o arquivo, o app só não mostra a melodia. */
export function loadPitch(url = new URL('../data/acento.json', import.meta.url).href) {
  loading ??= fetch(url).then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then((d) => { table = d; return d; }).catch((e) => { loading = null; throw e; });
  return loading;
}

/** Acentos aceitos para a palavra, o mais comum primeiro, ou null se não há dado. */
export function accentsOf(jp, reading) {
  const kana = (reading || '').trim() ? reading : jp;
  const a = table[`${jp}|${(kana || '').replaceAll(' ', '')}`];
  return a ? a.split(',').map(Number) : null;
}

const SMALL = 'ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ';
/** Batidas (moras): きょう → きょ, う. O っ, o ん e o ー valem uma batida cada. */
export function moras(kana) {
  const out = [];
  for (const c of (kana || '').replace(/[\s　]/g, '')) {
    if (SMALL.includes(c) && out.length) out[out.length - 1] += c;
    else out.push(c);
  }
  return out;
}

/** [{ text, high, drop }]: altura de cada batida; drop = a voz cai logo depois dela. particle entra no fim (が). */
export function contour(kana, accent, particle = '') {
  const word = moras(kana);
  return [...word, ...moras(particle)].map((text, i) => ({
    text,
    high: accent === 1 ? i === 0 : i > 0 && (accent === 0 || i < accent),
    drop: accent > 0 && i === accent - 1,
    particle: i >= word.length,
  }));
}

/** A melodia em texto: は↗し↘が (↗ sobe, ↘ cai). */
export function notation(kana, accent, particle = '') {
  const c = contour(kana, accent, particle);
  return c.map((m, i) => m.text + (c[i + 1] && c[i + 1].high !== m.high ? (m.high ? '↘' : '↗') : m.drop ? '↘' : '')).join('');
}

export const TYPES = {
  heiban: ['平板', 'sobe e não cai mais'],
  atamadaka: ['頭高', 'começa alta e cai logo depois da 1ª batida'],
  nakadaka: ['中高', 'sobe e cai no meio da palavra'],
  odaka: ['尾高', 'sobe e só cai depois da palavra, na partícula'],
};
export function pitchType(kana, accent) {
  if (accent === 0) return 'heiban';
  if (accent === 1) return 'atamadaka';
  return accent >= moras(kana).length ? 'odaka' : 'nakadaka';
}

// ---------------------------------------------------------------- tocar só a melodia (sem voz)
const HIGH = 233;
const LOW = 165;
const BEAT = 0.2;
let audio = null;
let playing = null;

export const canPlayMelody = () => !!(globalThis.AudioContext || globalThis.webkitAudioContext);

export function stopMelody() {
  try { playing?.stop(); } catch { /* já parou */ }
  playing = null;
}

/** Toca a palavra como um assobio: uma nota por batida, alta ou baixa. É exato: não depende da voz do aparelho. */
export function playMelody(kana, accent, particle = '') {
  if (!canPlayMelody()) return;
  audio ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)();
  audio.resume?.()?.catch?.(() => {});
  stopMelody();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'triangle';
  osc.connect(gain).connect(audio.destination);
  const t0 = audio.currentTime + 0.05;
  gain.gain.setValueAtTime(0.0001, audio.currentTime);
  const notes = contour(kana, accent, particle);
  notes.forEach((m, i) => {
    const t = t0 + i * BEAT;
    osc.frequency.setValueAtTime(m.high ? HIGH : LOW, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.025);
    gain.gain.setValueAtTime(0.35, t + BEAT - 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + BEAT - 0.005);
  });
  osc.start(t0);
  osc.stop(t0 + notes.length * BEAT + 0.05);
  playing = osc;
}

/** Texto para leitores de tela e explicações. */
export const describe = (kana, accent) => `${notation(kana, accent)} (${TYPES[pitchType(kana, accent)][0]}: ${TYPES[pitchType(kana, accent)][1]})`;

/** Leitura em kana que vale para a melodia, ou null quando a palavra não está em kana (siglas, números). */
export const pitchReading = (v) => (Kana.isAllKana(v.reading) ? v.reading.replaceAll(' ', '') : null);
