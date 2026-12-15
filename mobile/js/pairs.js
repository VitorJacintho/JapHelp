// Pares parecidos: palavras que só mudam num detalhe do som (おばさん × おばあさん) e kana de forma parecida (シ × ツ).
import * as Kana from './kana.js';
import { Content } from './content.js';
import { Speech } from './speech.js';
import { makeExercise, shuffle, distinctBy } from './exercises.js';
import { pick, withOptions } from './drills.js';

// =====================================================================
// DE OUVIDO
// =====================================================================
const LONG = 'A vogal longa dura o dobro do tempo: conte uma batida a mais.';
const STOP = 'O っ é uma pausa de uma batida antes da consoante.';
const VOICED = 'As duas marquinhas (゛) deixam o som vibrado: k → g, t → d.';
const SMALL = 'Com ゃ ゅ ょ pequenos é uma sílaba só; com や ゆ よ grandes são duas.';
const NASAL = 'O ん vale uma batida inteira: não engula.';

/** [palavra A, palavra B, dica, único modo]; palavra = [kana, português, escrita com kanji]. */
export const SOUND_PAIRS = [
  [['おばさん', 'tia'], ['おばあさん', 'avó'], LONG],
  [['おじさん', 'tio'], ['おじいさん', 'avô'], LONG],
  [['ビル', 'prédio'], ['ビール', 'cerveja'], LONG],
  [['ゆき', 'neve', '雪'], ['ゆうき', 'coragem', '勇気'], LONG],
  [['ここ', 'aqui'], ['こうこう', 'colégio', '高校'], LONG],
  [['とる', 'pegar', '取る'], ['とおる', 'passar por', '通る'], LONG],
  [['いえ', 'casa', '家'], ['いいえ', 'não'], LONG],
  [['くろ', 'preto', '黒'], ['くろう', 'dificuldade, esforço', '苦労'], LONG],
  [['せき', 'assento', '席'], ['せいき', 'século', '世紀'], LONG],
  [['ちず', 'mapa', '地図'], ['チーズ', 'queijo'], LONG],
  [['きて', 'venha', '来て'], ['きって', 'selo', '切手'], STOP],
  [['さか', 'ladeira', '坂'], ['さっか', 'escritor', '作家'], STOP],
  [['まち', 'cidade', '町'], ['マッチ', 'fósforo'], STOP],
  [['いた', 'estava (pessoa)'], ['いった', 'foi', '行った'], STOP],
  [['ぶか', 'subordinado', '部下'], ['ぶっか', 'custo de vida', '物価'], STOP],
  [['おと', 'som', '音'], ['おっと', 'marido', '夫'], STOP],
  [['かこ', 'passado', '過去'], ['かっこ', 'parênteses'], STOP],
  [['きた', 'veio', '来た'], ['きった', 'cortou', '切った'], STOP],
  [['かき', 'caqui', '柿'], ['かぎ', 'chave', '鍵'], VOICED],
  [['きん', 'ouro', '金'], ['ぎん', 'prata', '銀'], VOICED],
  [['てんき', 'tempo (clima)', '天気'], ['でんき', 'luz, eletricidade', '電気'], VOICED],
  [['たいがく', 'largar a faculdade', '退学'], ['だいがく', 'faculdade', '大学'], VOICED],
  [['びょういん', 'hospital', '病院'], ['びよういん', 'salão de beleza', '美容院'], SMALL],
  [['きょう', 'hoje', '今日'], ['きよう', 'habilidoso', '器用'], SMALL],
  [['じゅう', 'dez', '十'], ['じゆう', 'liberdade', '自由'], SMALL],
  [['こな', 'pó', '粉'], ['こんな', 'assim, deste tipo'], NASAL],
  [['きねん', 'comemoração', '記念'], ['きんえん', 'proibido fumar', '禁煙'], NASAL, 'listen'], // digitar pediria kin'en, com apóstrofo
  [['つき', 'lua', '月'], ['すき', 'gostar', '好き'], 'つ começa com a língua no céu da boca, como "ts"; す é só "s".'],
];

const word = ([kana, pt, kanji]) => `${kana}${kanji ? `（${kanji}）` : ''} = ${pt}`;

/** mode: 'listen' (ouvir → qual foi), 'type' (ouvir → escrever), 'meaning' (significado → kana, sem áudio). */
export function soundExercise([a, b, tip, only], mode) {
  if (only && mode === 'type') mode = only;
  const [right, other] = shuffle([a, b]);
  const explanation = `${word(right)}\n${word(other)}\n${tip}`;
  const label = ([kana, pt]) => `${kana} (${pt})`;
  if (mode === 'type') {
    return makeExercise({ type: 'typing', dictation: true, prompt: 'Ouça com atenção e escreva (romaji vira kana)', speakText: right[0], accepted: [right[0]], hint: right[1], explanation });
  }
  if (mode === 'listen') {
    return withOptions(makeExercise({ type: 'listen', prompt: 'Ouça: qual das duas foi?', speakText: right[0], optionsJapanese: true, explanation }), label(right), [label(other)]);
  }
  return withOptions(makeExercise({ type: 'choice', prompt: `Qual é "${right[1]}"?`, speakText: right[0], optionsJapanese: true, explanation }), right[0], [other[0]]);
}

