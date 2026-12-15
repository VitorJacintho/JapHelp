// Conjugação avançada (potencial, passiva, causativa, condicionais) e keigo.
import * as Kana from './kana.js';
import { makeExercise, shuffle } from './exercises.js';
import { inflect, pick, withOptions } from './drills.js';

// =====================================================================
// FORMAS AVANÇADAS
// =====================================================================
// Lista escolhida à mão: nem todo verbo aceita toda forma (não existe "conseguir entender" com 分かる, por exemplo).
// p = potencial, v = passiva, c = causativa; as condicionais (ば, たら) valem para todos.
const VERBS = [
  ['食べる', 'たべる', 'comer', 'pvc'], ['飲む', 'のむ', 'beber', 'pvc'], ['書く', 'かく', 'escrever', 'pvc'], ['読む', 'よむ', 'ler', 'pvc'],
  ['話す', 'はなす', 'falar', 'pvc'], ['聞く', 'きく', 'ouvir, perguntar', 'pvc'], ['見る', 'みる', 'ver', 'pv'], ['行く', 'いく', 'ir', 'pc'],
  ['来る', 'くる', 'vir', 'pvc'], ['帰る', 'かえる', 'voltar para casa', 'pc'], ['買う', 'かう', 'comprar', 'pc'], ['売る', 'うる', 'vender', 'pv'],
  ['使う', 'つかう', 'usar', 'pvc'], ['作る', 'つくる', 'fazer, preparar', 'pvc'], ['待つ', 'まつ', 'esperar', 'pc'], ['持つ', 'もつ', 'segurar, ter', 'pc'],
  ['教える', 'おしえる', 'ensinar', 'pv'], ['覚える', 'おぼえる', 'memorizar', 'pc'], ['起きる', 'おきる', 'acordar', 'p'], ['寝る', 'ねる', 'dormir', 'p'],
  ['歩く', 'あるく', 'andar', 'pc'], ['走る', 'はしる', 'correr', 'pc'], ['泳ぐ', 'およぐ', 'nadar', 'pc'], ['遊ぶ', 'あそぶ', 'brincar, sair', 'pc'],
  ['働く', 'はたらく', 'trabalhar', 'pc'], ['休む', 'やすむ', 'descansar, faltar', 'pc'], ['借りる', 'かりる', 'pegar emprestado', 'p'], ['貸す', 'かす', 'emprestar', 'p'],
  ['入る', 'はいる', 'entrar', 'pc'], ['座る', 'すわる', 'sentar', 'pc'], ['会う', 'あう', 'encontrar', 'p'], ['歌う', 'うたう', 'cantar', 'pvc'],
  ['洗う', 'あらう', 'lavar', 'pc'], ['払う', 'はらう', 'pagar', 'pc'], ['言う', 'いう', 'dizer', 'pvc'], ['呼ぶ', 'よぶ', 'chamar', 'pv'],
  ['盗む', 'ぬすむ', 'roubar', 'v'], ['笑う', 'わらう', 'rir', 'vc'], ['頼む', 'たのむ', 'pedir', 'pv'], ['褒める', 'ほめる', 'elogiar', 'v'],
  ['勉強する', 'べんきょうする', 'estudar', 'pc'], ['運転する', 'うんてんする', 'dirigir', 'pc'], ['説明する', 'せつめいする', 'explicar', 'pvc'], ['招待する', 'しょうたいする', 'convidar', 'pv'],
];
const ADJECTIVES = [['高い', 'たかい', 'caro, alto'], ['安い', 'やすい', 'barato'], ['寒い', 'さむい', 'frio (clima)'], ['暑い', 'あつい', 'quente (clima)'], ['忙しい', 'いそがしい', 'ocupado'], ['難しい', 'むずかしい', 'difícil'], ['近い', 'ちかい', 'perto']];

