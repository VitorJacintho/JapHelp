// Treino de contadores: 一本 (いっぽん), 二匹 (にひき), 三枚 (さんまい)…
import * as Kana from './kana.js';
import { Speech } from './speech.js';
import { makeExercise, shuffle } from './exercises.js';
import { pick, withOptions } from './drills.js';

const NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/**
 * read: leituras de 1 a 10. also: outras leituras que também se ouvem (aceitas, e nunca usadas como opção errada).
 * ends: sons do contador, para montar erros típicos (さんほん, さんぽん…).
 * items: [japonês, leitura, singular, plural]. frame: [japonês, leitura, português] com ___ no lugar do número.
 */
export const COUNTERS = [
  {
    c: 'つ', what: 'coisas em geral (até 10)', ends: ['つ'],
    read: ['ひとつ', 'ふたつ', 'みっつ', 'よっつ', 'いつつ', 'むっつ', 'ななつ', 'やっつ', 'ここのつ', 'とお'],
    items: [['ハンバーガー', 'ハンバーガー', 'hambúrguer', 'hambúrgueres'], ['おにぎり', 'おにぎり', 'onigiri', 'onigiris'], ['みかん', 'みかん', 'tangerina', 'tangerinas']],
  },
  {
    c: '人', what: 'pessoas', ends: ['にん', 'じん'], also: { 7: ['ななにん'], 9: ['くにん'] }, frame: 'います',
    read: ['ひとり', 'ふたり', 'さんにん', 'よにん', 'ごにん', 'ろくにん', 'しちにん', 'はちにん', 'きゅうにん', 'じゅうにん'],
    items: [['学生', 'がくせい', 'estudante', 'estudantes'], ['子供', 'こども', 'criança', 'crianças'], ['先生', 'せんせい', 'professor', 'professores']],
  },
  {
    c: '枚', what: 'coisas planas (papel, roupa, prato, bilhete)', ends: ['まい'], also: { 4: ['よまい'] },
    read: ['いちまい', 'にまい', 'さんまい', 'よんまい', 'ごまい', 'ろくまい', 'ななまい', 'はちまい', 'きゅうまい', 'じゅうまい'],
    items: [['切符', 'きっぷ', 'bilhete', 'bilhetes'], ['紙', 'かみ', 'folha de papel', 'folhas de papel'], ['切手', 'きって', 'selo', 'selos'], ['Tシャツ', 'ティーシャツ', 'camiseta', 'camisetas']],
  },
  {
    c: '本', what: 'coisas compridas (garrafa, caneta, guarda-chuva)', ends: ['ほん', 'ぼん', 'ぽん'], also: { 8: ['はちほん'], 10: ['じっぽん'] },
    read: ['いっぽん', 'にほん', 'さんぼん', 'よんほん', 'ごほん', 'ろっぽん', 'ななほん', 'はっぽん', 'きゅうほん', 'じゅっぽん'],
    items: [['傘', 'かさ', 'guarda-chuva', 'guarda-chuvas'], ['鉛筆', 'えんぴつ', 'lápis', 'lápis'], ['ペン', 'ペン', 'caneta', 'canetas'], ['ネクタイ', 'ネクタイ', 'gravata', 'gravatas']],
  },
  {
    c: '個', what: 'coisas pequenas e compactas', ends: ['こ', 'ご'], also: { 8: ['はちこ'], 10: ['じっこ'] },
    read: ['いっこ', 'にこ', 'さんこ', 'よんこ', 'ごこ', 'ろっこ', 'ななこ', 'はっこ', 'きゅうこ', 'じゅっこ'],
    items: [['りんご', 'りんご', 'maçã', 'maçãs'], ['卵', 'たまご', 'ovo', 'ovos'], ['消しゴム', 'けしゴム', 'borracha', 'borrachas']],
  },
  {
    c: '匹', what: 'animais pequenos', ends: ['ひき', 'びき', 'ぴき'], also: { 6: ['ろくひき'], 8: ['はちひき'], 10: ['じっぴき'] }, frame: 'います',
    read: ['いっぴき', 'にひき', 'さんびき', 'よんひき', 'ごひき', 'ろっぴき', 'ななひき', 'はっぴき', 'きゅうひき', 'じゅっぴき'],
    items: [['猫', 'ねこ', 'gato', 'gatos'], ['犬', 'いぬ', 'cachorro', 'cachorros'], ['亀', 'かめ', 'tartaruga', 'tartarugas']],
  },
  {
    c: '杯', what: 'copos, xícaras e tigelas cheias', ends: ['はい', 'ばい', 'ぱい'], also: { 6: ['ろくはい'], 8: ['はちはい'], 10: ['じっぱい'] },
    read: ['いっぱい', 'にはい', 'さんばい', 'よんはい', 'ごはい', 'ろっぱい', 'ななはい', 'はっぱい', 'きゅうはい', 'じゅっぱい'],
    items: [['コーヒー', 'コーヒー', 'xícara de café', 'xícaras de café'], ['お茶', 'おちゃ', 'copo de chá', 'copos de chá'], ['ラーメン', 'ラーメン', 'tigela de lámen', 'tigelas de lámen']],
  },
  {
    c: '冊', what: 'livros e cadernos', ends: ['さつ', 'ざつ'], also: { 10: ['じっさつ'] },
    read: ['いっさつ', 'にさつ', 'さんさつ', 'よんさつ', 'ごさつ', 'ろくさつ', 'ななさつ', 'はっさつ', 'きゅうさつ', 'じゅっさつ'],
    items: [['本', 'ほん', 'livro', 'livros'], ['雑誌', 'ざっし', 'revista', 'revistas'], ['ノート', 'ノート', 'caderno', 'cadernos']],
  },
  {
    c: '台', what: 'máquinas e veículos', ends: ['だい', 'たい'], also: { 4: ['よだい'] }, frame: 'あります',
    read: ['いちだい', 'にだい', 'さんだい', 'よんだい', 'ごだい', 'ろくだい', 'ななだい', 'はちだい', 'きゅうだい', 'じゅうだい'],
    items: [['車', 'くるま', 'carro', 'carros'], ['自転車', 'じてんしゃ', 'bicicleta', 'bicicletas'], ['テレビ', 'テレビ', 'televisão', 'televisões']],
  },
  {
    c: '回', what: 'vezes', ends: ['かい', 'がい'], also: { 8: ['はちかい'], 10: ['じっかい'] },
    read: ['いっかい', 'にかい', 'さんかい', 'よんかい', 'ごかい', 'ろっかい', 'ななかい', 'はっかい', 'きゅうかい', 'じゅっかい'],
    sentence: (n) => ['一日に___薬を飲みます。', 'いちにちに ___ くすりを のみます。', `Tomo remédio ${n} ${n === 1 ? 'vez' : 'vezes'} por dia.`],
  },
  {
    c: '階', what: 'andares', ends: ['かい', 'がい'], also: { 3: ['さんかい'], 8: ['はちかい'], 10: ['じっかい'] },
    read: ['いっかい', 'にかい', 'さんがい', 'よんかい', 'ごかい', 'ろっかい', 'ななかい', 'はっかい', 'きゅうかい', 'じゅっかい'],
    sentence: (n) => ['部屋は___です。', 'へやは ___ です。', n === 1 ? 'Meu quarto fica no térreo (1º andar no Japão).' : `Meu quarto fica no ${n}º andar.`],
  },
  {
    c: '歳', what: 'idade', ends: ['さい', 'ざい'], also: { 10: ['じっさい'] },
    read: ['いっさい', 'にさい', 'さんさい', 'よんさい', 'ごさい', 'ろくさい', 'ななさい', 'はっさい', 'きゅうさい', 'じゅっさい'],
    sentence: (n) => ['弟は___です。', 'おとうとは ___ です。', `Meu irmão mais novo tem ${n} ${n === 1 ? 'ano' : 'anos'}.`],
  },
];

