// Treino da melodia das palavras: pares que só mudam no acento (箸 × 橋) e palavras do curso.
import { Content } from './content.js';
import { makeExercise, shuffle } from './exercises.js';
import { pick, withOptions } from './drills.js';
import { accentsOf, describe, moras, notation, pitchReading } from './pitch.js';

/** [leitura, [[escrita, português], …], é verbo ou adjetivo]; verbos vão sem a partícula が. */
export const PITCH_GROUPS = [
  ['はし', [['箸', 'pauzinhos'], ['橋', 'ponte'], ['端', 'beirada']]],
  ['あめ', [['雨', 'chuva'], ['飴', 'bala, doce']]],
  ['かき', [['牡蠣', 'ostra'], ['柿', 'caqui']]],
  ['さけ', [['鮭', 'salmão'], ['酒', 'bebida alcoólica']]],
  ['かみ', [['神', 'deus'], ['紙', 'papel']]],
  ['はな', [['花', 'flor'], ['鼻', 'nariz']]],
  ['いま', [['今', 'agora'], ['居間', 'sala de estar']]],
  ['あさ', [['朝', 'manhã'], ['麻', 'linho, cânhamo']]],
  ['しろ', [['白', 'branco'], ['城', 'castelo']]],
  ['は', [['歯', 'dente'], ['葉', 'folha']]],
  ['き', [['木', 'árvore'], ['気', 'energia, ânimo']]],
  ['きる', [['切る', 'cortar'], ['着る', 'vestir']], true],
  ['かう', [['飼う', 'criar (animal)'], ['買う', 'comprar']], true],
  ['かえる', [['帰る', 'voltar para casa'], ['変える', 'mudar algo']], true],
  ['ふる', [['降る', 'cair (chuva)'], ['振る', 'balançar']], true],
  ['なる', [['成る', 'tornar-se'], ['鳴る', 'tocar, soar']], true],
  ['まく', [['蒔く', 'semear'], ['巻く', 'enrolar']], true],
  ['はれる', [['晴れる', 'abrir o tempo'], ['腫れる', 'inchar']], true],
];

const ga = (verb) => (verb ? '' : 'が');
const label = ([jp, pt]) => `${jp} (${pt})`;
const accent = (jp, kana) => accentsOf(jp, kana)?.[0];
const lines = (kana, words, p) => words.map(([jp, pt]) => `${jp} (${pt}) = ${notation(kana, accent(jp, kana), p)}`).join('\n');

/** Propriedades que fazem o runner desenhar a melodia nas opções; sem isso aparece o texto com setas. */
const drawn = (kana, accents, p) => ({ optionPitch: Object.fromEntries(accents.map((a) => [notation(kana, a, p), { kana, accent: a, particle: p }])) });

/** mode: 'listen' (melodia → palavra), 'melody' (palavra → melodia), 'word' (melodia escrita → palavra). */
export function pairExercise([kana, words, verb], mode, target = pick(words)) {
  const p = ga(verb);
  const a = accent(target[0], kana);
  const others = words.filter((w) => w !== target);
  const base = { speakText: target[0] + p, audioRevealsAnswer: true, optionsJapanese: true, explanation: lines(kana, words, p) };
  if (mode === 'melody') {
    const accents = words.map((w) => accent(w[0], kana));
    return withOptions(makeExercise({
      ...base, ...drawn(kana, accents, p), type: 'choice', prompt: `Qual é a melodia de "${target[1]}"?`, japanese: target[0], japaneseReading: kana,
    }), notation(kana, a, p), accents.map((x) => notation(kana, x, p)));
  }
  if (mode === 'word') {
    return withOptions(makeExercise({ ...base, type: 'choice', prompt: `Qual palavra tem esta melodia: ${notation(kana, a, p)} ?` }), label(target), others.map(label));
  }
  return withOptions(makeExercise({
    ...base, type: 'choice', prompt: `Ouça a melodia de ${kana}${p}: qual é a palavra?`, melody: { kana, accent: a, particle: p },
  }), label(target), others.map(label));
}

const NOT_NOUNS = /verbo|adjetiv|advérb|express|conectiv|pergunt/i;
let pool = null;
/** Palavras do N5 com um acento só (as que variam de pessoa para pessoa não servem de pergunta). */
export function pitchWords() {
  if (pool) return pool;
  const list = [];
  for (const d of Content.decks.filter((x) => x.level === 'N5')) {
    const verb = /^verbos/i.test(d.name) || /^adjetivos/i.test(d.name);
    if (!verb && NOT_NOUNS.test(d.name)) continue;
    for (const v of d.items) {
      const kana = pitchReading(v);
      const a = accentsOf(v.jp, v.reading);
      if (!kana || !a || a.length > 1) continue;
      const n = moras(kana).length;
      if (n < 2 || n > 5) continue;
      list.push({ v, kana, accent: a[0], verb });
    }
  }
  if (list.length) pool = list; // sem os dados ainda carregados, tenta de novo na próxima
  return list;
}

export function wordExercise({ v, kana, accent: a, verb }) {
  const p = ga(verb);
  const n = moras(kana).length;
  // sem partícula, "cai depois da última batida" soa igual a "não cai": não entra como opção
  const all = Array.from({ length: n + (p ? 1 : 0) }, (_, i) => i).filter((i) => i !== a);
  const wrong = shuffle(all).slice(0, 3);
  return withOptions(makeExercise({
    ...drawn(kana, [a, ...wrong], p), type: 'choice', prompt: `Qual é a melodia de "${v.meaning}"?`, japanese: v.jp, japaneseReading: kana,
    speakText: v.jp + p, audioRevealsAnswer: true, optionsJapanese: true, explanation: `${v.jp} = ${describe(kana, a)}`,
  }), notation(kana, a, p), wrong.map((x) => notation(kana, x, p)));
}

export function pitchDrill(count = 12) {
  const nPairs = Math.ceil(count * 0.65);
  const modes = ['listen', 'melody', 'listen', 'word'];
  const pairs = shuffle(PITCH_GROUPS).slice(0, nPairs).map((g, i) => pairExercise(g, modes[i % modes.length]));
  // metade das perguntas com palavras que caem: senão "não cai" vira chute certo
  const words = pitchWords();
  const falls = shuffle(words.filter((w) => w.accent > 0));
  const flat = shuffle(words.filter((w) => w.accent === 0));
  const rest = count - pairs.length;
  const nFlat = Math.floor(rest / 3);
  return shuffle([...pairs, ...[...flat.slice(0, nFlat), ...falls.slice(0, rest - nFlat)].map(wordExercise)]);
}

/** Um exemplo de cada tipo, para a explicação. */
export const TYPE_EXAMPLES = [
  ['heiban', '鼻', 'はな', 'nariz'],
  ['atamadaka', '猫', 'ねこ', 'gato'],
  ['nakadaka', 'おにぎり', 'おにぎり', 'bolinho de arroz'],
  ['odaka', '花', 'はな', 'flor'],
];