export const ADVANCED = {
  potencial: { name: 'forma potencial', idea: (m) => `conseguir ${m}`, flag: 'p', rule: { 1: 'grupo 1: som "u" → "e" + る', 2: 'grupo 2: る → られる (na fala também se ouve れる)', 3: 'irregular: する → できる, 来る → こられる' } },
  passiva: { name: 'forma passiva', idea: () => 'sofrer a ação de alguém', flag: 'v', rule: { 1: 'grupo 1: som "u" → "a" + れる', 2: 'grupo 2: る → られる', 3: 'irregular: する → される, 来る → こられる' } },
  causativa: { name: 'forma causativa', idea: (m) => `fazer ou deixar alguém ${m}`, flag: 'c', rule: { 1: 'grupo 1: som "u" → "a" + せる', 2: 'grupo 2: る → させる', 3: 'irregular: する → させる, 来る → こさせる' } },
  'ば': { name: 'condicional 〜ば', idea: (m) => `se… (${m})`, rule: { 1: 'grupo 1: som "u" → "e" + ば', 2: 'grupo 2: る → れば', 3: 'irregular: する → すれば, 来る → くれば', adj: 'adjetivo い: い → ければ' } },
  'たら': { name: 'condicional 〜たら', idea: (m) => `se / quando… (${m})`, rule: { 1: 'passado (た) + ら', 2: 'passado (た) + ら', 3: 'passado (た) + ら', adj: 'passado (かった) + ら' } },
};

// grupo 1: final do dicionário → [som "a" (わ no う), som "e"]
const ROWS = { 'う': ['わ', 'え'], 'く': ['か', 'け'], 'ぐ': ['が', 'げ'], 'す': ['さ', 'せ'], 'つ': ['た', 'て'], 'ぬ': ['な', 'ね'], 'ぶ': ['ば', 'べ'], 'む': ['ま', 'め'], 'る': ['ら', 'れ'] };

/**
 * Formas avançadas de uma palavra na forma de dicionário.
 * { group: 1 | 2 | 3 | 'adj', dict, forms: { nome: [japonês, leitura] }, also: { nome: [leituras também aceitas] } }
 */
export function advancedForms(jp, rd, meaning, adjective = false) {
  const info = inflect({ jp, reading: rd, meaning, adjective, source: '' });
  if (!info) return null;
  const both = (cut, add, addRd = add) => [jp.slice(0, jp.length - cut) + add, rd.slice(0, rd.length - cut) + addRd];
  const dict = [jp, rd];
  if (info.kind === 'adj') {
    return { group: 'adj', dict, meaning, forms: { 'ば': both(1, 'ければ'), 'たら': both(1, 'かったら') }, also: {} };
  }
  const tara = info.forms['た'].map((x) => x + 'ら');
  if (info.group.startsWith('grupo 3')) {
    if (jp.endsWith('する')) {
      return { group: 3, dict, meaning, forms: { potencial: both(2, 'できる'), passiva: both(2, 'される'), causativa: both(2, 'させる'), 'ば': both(2, 'すれば'), 'たら': tara }, also: {} };
    }
    const kuru = (j, r) => [jp.slice(0, -1) + j, rd.slice(0, -2) + r];
    return { group: 3, dict, meaning, forms: { potencial: kuru('られる', 'こられる'), passiva: kuru('られる', 'こられる'), causativa: kuru('させる', 'こさせる'), 'ば': kuru('れば', 'くれば'), 'たら': tara }, also: { potencial: ['これる'] } };
  }
  if (info.group === 'grupo 2') {
    return { group: 2, dict, meaning, forms: { potencial: both(1, 'られる'), passiva: both(1, 'られる'), causativa: both(1, 'させる'), 'ば': both(1, 'れば'), 'たら': tara }, also: { potencial: [rd.slice(0, -1) + 'れる'] } };
  }
  const [a, e] = ROWS[jp.slice(-1)];
  // 行かれる também é potencial antigo: aceito ao digitar
  return { group: 1, dict, meaning, forms: { potencial: both(1, e + 'る'), passiva: both(1, a + 'れる'), causativa: both(1, a + 'せる'), 'ば': both(1, e + 'ば'), 'たら': tara }, also: jp === '行く' ? { potencial: ['いかれる'] } : {} };
}

/** Erros típicos: a regra do outro grupo aplicada ao verbo. */
function slips(w, form) {
  const [jp, rd] = w.dict;
  const st = w.group === 3 ? null : jp.slice(0, -1);
  if (w.group === 'adj') return form === 'ば' ? [jp + 'ければ', st + 'れば', st + 'くば'] : [jp + 'かったら', st + 'くたら', jp + 'たら'];
  if (form === 'たら') return [jp + 'たら', ...(st ? [st + 'りたら'] : [])].filter((x) => x !== w.forms[form][0]);
  if (jp.endsWith('する')) { const n = jp.slice(0, -2); return { potencial: [n + 'しられる', n + 'すれる'], passiva: [n + 'しられる', n + 'すられる'], causativa: [n + 'しさせる', n + 'すさせる'], 'ば': [n + 'しれば', n + 'するば'] }[form]; }
  if (w.group === 3) { const n = rd.slice(0, -2); return { potencial: [n + 'きられる', n + 'くられる'], passiva: [n + 'きられる', n + 'くられる'], causativa: [n + 'きさせる', n + 'くさせる'], 'ば': [n + 'きれば', n + 'くるば'] }[form]; }
  if (w.group === 2) return { potencial: [st + 'らる', st + 'りれる'], passiva: [st + 'される', st + 'かれる'], causativa: [st + 'せる', st + 'らせる'], 'ば': [st + 'ば', jp + 'ば'] }[form];
  return { potencial: [st + 'られる', jp + 'れる'], passiva: [jp + 'れる', st + 'させられる'], causativa: [st + 'させる', jp + 'せる'], 'ば': [jp + 'ば', st + 'あば'] }[form];
}