// つ e 個 servem para quase as mesmas coisas, e つ quebra o galho de quase tudo: nunca é uma opção "errada".
const generic = (k) => k.c === 'つ' || k.c === '個';
const rivals = (k) => COUNTERS.filter((x) => x !== k && x.c !== 'つ' && !(generic(k) && generic(x)));

/** "3本", "三つ". */
export const counterLabel = (k, n) => (k.c === 'つ' ? NUM[n] + 'つ' : `${n}${k.c}`);
/** 10 coisas = とお se escreve só 十, que sozinho também se lê じゅう: fica fora do treino. */
export const maxNumber = (k) => (k.c === 'つ' ? 9 : 10);
export const counterKana = (k, n) => k.read[n - 1];
/** Todas as leituras aceitas (7 também se ouve しち: しちほん, しちまい). */
export const counterReadings = (k, n) => [...new Set([k.read[n - 1], ...(k.also?.[n] || []), ...(n === 7 && k.c !== 'つ' ? [k.read[6].replace(/^なな/, 'しち')] : [])])];

const PREFIX = [[], ['いち', 'いっ'], ['に'], ['さん'], ['よん', 'し'], ['ご'], ['ろく', 'ろっ'], ['なな'], ['はち', 'はっ'], ['きゅう'], ['じゅう', 'じゅっ']];
const NATIVE = ['', 'ひと', 'ふた', 'みっ', 'よっ', 'いつ', 'むっ', 'なな', 'やっ', 'ここの', 'とお'];