// =====================================================================
// DE OLHO
// =====================================================================
/** [kana que se confundem, como diferenciar] */
export const LOOKALIKES = [
  [['シ', 'ツ'], 'シ: tracinhos empilhados à esquerda e o traço longo SOBE. ツ: tracinhos lado a lado em cima e o traço longo DESCE.'],
  [['ソ', 'ン'], 'ソ: tracinho em pé e o traço longo DESCE. ン: tracinho deitado e o traço longo SOBE.'],
  [['ク', 'ワ', 'ウ'], 'ク começa com uma pontinha à esquerda; ワ é fechado em cima, sem pontinha; ウ tem um tracinho no topo.'],
  [['ス', 'ヌ'], 'ヌ tem um risco cruzando a perna; ス não cruza.'],
  [['チ', 'テ'], 'Em チ o traço vertical atravessa a linha; em テ ele sai de baixo dela.'],
  [['ア', 'マ'], 'ア tem uma perna longa para a esquerda; マ termina num tracinho curto.'],
  [['コ', 'ユ'], 'Em ユ a linha de baixo passa para os dois lados; em コ ela para no canto.'],
  [['ぬ', 'め'], 'ぬ termina com um lacinho; め não.'],
  [['ね', 'れ', 'わ'], 'ね termina em lacinho; れ abre para fora; わ fecha para dentro.'],
  [['る', 'ろ'], 'る termina com um lacinho; ろ fica aberto.'],
  [['は', 'ほ'], 'ほ tem uma linha a mais em cima, e o traço vertical não passa dela.'],
  [['さ', 'き', 'ち'], 'さ tem uma linha cruzada; き tem duas; ち tem a barriga virada para a direita.'],
  [['い', 'り'], 'Em い o traço da esquerda é o maior; em り é o da direita.'],
];

const groupOf = (ch) => LOOKALIKES.find(([g]) => g.includes(ch));
const isKatakanaWord = (w) => [...w].length >= 2 && [...w].length <= 8 && [...w].every(Kana.isKatakana);

/** Grafias erradas trocando um kana pelo parecido (シャツ → ツャツ, シャシ). */
export function misspellings(jp) {
  const chars = [...jp];
  const out = [];
  chars.forEach((c, i) => {
    for (const x of groupOf(c)?.[0] || []) if (x !== c) out.push(chars.map((y, j) => (j === i ? x : y)).join(''));
  });
  return out;
}

let kataWords = null;
/** Palavras em katakana do curso que têm シ, ツ, ソ, ン… (as mais confundidas). */
export function katakanaWords() {
  if (kataWords) return kataWords;
  const all = distinctBy([...Content.allVocab, ...Content.decks.flatMap((d) => d.items)].filter((v) => isKatakanaWord(v.jp)), (v) => v.jp);
  const real = new Set(all.map((v) => v.jp));
  kataWords = all.filter((v) => /[シツソン]/.test(v.jp))
    .map((v) => ({ v, wrong: misspellings(v.jp).filter((x) => !real.has(x)) }))
    .filter((x) => x.wrong.length > 0);
  return kataWords;
}

export function lookExercise([group, tip], target = pick(group)) {
  const romaji = Kana.toRomaji(target);
  const explanation = `${group.map((k) => `${k} = ${Kana.toRomaji(k)}`).join(' · ')}\n${tip}`;
  const base = { speakText: target, statKey: 'kana:' + target, explanation, audioRevealsAnswer: true };
  if (Math.random() < 0.5) {
    return withOptions(makeExercise({ ...base, type: 'choice', prompt: 'Como se lê este kana?', japanese: target, bigJapanese: true }), romaji, group.map(Kana.toRomaji));
  }
  return withOptions(makeExercise({ ...base, type: 'choice', prompt: `Qual destes é "${romaji}"?`, optionsJapanese: true }), target, group);
}

export function spellingExercise({ v, wrong }) {
  const tips = [...new Set([...v.jp].map(groupOf).filter((g) => g && /[シツソン]/.test(g[0].join(''))).map((g) => g[1]))];
  return withOptions(makeExercise({
    type: 'choice', prompt: `Qual é a grafia certa de "${v.romaji}" (${v.meaning})?`, speakText: v.jp, statKey: v.key, optionsJapanese: true,
    explanation: `${v.jp} = ${v.meaning}\n${tips.join('\n')}`,
  }), v.jp, shuffle(wrong));
}

// シ/ツ e ソ/ン são as campeãs de confusão: aparecem em toda rodada
export function pairsDrill(count = 12) {
  const nSound = Math.ceil(count * 0.6);
  const modes = Speech.available ? ['listen', 'listen', 'type'] : ['meaning'];
  const sound = shuffle(SOUND_PAIRS).slice(0, nSound).map((p, i) => soundExercise(p, modes[i % modes.length]));
  const spelling = shuffle(katakanaWords()).slice(0, 2).map(spellingExercise);
  const groups = [pick(LOOKALIKES.slice(0, 2)), ...shuffle(LOOKALIKES.slice(2))];
  const look = groups.slice(0, count - sound.length - spelling.length).map((g) => lookExercise(g));
  return shuffle([...sound, ...spelling, ...look]);
}