let words = null;
/** Palavras do treino com as formas que fazem sentido para cada uma. */
export function advancedWords() {
  words ??= [
    ...VERBS.map(([jp, rd, m, flags]) => ({ ...advancedForms(jp, rd, m), names: Object.keys(ADVANCED).filter((f) => !ADVANCED[f].flag || flags.includes(ADVANCED[f].flag)) })),
    ...ADJECTIVES.map(([jp, rd, m]) => ({ ...advancedForms(jp, rd, m, true), names: ['ば', 'たら'] })),
  ];
  return words;
}

/** mode: 'type' (conjugar digitando), 'choice' (escolher a forma certa), 'what' (reconhecer a forma). */
export function advancedExercise(w, form, mode) {
  const isKuru = w.group === 3 && w.dict[0].endsWith('来る'); // 来させる se escreve igual lido certo ou errado: mostra em kana
  const text = (f) => w.forms[f][isKuru ? 1 : 0];
  const [jp, rd] = w.forms[form];
  const def = ADVANCED[form];
  const same = Object.keys(w.forms).filter((f) => w.forms[f][1] === rd); // 食べられる: potencial e passiva
  const explanation = `${w.dict[0]} → ${jp}（${rd}）· ${def.idea(w.meaning)}\n${def.rule[w.group]}`;
  const what = w.group === 'adj' ? 'Adjetivo' : 'Verbo';
  if (mode === 'what') {
    const ideas = {
      potencial: `potencial: conseguir ${w.meaning}`, passiva: 'passiva: sofrer a ação de alguém',
      causativa: `causativa: fazer ou deixar alguém ${w.meaning}`, 'ば': 'condicional: "se…"', 'たら': 'condicional: "se…" ou "quando…"',
    };
    const right = same.length > 1 ? 'potencial ou passiva: o contexto decide' : ideas[form];
    const rest = Object.keys(ideas).filter((f) => !same.includes(f) && !(/ば|たら/.test(f) && /ば|たら/.test(form)));
    const wrong = shuffle(w.group === 'adj'
      ? ['passado: "era…"', 'negativa: "não é…"', 'comparação: "mais … que"']
      : [...rest.filter((f) => f !== 'たら').map((f) => ideas[f]), 'passado negativo: "não…"', 'pedido: "por favor…"']);
    return withOptions(makeExercise({ type: 'choice', prompt: 'Que forma é esta?', japanese: jp, japaneseReading: rd, speakText: rd, context: `${w.dict[0]}（${w.dict[1]}）= ${w.meaning}`, explanation }), right, wrong);
  }
  const base = { japanese: w.dict[0], japaneseReading: w.dict[1], context: w.meaning, speakText: rd, audioRevealsAnswer: true, explanation };
  const prompt = `${what}: passe para a ${def.name} (${def.idea('…').replace(' (…)', '')})`;
  if (mode === 'type') {
    return makeExercise({ ...base, type: 'typing', prompt: prompt + ' — digite em romaji', accepted: [rd, jp, ...(w.also[form] || [])], hint: def.rule[w.group] });
  }
  const others = shuffle(Object.keys(w.forms).filter((f) => !same.includes(f) && !(w.also[form] || []).includes(w.forms[f][1]))).map(text);
  const bad = slips(w, form);
  // 来る: as opções vêm em kana e os verbos do grupo 2 nunca oferecem 食べれる, que muita gente fala
  return withOptions(makeExercise({ ...base, type: 'choice', prompt, optionsJapanese: true }), text(form), [...others.slice(0, 1), ...shuffle(bad).slice(0, 1), ...others.slice(1), ...bad]);
}