/** Leituras erradas mas plausíveis: som trocado (さんほん), número "duro" (いちほん) e, se faltar, outro número. */
export function wrongReadings(k, n) {
  const ok = counterReadings(k, n);
  const sound = k.c === 'つ'
    ? [...PREFIX[n].map((p) => p + 'つ'), NATIVE[n] + 'こ'].filter((x) => x !== 'ななこ')
    : PREFIX[n].flatMap((p) => k.ends.map((e) => p + e));
  const others = shuffle([1, 2, 3, 4, 6, 8, 9].filter((m) => m !== n)).map((m) => counterKana(k, m));
  return [...new Set([...shuffle(sound), ...others])].filter((x) => !ok.includes(x) && !/っ[なにぬねのまみむめもだ]/.test(x)); // いっまい nem dá para pronunciar
}

const explain = (k, n) => `${counterLabel(k, n)} = ${counterKana(k, n)} (${Kana.toRomaji(counterKana(k, n))})` +
  (k.also?.[n] ? ` · também se ouve ${k.also[n].join(', ')}` : '') + `\n〜${k.c}: ${k.what}`;

/** Frase com lacuna: [japonês, leitura, português]. */
function frameFor(k, n) {
  if (k.sentence) return k.sentence(n);
  const [jp, rd, one, many] = pick(k.items);
  const things = `${n} ${n === 1 ? one : many}`;
  const [p, end, pt] = k.frame ? ['が', k.frame + '。', `Há ${things}.`] : ['を', 'ください。', `${things}, por favor.`];
  return [`${jp}${p}___${end}`, `${rd}${p} ___ ${end}`, pt];
}

/** modo: 'which' (qual contador), 'read' (como se lê), 'type' (digitar), 'fill' (completar a frase), 'listen'. */
export function counterExercise(k, n, mode) {
  const kana = counterKana(k, n);
  const label = counterLabel(k, n);
  const explanation = explain(k, n);
  if (mode === 'which') {
    const [jp, rd, one] = pick(k.items);
    return withOptions(makeExercise({
      type: 'choice', prompt: `Qual contador combina com ${one}?`, japanese: jp, japaneseReading: rd, speakText: jp, optionsJapanese: true,
      explanation: `${jp} → 〜${k.c}: ${k.what}\nEx.: ${explanation.split('\n')[0]}`,
    }), '〜' + k.c, shuffle(rivals(k)).map((x) => '〜' + x.c));
  }
  if (mode === 'read') {
    return withOptions(makeExercise({ type: 'choice', prompt: `Como se lê? ${label}`, speakText: kana, optionsJapanese: true, explanation }), kana, wrongReadings(k, n));
  }
  if (mode === 'type') {
    return makeExercise({
      type: 'typing', prompt: `Escreva como se lê (romaji vira kana): ${label}`, speakText: kana, audioRevealsAnswer: true,
      accepted: counterReadings(k, n), hint: k.what, explanation,
    });
  }
  if (mode === 'fill') {
    const [jp, rd, pt] = frameFor(k, n);
    const ok = counterReadings(k, n);
    const wrong = shuffle(rivals(k)).map((x) => counterKana(x, n)).filter((x) => !ok.includes(x));
    return withOptions(makeExercise({
      type: 'choice', prompt: `Complete: "${pt}"`, japanese: jp.replace('___', ' ___ '), japaneseReading: rd, speakText: rd.replace('___', kana),
      audioRevealsAnswer: true, optionsJapanese: true, explanation,
    }), kana, wrong);
  }
  // ouvir: mesmo contador com outros números e o mesmo número com outro contador; nada que soe igual (一回 × 一階)
  const heard = counterReadings(k, n);
  const alt = [
    ...shuffle([1, 2, 3, 4, 6, 8, 9].filter((m) => m !== n)).slice(0, 2).map((m) => [k, m]),
    ...shuffle(COUNTERS.filter((x) => x !== k)).map((x) => [x, n]),
  ].filter(([x, m]) => m <= maxNumber(x) && !counterReadings(x, m).some((r) => heard.includes(r)));
  return withOptions(makeExercise({ type: 'listen', prompt: 'Ouça: o que a pessoa disse?', speakText: kana, optionsJapanese: true, explanation }),
    label, alt.map(([x, m]) => counterLabel(x, m)));
}

/** Os números com leitura irregular (1, 3, 6, 8, 10) aparecem mais. */
const NUMBERS = [1, 1, 2, 3, 3, 3, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10];

export function countersDrill(count = 12) {
  const modes = Speech.available ? ['which', 'read', 'fill', 'type', 'listen'] : ['which', 'read', 'fill', 'type'];
  const out = [];
  let queue = [];
  for (let i = 0; i < count; i++) {
    const mode = modes[i % modes.length];
    // passa por todos os contadores antes de repetir; "qual contador" só serve para os que contam objetos
    if (!queue.some((k) => mode !== 'which' || (k.items && k.c !== 'つ'))) queue = [...queue, ...shuffle(COUNTERS)];
    const k = queue.splice(queue.findIndex((x) => mode !== 'which' || (x.items && x.c !== 'つ')), 1)[0];
    out.push(counterExercise(k, pick(NUMBERS.filter((n) => n <= maxNumber(k))), mode));
  }
  return out;
}