export function advancedDrill(count = 12) {
  const modes = ['choice', 'type', 'what'];
  const forms = shuffle(Object.keys(ADVANCED));
  const used = new Set();
  return Array.from({ length: count }, (_, i) => {
    const form = forms[i % forms.length];
    const list = advancedWords().filter((w) => w.names.includes(form) && !used.has(w));
    const w = pick(list);
    used.add(w);
    return advancedExercise(w, form, modes[i % modes.length]);
  });
}

// =====================================================================
// KEIGO
// =====================================================================
// son = respeitoso (尊敬語, ações dos outros), ken = humilde (謙譲語, as suas): [dicionário, leitura, forma ます, leitura]
// them / me = [situação, frase com ___, leitura]. avoid = formas que também caberiam na frase.
// also = outros verbos certos, aceitos ao digitar.
export const KEIGO = [
  {
    base: '食べる / 飲む', meaning: 'comer / beber',
    son: ['召し上がる', 'めしあがる', '召し上がります', 'めしあがります'], ken: ['いただく', 'いただく', 'いただきます', 'いただきます'],
    them: ['Você pergunta ao professor o que ele vai comer.', '先生は何を___か。', 'せんせいは なにを ___ か。'],
    me: ['O professor ofereceu comida e você aceita.', 'はい、喜んで___。', 'はい、よろこんで ___。'],
  },
  {
    base: '見る', meaning: 'ver',
    son: ['ご覧になる', 'ごらんになる', 'ご覧になります', 'ごらんになります'], ken: ['拝見する', 'はいけんする', '拝見します', 'はいけんします'],
    them: ['Você pergunta ao cliente se ele quer ver o cardápio.', 'メニューを___か。', 'メニューを ___ か。'],
    me: ['Você avisa que vai ver o e-mail do professor.', '先生のメールを___。', 'せんせいの メールを ___。'],
  },
  {
    base: '言う', meaning: 'dizer', also: { me: ['もうしあげる', 'もうしあげます', '申し上げる', '申し上げます'] },
    son: ['おっしゃる', 'おっしゃる', 'おっしゃいます', 'おっしゃいます'], ken: ['申す', 'もうす', '申します', 'もうします'],
    them: ['Você conta o que o professor sempre diz.', '先生はいつもそう___。', 'せんせいは いつも そう ___。'],
    me: ['Você se apresenta numa entrevista.', '私はアナと___。', 'わたしは アナと ___。'],
  },
  {
    base: '行く / 来る', meaning: 'ir / vir', also: { me: ['うかがう', 'うかがいます', '伺う', '伺います'], them: ['おいでになる', 'おいでになります', 'おこしになる', 'おこしになります'] },
    son: ['いらっしゃる', 'いらっしゃる', 'いらっしゃいます', 'いらっしゃいます'], ken: ['参る', 'まいる', '参ります', 'まいります'],
    them: ['Você pergunta a que horas o professor vem.', '先生は何時に___か。', 'せんせいは なんじに ___ か。'],
    me: ['Você avisa o cliente que vai até a estação agora.', '今から駅へ___。', 'いまから えきへ ___。'], avoid: ['伺います'],
  },
  {
    base: 'いる', meaning: 'estar (pessoas)', also: { them: ['おいでになる', 'おいでになります'] },
    son: ['いらっしゃる', 'いらっしゃる', 'いらっしゃいます', 'いらっしゃいます'], ken: ['おる', 'おる', 'おります', 'おります'],
    them: ['Você liga e pergunta se o professor Tanaka está.', '田中先生は___か。', 'たなかせんせいは ___ か。'],
    me: ['Você avisa o cliente que amanhã está na empresa.', '明日は会社に___。', 'あしたは かいしゃに ___。'], avoid: ['参ります', '伺います'],
  },
  {
    base: 'する', meaning: 'fazer',
    son: ['なさる', 'なさる', 'なさいます', 'なさいます'], ken: ['いたす', 'いたす', 'いたします', 'いたします'],
    them: ['O garçom pergunta o que o cliente vai querer beber.', 'お飲み物は何に___か。', 'おのみものは なにに ___ か。'],
    me: ['Você se oferece para fazer a limpeza.', '掃除は私が___。', 'そうじは わたしが ___。'],
  },
  {
    base: '知っている', meaning: 'saber, conhecer', also: { me: ['ぞんじておる', 'ぞんじております', 'ぞんじあげる', 'ぞんじあげています', 'ぞんじあげております', '存じております'], them: ['ごぞんじ', 'ご存じ', 'ごぞんじである'] },
    son: ['ご存じだ', 'ごぞんじだ', 'ご存じです', 'ごぞんじです'], ken: ['存じている', 'ぞんじている', '存じています', 'ぞんじています'],
    them: ['Você pergunta ao professor se ele conhece a loja.', '先生はあの店を___か。', 'せんせいは あの みせを ___ か。'],
    me: ['O cliente perguntou se você conhece a loja.', 'はい、よく___。', 'はい、よく ___。'],
  },
  {
    base: '聞く / 訪ねる', meaning: 'perguntar / visitar',
    ken: ['伺う', 'うかがう', '伺います', 'うかがいます'],
    me: ['Você combina de visitar a sala do professor.', '明日、先生の研究室に___。', 'あした、せんせいの けんきゅうしつに ___。'], avoid: ['参ります', 'おります'],
  },
  {
    base: 'くれる', meaning: 'dar (para mim)',
    son: ['くださる', 'くださる', 'くださいます', 'くださいます'], swap: 'いただきます',
    them: ['O professor sempre te dá conselhos.', '先生はいつもアドバイスを___。', 'せんせいは いつも アドバイスを ___。'],
  },
  {
    base: 'もらう', meaning: 'receber',
    ken: ['いただく', 'いただく', 'いただきます', 'いただきます'], swap: 'くださいます',
    me: ['Você recebe conselhos do professor.', '私は先生にアドバイスを___。', 'わたしは せんせいに アドバイスを ___。'],
  },
];

const withKana = ([, , masu, rd]) => (masu === rd ? masu : `${masu}（${rd}）`);
const keigoForms = () => KEIGO.flatMap((k) => [k.son, k.ken].filter(Boolean));

/** who: 'them' (respeitoso) ou 'me' (humilde). mode: 'fill' (frase), 'type' (digitar), 'what' (qual o verbo normal). */
export function keigoExercise(k, who, mode) {
  const f = who === 'them' ? k.son : k.ken;
  const kind = who === 'them' ? 'respeitoso (尊敬語): ação de quem você respeita' : 'humilde (謙譲語): ação sua';
  const explanation = `${k.base} → ${f[0]}${f[0] === f[1] ? '' : `（${f[1]}）`} · ${f[2]}\n${kind}`;
  if (mode === 'fill') {
    const [pt, jp, rd] = k[who];
    const other = who === 'them' ? k.ken : k.son;
    // a troca clássica: usar o humilde para o professor ou o respeitoso para si
    const swap = other || keigoForms().find((x) => x[2] === k.swap);
    const wrong = shuffle(keigoForms().filter((x) => x[2] !== f[2] && !(k.avoid || []).includes(x[2])));
    return withOptions(makeExercise({
      type: 'choice', prompt: `Complete com o keigo de ${k.base} (${k.meaning})`, context: pt, japanese: jp.replace('___', ' ___ '), japaneseReading: rd,
      speakText: jp.replace('___', f[2]), audioRevealsAnswer: true, optionsJapanese: true, explanation,
    }), withKana(f), [...(swap ? [swap] : []), ...wrong].map(withKana));
  }
  if (mode === 'type') {
    return makeExercise({
      type: 'typing', prompt: `Escreva o verbo ${who === 'them' ? 'respeitoso (ação do professor)' : 'humilde (ação sua)'} para ${k.base} — ${k.meaning}`,
      speakText: f[0], audioRevealsAnswer: true, accepted: [f[1], f[0], f[2], f[3], ...(k.also?.[who] || [])], hint: `Começa com ${f[1].slice(0, 2)}…`, explanation,
    });
  }
  // いらっしゃる = 行く, 来る e いる; いただく = 食べる e もらう: junta os significados da mesma forma
  const join = (x) => KEIGO.filter((y) => y.son?.[0] === x[0] || y.ken?.[0] === x[0]).map((y) => y.base).join(' / ');
  const wrong = shuffle(keigoForms().filter((x) => x[0] !== f[0])).map(join).filter((b) => !b.split(' / ').some((v) => join(f).split(' / ').includes(v)));
  return withOptions(makeExercise({
    type: 'choice', prompt: 'Em japonês comum, este verbo é…', japanese: f[0], japaneseReading: f[1], speakText: f[0], optionsJapanese: true, explanation,
  }), join(f), wrong);
}

export function keigoDrill(count = 10) {
  const all = shuffle(KEIGO.flatMap((k) => [k.them && [k, 'them'], k.me && [k, 'me']].filter(Boolean)));
  const modes = ['fill', 'fill', 'what', 'type'];
  return Array.from({ length: count }, (_, i) => keigoExercise(...all[i % all.length], modes[i % modes.length]));
}
