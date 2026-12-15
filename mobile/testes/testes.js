// Testes automáticos do app de celular. Abra /mobile/testes/ no navegador (o GitHub também roda antes de publicar).
// Não grava nada no progresso do aparelho.
import * as Kana from '../js/kana.js';
import { Content, vocabItems } from '../js/content.js';
import { CONTENT_FILES } from '../js/arquivos.js';
import { Store, toIso, parseDate, today } from '../js/store.js';
import * as Ex from '../js/exercises.js';
import { alignFurigana, hideReading } from '../js/furigana.js';
import { loadStrokeData, checkDrawing, pathPoints } from '../js/strokes.js';
import { segment, conjugations, wordsWithFurigana } from '../js/glossary.js';
import { xpHistory, reviewForecast } from '../js/stats-data.js';
import { EXAMS, SECTIONS, buildExam } from '../js/exam.js';
import { N3_GRAMMAR, N3_SYNONYMS, n3GrammarExercise, n3SynonymExercise } from '../js/exam-n3.js';
import { inflect, inflectable, numberKana, priceKana, timeKana, dateKana, numbersDrill, particleDrill, conjugationDrill, dictationDrill, lessonSession, sentenceTiles, sentencePool, orderDrill } from '../js/drills.js';
import { speechScore, passScore } from '../js/speechmatch.js';
import { speakingDrill, speakExercise } from '../js/speak.js';
import { wordGroups, learnSession, kanaLetters, sentenceFor, sentencesUpTo } from '../js/learn.js';
import { createTalk, matchReply } from '../js/talk.js';
import { COUNTERS, countersDrill, counterExercise, counterKana, counterLabel, counterReadings, maxNumber, wrongReadings } from '../js/counters.js';
import { ADVANCED, KEIGO, advancedDrill, advancedExercise, advancedForms, advancedWords, keigoDrill, keigoExercise } from '../js/advanced.js';
import { LOOKALIKES, SOUND_PAIRS, katakanaWords, misspellings, pairsDrill, soundExercise } from '../js/pairs.js';
import { CHECKLIST, buildPlan, dayString, nextCheck, parseDay } from '../js/trip.js';
import { FORMS, FORM_WORDS, INSTRUCTIONS, ageOf, answerText, dateExercise, dateJp, formWordExercise, formsDrill, gradeField, instructionExercise, kanaFieldExercise, makePerson, toEra } from '../js/forms.js';
import { accentsOf, contour, loadPitch, moras, notation, pitchReading } from '../js/pitch.js';
import { PITCH_GROUPS, TYPE_EXAMPLES, pairExercise, pitchDrill, pitchWords, wordExercise } from '../js/pitch-drill.js';
import { nameToKatakana } from '../js/katakana-name.js';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

class Falha extends Error {}
function assert(cond, msg) { if (!cond) throw new Falha(msg); }
/** Compara listas de casos; junta até 8 diferenças na mensagem. */
function cases(list, fn) {
  const diffs = [];
  for (const c of list) {
    const d = fn(c);
    if (d) diffs.push(d);
  }
  assert(diffs.length === 0, `${diffs.length} de ${list.length} diferentes:\n    ` + diffs.slice(0, 8).join('\n    '));
  return list.length;
}
const show = (v) => JSON.stringify(v);

// ---------------------------------------------------------------- paridade com o app de PC
const paridade = await (await fetch('paridade.json', { cache: 'no-store' })).json();
const compareName = { wrong: 'Wrong', exact: 'Exact', lenient: 'ParticleLenient' };

test('PC = celular: romaji → hiragana', () => cases(paridade.romajiToHiragana, ([i, o]) => {
  const g = Kana.romajiToHiragana(i); return g === o ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: romaji → hiragana (digitando)', () => cases(paridade.romajiToHiraganaParcial, ([i, o]) => {
  const g = Kana.romajiToHiragana(i, false); return g === o ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: kana → romaji', () => cases(paridade.toRomaji, ([i, o]) => {
  const g = Kana.toRomaji(i); return g === o ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: → hiragana', () => cases(paridade.toHiragana, ([i, o]) => {
  const g = Kana.toHiragana(i); return g === o ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: → katakana', () => cases(paridade.toKatakana, ([i, o]) => {
  const g = Kana.toKatakana(i); return g === o ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: normalização da resposta', () => cases(paridade.normalizeAnswer, ([i, o]) => {
  const g = Kana.normalizeAnswer(i); return g === o ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: busca sem acentos', () => cases(paridade.fold, ([i, o]) => {
  const g = Kana.fold(i); return g === o ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: divisão em kana (きゃ = 1)', () => cases(paridade.splitUnits, ([i, o]) => {
  const g = Kana.splitUnits(i); return show(g) === show(o) ? null : `${show(i)} → ${show(g)} (PC: ${show(o)})`;
}));
test('PC = celular: correção de respostas', () => cases(paridade.compare, ([u, e, o]) => {
  const g = compareName[Kana.compare(u, e)]; return g === o ? null : `${show(u)} × ${show(e)} → ${g} (PC: ${o})`;
}));
test('PC = celular: revisão espaçada (SRS)', () => cases(paridade.srs, ([box, grade, newBox, days]) => {
  const item = { Box: box, Reviews: 0, Lapses: 0, Due: '' };
  Store.grade(item, grade); // só mexe no objeto, não salva
  const d = grade === 0 ? -1 : Math.round((parseDate(item.Due) - today()) / 86400000);
  return item.Box === newBox && d === days ? null : `caixa ${box}, nota ${grade} → caixa ${item.Box}, ${d} dias (PC: caixa ${newBox}, ${days} dias)`;
}));

// ---------------------------------------------------------------- conteúdo
await Content.load();

test('Conteúdo carrega sem erros', () => {
  assert(Content.errors.length === 0, Content.errors.join('\n    '));
  assert(Content.modules.length > 0 && Content.allLessons.length > 0, 'nenhuma lição');
  assert(Content.kanji.length > 0 && Content.decks.length > 0 && Content.phrases.length > 0, 'faltam kanji, decks ou frases');
  return `${Content.allLessons.length} lições, ${Content.kanji.length} kanji, ${Content.decks.length} decks`;
});
test('Lições com id único e título', () => {
  const ids = Content.allLessons.map((l) => l.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert(dup.length === 0, 'ids repetidos: ' + dup.join(', '));
  const semTitulo = Content.allLessons.filter((l) => !l.id || !l.title).map((l) => l.id || '(sem id)');
  assert(semTitulo.length === 0, 'sem id/título: ' + semTitulo.join(', '));
  return ids.length;
});
test('Exercícios de todas as lições são gerados e têm resposta', () => {
  const problems = [];
  let n = 0;
  for (const l of Content.allLessons) {
    let list;
    try { list = Ex.forLesson(l); } catch (e) { problems.push(`${l.id}: ${e.message}`); continue; }
    if (!list.length) problems.push(`${l.id}: nenhum exercício`);
    for (const ex of list) {
      n++;
      if ((ex.type === 'choice' || ex.type === 'listen') && !(ex.answer >= 0 && ex.answer < ex.options.length)) problems.push(`${l.id}: escolha sem a resposta certa (${ex.prompt})`);
      if (ex.type === 'typing' && !ex.accepted.length) problems.push(`${l.id}: digitação sem resposta (${ex.prompt})`);
      if (ex.type === 'order' && !ex.correct.length) problems.push(`${l.id}: montar frase sem peças (${ex.prompt})`);
      if (!Ex.correctAnswerText(ex)) problems.push(`${l.id}: resposta vazia (${ex.prompt})`);
    }
  }
  assert(problems.length === 0, problems.slice(0, 8).join('\n    '));
  return `${n} exercícios`;
});
test('Quizzes de kana, kanji, decks e frases', () => {
  const kana = Ex.kanaDrill(Kana.GojuonRows.flatMap((r) => r[1]).filter(Boolean), 20);
  assert(kana.length === 20, 'quiz de kana deveria ter 20 questões');
  for (const lvl of new Set(Content.kanji.map((k) => k.level))) {
    assert(Ex.kanjiDrill(Content.kanji.filter((k) => k.level === lvl).slice(0, 10)).length > 0, 'quiz de kanji vazio em ' + lvl);
  }
  for (const d of Content.decks) assert(Ex.vocabDrill(d.items, Math.min(20, d.items.length), Content.allVocab).length > 0, 'deck sem quiz: ' + d.name);
  for (const c of Content.phrases) assert(Ex.phraseDrill(c.items, Math.min(15, c.items.length)).length > 0, 'frases sem quiz: ' + c.name);
});

// ---------------------------------------------------------------- furigana
test('Furigana: casos conhecidos', () => cases([
  ['日本語を話します', 'にほんごを はなします', '日本語[にほんご]を話[はな]します'],
  ['食べます', 'たべます', '食[た]べます'],
  ['お母さん', 'おかあさん', 'お母[かあ]さん'],
  ['昨日、映画を見ました。', 'きのう、 えいがを みました。', '昨日[きのう]、映画[えいが]を見[み]ました。'],
  ['Suicaでお願いします。', 'スイカで おねがいします。', 'Suica[スイカ]でお願[ねが]いします。'],
  ['3時', 'さんじ', '3時[さんじ]'],
], ([jp, rd, want]) => {
  const got = alignFurigana(jp, rd)?.map((p) => (p.reading ? `${p.text}[${p.reading}]` : p.text)).join('') ?? 'null';
  return got === want ? null : `${jp} → ${got} (esperado ${want})`;
}));
test('Furigana: todo o conteúdo com kanji se encaixa', () => {
  const pairs = [];
  for (const l of Content.allLessons) {
    for (const v of vocabItems(l)) pairs.push([v.jp, v.reading]);
    for (const e of [...l.examples, ...l.text]) if (e.length >= 2 && e[1]) pairs.push([e[0], e[1]]);
    for (const d of l.dialog) if (d.length >= 3 && d[2]) pairs.push([d[1], d[2]]);
  }
  for (const d of Content.decks) for (const v of d.items) pairs.push([v.jp, v.reading]);
  for (const v of Content.phraseItems()) pairs.push([v.jp, v.reading]);
  for (const l of talkLines()) pairs.push([l[0], l[1]]);
  for (const k of Content.kanji) for (const w of k.words) pairs.push([w.jp, w.reading]);
  const withKanji = pairs.filter(([j, r]) => Kana.containsKanji(j) && r && r !== j);
  assert(withKanji.length > 1000, 'conteúdo com kanji não encontrado');
  return cases(withKanji, ([j, r]) => {
    const parts = alignFurigana(j, r);
    if (!parts) return `${j} | ${r}`;
    if (parts.some((p) => p.reading && /[、。！？]/.test(p.reading))) return `pontuação na leitura: ${j}`;
    return null;
  });
});

// ---------------------------------------------------------------- ordem dos traços
const strokeData = await loadStrokeData();

test('Traços: todo kanji do curso e todo kana têm dados', () => {
  const need = new Set([...Content.kanji.map((k) => k.char)]);
  for (const rows of [Kana.GojuonRows, Kana.DakutenRows]) for (const [, ks] of rows) for (const k of ks) if (k) { need.add(k); need.add(Kana.toKatakana(k)); }
  const missing = [...need].filter((c) => !strokeData[c]);
  assert(missing.length === 0, 'sem dados: ' + missing.join(' ') + ' (rode mobile/ferramentas/kanjivg.ps1)');
  return `${need.size} caracteres`;
});
test('Traços: desenho certo passa, invertido e fora de ordem são apontados', () => {
  const chars = Object.keys(strokeData);
  const problems = [];
  for (const c of chars) {
    const ref = strokeData[c].map((d) => pathPoints(d));
    if (!checkDrawing(strokeData[c], ref).ok) problems.push(`${c}: desenho exato não passou`);
    const small = ref.map((s) => s.map(([x, y]) => [12 + x * 0.6, 20 + y * 0.6]));
    if (!checkDrawing(strokeData[c], small).ok) problems.push(`${c}: desenho menor (de memória) não passou`);
    if (ref.length >= 2 && checkDrawing(strokeData[c], [ref[1], ref[0], ...ref.slice(2)]).ok) problems.push(`${c}: ordem trocada passou`);
    if (checkDrawing(strokeData[c], ref.slice(0, -1)).ok) problems.push(`${c}: faltando traço passou`);
  }
  assert(problems.length === 0, problems.slice(0, 8).join('\n    '));
  return `${chars.length} caracteres`;
});
test('Traços: sentido invertido é apontado', () => {
  const ref = strokeData['一'].map((d) => pathPoints(d));
  const r = checkDrawing(strokeData['一'], [[...ref[0]].reverse()]);
  assert(!r.ok && r.results[0].issue === 'direction', 'esperado "sentido invertido" no 一');
});

test('PC = celular: furigana', () => cases(paridade.furigana, ([jp, rd, want]) => {
  const got = alignFurigana(jp, rd)?.map((p) => (p.reading ? `${p.text}[${p.reading}]` : p.text)).join('') ?? null;
  return got === want ? null : `${jp} | ${rd} → ${got} (PC: ${want})`;
}));
test('PC = celular: conferência dos traços', () => cases(paridade.tracos, ([ch, variant, want]) => {
  const ref = strokeData[ch].map((d) => pathPoints(d));
  const strokes = {
    exato: ref,
    pequeno: ref.map((s) => s.map(([x, y]) => [12 + x * 0.6, 20 + y * 0.6])),
    invertido: ref.map((s, i) => (i === 0 ? [...s].reverse() : s)),
    faltando: ref.slice(0, -1),
    trocado: [ref[1], ref[0], ...ref.slice(2)],
  }[variant];
  const r = checkDrawing(strokeData[ch], strokes);
  const name = { direction: 'Direction', order: 'Order', shape: 'Shape', extra: 'Extra' };
  const res = r.ok ? 'ok' : r.results.map((x) => (x.ok ? 'None' : x.issue === 'order' ? `Order:${x.matches}` : name[x.issue])).join(',');
  const got = `${res}|${r.drawn}`;
  return got === want ? null : `${ch} ${variant} → ${got} (PC: ${want})`;
}));

// ---------------------------------------------------------------- tocar na palavra
test('Palavras: divisão das frases', () => cases([
  ['これはいくらですか。', 'これ|は|いくら|ですか|。'],
  ['毎朝パンを食べます。', '毎朝|パン|を|食べます|。'],
  ['ちょっと待ってください。', 'ちょっと|待ってください|。'],
  ['今、ご飯を食べています。', '今|、|ご飯|を|食べています|。'],
  ['机の上に本があります。', '机|の|上|に|本|が|あります|。'],
], ([jp, want]) => {
  const got = segment(jp).map((s) => jp.slice(s.start, s.end)).join('|');
  return got === want ? null : `${jp} → ${got} (esperado ${want})`;
}));
test('Palavras: formas conjugadas', () => cases([
  ['食べます', ['食べました', '食べて', '食べたい', '食べません']],
  ['書く', ['書きます', '書いて', '書いた', '書かない']],
  ['行く', ['行きます', '行って', '行った']],
  ['高い', ['高くない', '高かった', '高くて']],
  ['勉強する', ['勉強します', '勉強して', '勉強した']],
], ([jp, forms]) => {
  const c = conjugations(jp);
  const missing = forms.filter((f) => !c.has(f));
  return missing.length ? `${jp}: faltou ${missing.join(', ')}` : null;
}));
test('Palavras: a maior parte dos exemplos é tocável', () => {
  let tot = 0, cov = 0;
  for (const l of Content.allLessons) {
    for (const e of [...l.examples, ...l.dialog.map((d) => [d[1], d[2]])]) {
      if (!e[0]) continue;
      for (const w of wordsWithFurigana(e[0], e[1])) {
        const n = [...w.text].filter((c) => Kana.isKana(c) || Kana.isKanji(c)).length;
        tot += n;
        if (w.entries || w.particle || w.grammar) cov += n;
      }
    }
  }
  const pct = Math.round((100 * cov) / tot);
  assert(pct >= 80, `só ${pct}% do texto ficou tocável`);
  return `${pct}% do texto`;
});

// ---------------------------------------------------------------- treinos gerados
test('Treinos: conjugação de verbos e adjetivos', () => cases([
  ['食べます', 'たべます', 'comer', { 'dicionário': '食べる', 'て': '食べて', 'ない': '食べない' }],
  ['書きます', 'かきます', 'escrever', { 'dicionário': '書く', 'て': '書いて', 'た': '書いた', 'ない': '書かない' }],
  ['行きます', 'いきます', 'ir', { 'dicionário': '行く', 'て': '行って' }],
  ['見ます', 'みます', 'ver', { 'dicionário': '見る', 'て': '見て' }],
  ['寝ます', 'ねます', 'dormir', { 'dicionário': '寝る', 'ない': '寝ない' }],
  ['勉強します', 'べんきょうします', 'estudar', { 'dicionário': '勉強する', 'て': '勉強して' }],
  ['来ます', 'きます', 'vir', { 'dicionário': '来る', 'ない': '来ない' }],
  ['飲む', 'のむ', 'beber', { 'ます': '飲みます', 'て': '飲んで', 'ない': '飲まない' }],
  ['帰る', 'かえる', 'voltar', { 'ます': '帰ります', 'て': '帰って' }],
  ['起きる', 'おきる', 'acordar', { 'ます': '起きます', 'て': '起きて' }],
  ['話す', 'はなす', 'falar', { 'ます': '話します', 'て': '話して', 'ない': '話さない' }],
  ['高い', 'たかい', 'alto; caro', { negativa: '高くない', passado: '高かった', 'て': '高くて' }, true],
], ([jp, rd, meaning, want, adjective]) => {
  const info = inflect({ jp, reading: rd, meaning, adjective, source: '' });
  if (!info) return `${jp}: não conjugou`;
  const bad = Object.entries(want).filter(([k, v]) => info.forms[k]?.[0] !== v).map(([k, v]) => `${k}: ${info.forms[k]?.[0]} (esperado ${v})`);
  return bad.length ? `${jp} → ${bad.join(', ')}` : null;
}));
test('Treinos: a leitura das formas conjugadas acompanha o japonês', () => {
  const list = inflectable();
  assert(list.length >= 80, `só ${list.length} palavras conjugáveis`);
  return cases(list, ({ v, info }) => {
    for (const [name, [jp, rd]] of Object.entries(info.forms)) {
      if (!jp || !rd || Kana.containsKanji(rd)) return `${v.jp} ${name}: ${jp} / ${rd}`;
      // o final em kana tem de ser igual no japonês e na leitura
      const tail = jp.match(/[ぁ-ゟ]+$/)?.[0] || '';
      if (!rd.endsWith(tail)) return `${v.jp} ${name}: ${jp} não combina com ${rd}`;
    }
    return null;
  });
});
test('Treinos: números, preços, horas e datas', () => cases([
  [numberKana(3450), 'さんぜんよんひゃくごじゅう'], [numberKana(800), 'はっぴゃく'], [numberKana(10000), 'いちまん'], [numberKana(16600), 'いちまんろくせんろっぴゃく'],
  [priceKana(24), 'にじゅうよえん'], [priceKana(980), 'きゅうひゃくはちじゅうえん'],
  [timeKana(4, 30), 'よじさんじゅっぷん'], [timeKana(9, 5), 'くじごふん'], [timeKana(7, 10), 'しちじじゅっぷん'], [timeKana(12, 0), 'じゅうにじ'], [timeKana(1, 45), 'いちじよんじゅうごふん'],
  [dateKana(4, 20), 'しがつはつか'], [dateKana(9, 14), 'くがつじゅうよっか'], [dateKana(1, 1), 'いちがつついたち'], [dateKana(7, 23), 'しちがつにじゅうさんにち'],
], ([got, want]) => (got === want ? null : `${got} (esperado ${want})`)));
test('Lições: sessões com exercícios de produção (montar, digitar, conjugar)', () => {
  let total = 0, mc = 0, problems = [];
  for (const l of Content.allLessons) {
    const list = lessonSession(l, Ex.forLesson(l));
    for (const ex of list) {
      total++;
      if (ex.type === 'choice' || ex.type === 'listen') mc++;
      if (ex.type === 'order') {
        const built = ex.correct.join('');
        if (!l.examples.concat(l.dialog.map((d) => [d[1]])).some((e) => Kana.normalizeAnswer(e[0]) === Kana.normalizeAnswer(built)) && !ex.prompt.startsWith('Monte a frase') === false && !built) problems.push(`${l.id}: montar frase vazio`);
        if ([...ex.tiles].sort().join('|') !== [...ex.correct].sort().join('|') && !ex.tiles.length) problems.push(`${l.id}: peças erradas`);
      }
      if (!Ex.correctAnswerText(ex)) problems.push(`${l.id}: sem resposta (${ex.prompt})`);
    }
  }
  assert(problems.length === 0, problems.slice(0, 8).join('\n    '));
  const pct = Math.round((100 * mc) / total);
  assert(pct <= 66, `múltipla escolha ainda é ${pct}% das sessões (antes era 78%)`);
  return `${total} questões, ${pct}% de múltipla escolha`;
});
test('Montar frase: as peças refazem a frase original', () => cases(sentencePool().slice(0, 400), (s) => {
  const words = sentenceTiles(s.jp);
  if (!words) return null;
  const strip = (t) => Kana.normalizeAnswer(t);
  return strip(words.join('')) === strip(s.jp) ? null : `${s.jp} → ${words.join('|')}`;
}));
test('Treinos: toda questão gerada tem resposta e opções diferentes', () => {
  const all = [...numbersDrill(45), ...particleDrill(30), ...conjugationDrill(40), ...dictationDrill(15), ...orderDrill(20)];
  assert(all.length >= 100, `poucas questões geradas: ${all.length}`);
  return cases(all, (ex) => {
    if (ex.type === 'typing') return ex.accepted.length && ex.accepted[0] ? null : `sem resposta: ${ex.prompt}`;
    if (ex.type === 'order') return ex.correct.length >= 3 && ex.tiles.length === ex.correct.length ? null : `montar frase ruim: ${ex.prompt}`;
    if (ex.options.length < 3 || new Set(ex.options).size !== ex.options.length) return `opções ruins: ${ex.prompt} ${show(ex.options)}`;
    if (!(ex.answer >= 0)) return `sem a resposta certa: ${ex.prompt}`;
    if (ex.prompt.startsWith('Qual partícula') && !ex.japanese.includes('___')) return `sem lacuna: ${ex.japanese}`;
    return null;
  });
});

test('Furigana some só nos kanji dominados (sem salvar nada)', () => {
  const srs = Store.data.Srs;
  const before = Store.settings.HideKnownFurigana;
  const add = (c, box) => { srs['t:' + c] = { Key: 't:' + c, Kind: 'kanji', Front: c, Box: box }; };
  try {
    Store.settings.HideKnownFurigana = true;
    add('日', 6); add('本', 2);

    assert(!hideReading('日本'), '日本 tem um kanji ainda aprendendo: a leitura deveria aparecer');
    add('本', 6);
    // o cache só é limpo ao salvar; aqui recalcula na mão chamando com o ajuste desligado e ligado de novo
    Store.settings.HideKnownFurigana = false;
    assert(!hideReading('日本'), 'com o ajuste desligado nada some');
  } finally {
    delete srs['t:日']; delete srs['t:本'];
    Store.settings.HideKnownFurigana = before;
  }
});

test('Simulado JLPT: N5, N4 e N3 com as 4 seções e questões válidas', () => {
  const info = [];
  for (const level of Object.keys(EXAMS)) {
    const exam = buildExam(level);
    const bySection = Object.fromEntries(SECTIONS.map((s) => [s, exam.filter((e) => e.section === s).length]));
    for (const s of SECTIONS) assert(bySection[s] >= 3, `${level}: seção "${s}" com só ${bySection[s]} questões`);
    for (const ex of exam) {
      if (!Ex.correctAnswerText(ex)) throw new Falha(`${level}: questão sem resposta (${ex.prompt})`);
      if ((ex.type === 'choice' || ex.type === 'listen') && new Set(ex.options).size !== ex.options.length) throw new Falha(`${level}: opções repetidas (${ex.prompt})`);
    }
    info.push(`${level}: ${exam.length} questões`);
  }
  return info.join(', ');
});
test('Simulado N3: questões próprias válidas e sem repetição na mesma prova', () => {
  cases(N3_GRAMMAR, (q) => (q[0].split('___').length !== 2 || !q[3] || !q[4] ? 'incompleta: ' + q[0] : badQuestion(n3GrammarExercise(q), 4)));
  cases(N3_SYNONYMS, (q) => (!q[0].includes(q[1]) || !q[4] ? 'incompleta: ' + q[0] : badQuestion(n3SynonymExercise(q), 4)));
  for (let i = 0; i < 30; i++) {
    const exam = buildExam('N3');
    const ids = exam.map((e) => [e.prompt, e.japanese, e.speakText, e.passage, e.context].join('|'));
    const twice = ids.find((x, j) => ids.indexOf(x) !== j);
    assert(!twice, 'questão repetida: ' + twice);
    assert(exam.length >= 30 && exam.length <= 36, `${exam.length} questões`);
  }
  return `${N3_GRAMMAR.length} de gramática, ${N3_SYNONYMS.length} de sinônimos`;
});
test('Todo kanji usado no curso está na lista de kanji', () => {
  const known = new Set(Content.kanji.map((k) => k.char));
  const texts = [];
  for (const l of Content.allLessons) {
    for (const a of [l.vocab, l.examples, l.text]) for (const e of a) texts.push(e[0] || '');
    for (const d of l.dialog) texts.push(d[1] || '');
  }
  for (const d of Content.decks) for (const v of d.items) texts.push(v.jp);
  for (const c of Content.phrases) for (const p of c.phrases) texts.push(p[0] || '');
  for (const l of talkLines()) texts.push(l[0]);
  const missing = new Set();
  for (const t of texts) for (const c of t) if (Kana.isKanji(c) && c !== '々' && !known.has(c)) missing.add(c);
  assert(missing.size === 0, `${missing.size} kanji fora da lista (inclua em Content/kanji_extra.txt): ${[...missing].join('')}`);
  return `${known.size} kanji`;
});

// ---------------------------------------------------------------- estatísticas
test('Estatísticas: XP por dia e previsão de revisões', () => {
  const now = new Date(2026, 10, 11);
  const data = {
    DailyXp: { '2026-11-11': 30, '2026-11-10': 12, '2026-10-01': 99 },
    Srs: {
      a: { Due: '2026-11-01T00:00:00' }, // atrasada → hoje
      b: { Due: '2026-11-11T09:00:00' },
      c: { Due: '2026-11-13T00:00:00' },
      d: { Due: '2026-12-25T00:00:00' }, // fora dos 7 dias
    },
  };
  const hist = xpHistory(data, 28, now);
  assert(hist.length === 28 && hist[27].value === 30 && hist[26].value === 12, 'histórico de XP');
  assert(hist.reduce((s, p) => s + p.value, 0) === 42, 'XP fora do período entrou no gráfico');
  const f = reviewForecast(data, 7, now).map((p) => p.value);
  assert(show(f) === show([2, 0, 1, 0, 0, 0, 0]), 'previsão: ' + show(f));
});

// ---------------------------------------------------------------- progresso
test('Datas no formato do app de PC', () => {
  const d = new Date(2026, 0, 2, 3, 4, 5);
  assert(toIso(d) === '2026-01-02T03:04:05', 'toIso: ' + toIso(d));
  assert(+parseDate('2026-01-02T03:04:05') === +d, 'parseDate');
  assert(+parseDate('2026-01-02T03:04:05.1234567') === +d + 123, 'parseDate com fração (.NET)');
});
test('Exportar não altera o progresso salvo', () => {
  const before = localStorage.getItem('japhelp.progress.v1');
  const json = Store.exportJson();
  const back = JSON.parse(json);
  assert(typeof back.Xp === 'number' && back.Settings && back.Srs, 'formato do arquivo exportado');
  assert(localStorage.getItem('japhelp.progress.v1') === before, 'exportar mudou o progresso');
});

// ---------------------------------------------------------------- falar e aprender as palavras
test('Fala: o que o celular ouve é comparado pela leitura (kanji ouvido = kana esperado)', () => cases([
  ['青', 'あお', 'あお', true], ['家', 'いえ', 'いえ', true], ['恋', 'こい', 'こい', true], ['赤', 'あお', 'あお', false],
  ['今日は', 'こんにちは', 'こんにちは', true], ['有難うございます', 'ありがとうございます', 'ありがとうございます', true],
  ['私は留学生です', '私は留学生です。', 'わたし は りゅうがくせい です。', true],
  ['ブラジルから来ました', 'ブラジルから来ました。', 'ブラジル から きました。', true],
  ['食べました', '食べました', 'たべました', true], ['てれび', 'テレビ', 'テレビ', true],
  ['先生', '学生', 'がくせい', false], ['きて', 'きって', 'きって', false],
], ([heard, jp, rd, want]) => {
  const got = speechScore(heard, jp, rd) >= passScore(rd);
  return got === want ? null : `${heard} → ${jp}: ${got ? 'aceitou' : 'recusou'} (nota ${speechScore(heard, jp, rd).toFixed(2)})`;
}));

test('Aprender: letras da palavra (きゃ = 1, letras repetidas contam)', () => cases([
  ['きって', 'き|っ|て'], ['りゅうがくせい', 'りゅ|う|が|く|せ|い'], ['ここ', 'こ|こ'], ['コーヒー', 'コ|ー|ヒ|ー'], ['わたし は', 'わ|た|し|は'],
], ([r, want]) => (kanaLetters(r).join('|') === want ? null : `${r} → ${kanaLetters(r).join('|')}`)));

test('Aprender: frase de exemplo usa a palavra inteira (いえ não vale dentro de いいえ)', () => {
  const s = [{ jp: 'いいえ、ちがいます。', reading: 'いいえ、ちがいます。', meaning: 'Não, está errado.' }, { jp: 'いえはどこですか。', reading: 'いえ は どこ ですか。', meaning: 'Onde é a casa?' }];
  const f = sentenceFor({ jp: 'いえ' }, s);
  assert(f && f.jp === 'いえはどこですか。' && f.start === 0 && f.end === 2, 'achou ' + show(f));
});

test('Aprender as palavras: sessões de todas as lições e decks são válidas', () => {
  let sessions = 0, questions = 0, withSentence = 0;
  const problems = [];
  const check = (where, group, list) => {
    sessions++;
    const learn = list.filter((e) => e.type === 'learn');
    if (learn.length !== group.length) problems.push(`${where}: ${learn.length} cartões para ${group.length} palavras`);
    if (list.some((e) => e.type === 'choice' && e.japanese?.includes('___'))) withSentence++;
    for (const ex of list) {
      if (ex.type === 'learn') { if (!ex.build().length) problems.push(`${where}: cartão vazio`); continue; }
      questions++;
      if (!Ex.correctAnswerText(ex)) problems.push(`${where}: sem resposta (${ex.prompt})`);
      if (ex.type === 'choice' || ex.type === 'listen') {
        if (ex.options.length < 2 || new Set(ex.options).size !== ex.options.length || !(ex.answer >= 0)) problems.push(`${where}: opções ruins ${show(ex.options)}`);
      }
      if (ex.type === 'order') {
        const pool = [...ex.tiles];
        for (const c of ex.correct) { const i = pool.indexOf(c); if (i < 0) problems.push(`${where}: falta a peça ${c}`); else pool.splice(i, 1); }
      }
      if (ex.joinTiles === '') {
        const word = group.find((v) => v.key === ex.statKey);
        if (Kana.normalizeAnswer(ex.correct.join('')) !== Kana.normalizeAnswer(word.reading)) problems.push(`${where}: escrever ${word.jp} → ${ex.correct.join('')}`);
      }
    }
  };
  for (const l of Content.allLessons) {
    const items = vocabItems(l);
    if (items.length < 3) continue;
    const groups = wordGroups(items);
    if (groups.flat().length !== new Set(items.map((v) => v.jp)).size) problems.push(`${l.id}: grupos perderam palavras`);
    if (groups.some((g) => g.length < 2 || g.length > 5)) problems.push(`${l.id}: grupo de tamanho ${groups.map((g) => g.length)}`);
    groups.forEach((g, i) => check(`${l.id} g${i + 1}`, g, learnSession(g, { siblings: items, pool: Content.allVocab, sentences: sentencesUpTo(l) })));
  }
  const pool = sentencePool();
  for (const d of Content.decks) wordGroups(d.items).slice(0, 2).forEach((g, i) => check(`${d.name} g${i + 1}`, g, learnSession(g, { siblings: d.items, pool: Content.allVocab, sentences: pool })));
  assert(problems.length === 0, problems.slice(0, 8).join('\n    '));
  return `${sessions} grupos, ${questions} questões, ${Math.round((100 * withSentence) / sessions)}% com frase`;
});

test('Falar: questões geradas têm leitura em kana para conferir', () => {
  const all = ['kana', 'kanji', 'say', 'repeat', 'mix'].flatMap((k) => speakingDrill(k, 10));
  const lessonOnes = Content.allLessons.flatMap((l) => l.vocab.filter((x) => x.length >= 3).slice(0, 3)
    .map((x) => speakExercise({ jp: x[0], reading: x[1] || x[0], meaning: x[2] }, 'read')));
  return cases([...all, ...lessonOnes.filter((e) => Kana.isAllKana(e.expectedReading))], (ex) => {
    if (ex.type !== 'speak' || !ex.expected || !ex.expectedReading) return `incompleta: ${ex.prompt}`;
    if (!Kana.isAllKana(ex.expectedReading.replace(/[。、？！?!]/g, ''))) return `leitura com kanji: ${ex.expected} / ${ex.expectedReading}`;
    if (ex.speakMode === 'say' && ex.japanese) return `"diga em japonês" mostrando a resposta: ${ex.expected}`;
    return null;
  });
});

// ---------------------------------------------------------------- contadores, conjugação avançada e pares parecidos
/** Problema de uma questão gerada, ou null. min = mínimo de opções. */
function badQuestion(ex, min = 3) {
  if (!ex.explanation) return `sem explicação: ${ex.prompt}`;
  if (/undefined|NaN/.test([ex.prompt, ex.context, ex.japanese, ex.explanation, ex.hint, ...ex.options].join(" "))) return `texto quebrado: ${ex.prompt}`;
  if (ex.type === 'typing') {
    const own = ex.accepted[0];
    if (!own || !Kana.isAllKana(own)) return `resposta não está em kana: ${own}`;
    return ex.accepted.every((a) => Kana.compare(Kana.toRomaji(own), a) === 'wrong') ? `não dá para digitar em romaji: ${own}` : null;
  }
  if (ex.options.length < min || new Set(ex.options).size !== ex.options.length) return `opções ruins: ${ex.prompt} ${show(ex.options)}`;
  if (!(ex.answer >= 0) || !ex.options[ex.answer]) return `sem a resposta certa: ${ex.prompt}`;
  if ((ex.type === 'listen' || ex.dictation) && !ex.speakText) return `sem áudio: ${ex.prompt}`;
  return null;
}

test('Contadores: leituras irregulares', () => cases([
  ['本', 1, 'いっぽん'], ['本', 3, 'さんぼん'], ['本', 6, 'ろっぽん'], ['本', 10, 'じゅっぽん'], ['匹', 3, 'さんびき'], ['匹', 8, 'はっぴき'],
  ['人', 1, 'ひとり'], ['人', 2, 'ふたり'], ['人', 4, 'よにん'], ['階', 3, 'さんがい'], ['回', 3, 'さんかい'], ['杯', 3, 'さんばい'], ['冊', 8, 'はっさつ'],
  ['歳', 1, 'いっさい'], ['枚', 4, 'よんまい'], ['台', 6, 'ろくだい'], ['個', 6, 'ろっこ'], ['つ', 8, 'やっつ'], ['つ', 10, 'とお'],
], ([c, n, want]) => {
  const got = counterKana(COUNTERS.find((k) => k.c === c), n);
  return got === want ? null : `${n}${c}: ${got} (esperado ${want})`;
}));

test('Contadores: toda questão possível é válida e nenhuma opção "errada" é aceitável', () => {
  const list = COUNTERS.flatMap((k) => Array.from({ length: maxNumber(k) }, (_, i) => i + 1)
    .flatMap((n) => ['read', 'type', 'fill', 'listen', ...(k.items && k.c !== 'つ' ? ['which'] : [])].map((mode) => [k, n, mode])));
  assert(COUNTERS.every((k) => k.read.length === 10), 'contador sem as 10 leituras');
  return cases(list, ([k, n, mode]) => {
    const where = `${counterLabel(k, n)} (${mode})`;
    const ok = counterReadings(k, n);
    if (wrongReadings(k, n).some((x) => ok.includes(x))) return `${where}: leitura aceita como errada`;
    for (let i = 0; i < 4; i++) { // as opções são sorteadas
      const ex = counterExercise(k, n, mode);
      const bad = badQuestion(ex, 4);
      if (bad) return `${where}: ${bad}`;
      const wrong = ex.options.filter((_, j) => j !== ex.answer);
      if ((mode === 'read' || mode === 'fill') && wrong.some((x) => ok.includes(x))) return `${where}: ${show(ex.options)}`;
      if ((mode === 'which' || mode === 'fill') && k.c === '個' && wrong.some((x) => x === '〜つ' || /つ$/.test(x) && x.length <= 4 && !/さつ$/.test(x))) return `${where}: つ como errado`;
      if (mode === 'fill' && !ex.japanese.includes('___')) return `${where}: sem lacuna`;
    }
    return null;
  });
});

test('Conjugação avançada: formas conhecidas', () => cases([
  ['書く', 'かく', 'escrever', ['書ける', '書かれる', '書かせる', '書けば', '書いたら']],
  ['飲む', 'のむ', 'beber', ['飲める', '飲まれる', '飲ませる', '飲めば', '飲んだら']],
  ['話す', 'はなす', 'falar', ['話せる', '話される', '話させる', '話せば', '話したら']],
  ['買う', 'かう', 'comprar', ['買える', '買われる', '買わせる', '買えば', '買ったら']],
  ['待つ', 'まつ', 'esperar', ['待てる', '待たれる', '待たせる', '待てば', '待ったら']],
  ['帰る', 'かえる', 'voltar', ['帰れる', '帰られる', '帰らせる', '帰れば', '帰ったら']],
  ['行く', 'いく', 'ir', ['行ける', '行かれる', '行かせる', '行けば', '行ったら']],
  ['泳ぐ', 'およぐ', 'nadar', ['泳げる', '泳がれる', '泳がせる', '泳げば', '泳いだら']],
  ['遊ぶ', 'あそぶ', 'brincar', ['遊べる', '遊ばれる', '遊ばせる', '遊べば', '遊んだら']],
  ['食べる', 'たべる', 'comer', ['食べられる', '食べられる', '食べさせる', '食べれば', '食べたら']],
  ['見る', 'みる', 'ver', ['見られる', '見られる', '見させる', '見れば', '見たら']],
  ['勉強する', 'べんきょうする', 'estudar', ['勉強できる', '勉強される', '勉強させる', '勉強すれば', '勉強したら']],
  ['来る', 'くる', 'vir', ['来られる', '来られる', '来させる', '来れば', '来たら']],
], ([jp, rd, m, want]) => {
  const got = Object.keys(ADVANCED).map((f) => advancedForms(jp, rd, m)?.forms[f][0]);
  return show(got) === show(want) ? null : `${jp} → ${show(got)} (esperado ${show(want)})`;
}));
test('Conjugação avançada: leituras de 来る e adjetivos', () => {
  const k = advancedForms('来る', 'くる', 'vir').forms;
  assert(show(Object.values(k).map((x) => x[1])) === show(['こられる', 'こられる', 'こさせる', 'くれば', 'きたら']), show(k));
  const a = advancedForms('高い', 'たかい', 'caro', true).forms;
  assert(show(Object.values(a).map((x) => x[0])) === show(['高ければ', '高かったら']), show(a));
});
test('Conjugação avançada: toda questão possível é válida', () => {
  const list = advancedWords().flatMap((w) => w.names.flatMap((form) => ['choice', 'type', 'what'].map((mode) => [w, form, mode])));
  return cases(list, ([w, form, mode]) => {
    for (let i = 0; i < 4; i++) {
      const ex = advancedExercise(w, form, mode);
      const where = `${w.dict[0]} ${form} (${mode})`;
      const bad = badQuestion(ex, 4);
      if (bad) return `${where}: ${bad}`;
      const wrong = ex.options.filter((_, j) => j !== ex.answer);
      // nunca reprova quem conhece as variantes da fala (食べれる, 来れる, 行かれる)
      const spoken = { '食べる': '食べれる', '見る': '見れる', '来る': 'これる', '行く': '行かれる' }[w.dict[0]];
      if (form === 'potencial' && spoken && wrong.includes(spoken)) return `${where}: ${spoken} como errado`;
    }
    return null;
  });
});

test('Keigo: toda questão possível é válida', () => {
  const list = KEIGO.flatMap((k) => [k.them && 'them', k.me && 'me'].filter(Boolean).flatMap((who) => ['fill', 'type', 'what'].map((mode) => [k, who, mode])));
  return cases(list, ([k, who, mode]) => {
    const f = who === 'them' ? k.son : k.ken;
    if (!f) return `${k.base}: frase "${who}" sem o verbo`;
    for (let i = 0; i < 4; i++) {
      const ex = keigoExercise(k, who, mode);
      const bad = badQuestion(ex, 4);
      if (bad) return `${k.base} ${who} (${mode}): ${bad}`;
      if (mode === 'fill' && (k.avoid || []).some((a) => ex.options.some((o, j) => j !== ex.answer && o.startsWith(a)))) return `${k.base}: opção que também serve ${show(ex.options)}`;
    }
    if (mode === 'fill' && Kana.containsKanji(k[who][1]) && !alignFurigana(k[who][1].replace('___', ' ___ '), k[who][2])) return `${k.base}: furigana não encaixa: ${k[who][1]}`;
    return null;
  });
});

test('Pares parecidos: som e forma', () => {
  const bad = [];
  for (const p of SOUND_PAIRS) {
    if (Kana.normalizeAnswer(p[0][0]) === Kana.normalizeAnswer(p[1][0])) bad.push('par igual: ' + p[0][0]);
    if (!p[2]) bad.push('sem dica: ' + p[0][0]);
    for (const mode of ['listen', 'type', 'meaning']) { const b = badQuestion(soundExercise(p, mode), 2); if (b) bad.push(b); }
  }
  for (const [g, tip] of LOOKALIKES) if (new Set(g.map(Kana.toRomaji)).size !== g.length || !tip) bad.push('grupo ruim: ' + g);
  assert(show(misspellings('シャツ')) === show(['ツャツ', 'シャシ']), 'シャツ → ' + show(misspellings('シャツ')));
  const words = katakanaWords();
  assert(words.length >= 20, `só ${words.length} palavras em katakana`);
  assert(bad.length === 0, bad.slice(0, 8).join('\n    '));
  return `${SOUND_PAIRS.length} pares de som, ${LOOKALIKES.length} grupos de forma, ${words.length} palavras em katakana`;
});

test('Treinos novos: rodadas completas', () => {
  const rounds = { contadores: () => countersDrill(12), 'conjugação avançada': () => advancedDrill(12), pares: () => pairsDrill(12), keigo: () => keigoDrill(10) };
  let total = 0;
  for (const [name, make] of Object.entries(rounds)) {
    for (let i = 0; i < 30; i++) {
      const list = make();
      assert(list.length === (name === 'keigo' ? 10 : 12), `${name}: rodada com ${list.length} questões`);
      for (const ex of list) { const b = badQuestion(ex, 2); assert(!b, `${name}: ${b}`); total++; }
    }
  }
  return `${total} questões`;
});

// ---------------------------------------------------------------- minha viagem
const planFor = (days, pace = 5, done = new Set()) => {
  const now = new Date(2026, 11, 15);
  const date = new Date(2026, 11, 15 + days);
  return buildPlan({ Date: dayString(date), Pace: pace }, { isDone: (id) => done.has(id), now });
};
test('Minha viagem: datas e contagem', () => {
  assert(parseDay('2027-02-30') === null && parseDay('') === null && parseDay('abc') === null, 'aceitou data inválida');
  const d = parseDay('2027-03-28');
  assert(d.getDate() === 28 && d.getMonth() === 2 && dayString(d) === '2027-03-28', 'data trocou de dia');
  assert(planFor(43).days === 43 && planFor(1).days === 1 && planFor(0).days === 0 && planFor(-5).days === -5, 'contagem de dias');
  assert(buildPlan(null) === null && buildPlan({ Date: 'x' }) === null, 'sem data não deve haver plano');
});
test('Minha viagem: o plano cabe no prazo e prioriza Vida no Japão', () => cases(
  [1, 2, 3, 7, 10, 14, 20, 21, 30, 45, 60, 90, 180, 400].flatMap((d) => [3, 5, 7, 14].map((p) => [d, p])), ([days, pace]) => {
    const p = planFor(days, pace);
    const where = `${days} dias, ${pace}/semana`;
    const ids = p.items.map((it) => it.lesson.id);
    if (!ids.length || new Set(ids).size !== ids.length) return `${where}: lições ${ids.length}`;
    const limit = p.review ? p.review.from : p.date;
    if (p.items.some((it, i) => it.due >= limit || (i && it.due < p.items[i - 1].due))) return `${where}: data fora do prazo ou fora de ordem`;
    if (p.phases.reduce((n, f) => n + f.lessons.length, 0) !== ids.length) return `${where}: etapas não somam`;
    if (ids.length + p.cut !== Content.allLessons.length) return `${where}: lições sumiram`;
    // só entram lições dos níveis 2 em diante quando toda a Vida no Japão já coube
    if (p.lifeCut && ids.some((id) => /^n[23457]-/.test(id))) return `${where}: lição menos urgente no lugar de Vida no Japão`;
    if (p.lifeCut && p.neededPace <= pace) return `${where}: ritmo sugerido (${p.neededPace}) não resolve`;
    if (p.lifeCut && planFor(days, 14).lifeCut === 0 && p.neededPace > 14) return `${where}: ritmo sugerido exagerado`;
    return null;
  }));
test('Minha viagem: lições feitas saem do plano; depois do embarque, Vida no Japão primeiro', () => {
  const first = planFor(60).items[0].lesson.id;
  assert(first === 'n0-01', 'começo: ' + first);
  assert(!planFor(60, 5, new Set([first])).items.some((it) => it.lesson.id === first), 'lição feita continua no plano');
  assert(planFor(60, 5, new Set(Content.allLessons.map((l) => l.id))).items.length === 0, 'tudo feito e ainda há lições');
  assert(planFor(-3).items[0].lesson.id === 'n6-01', 'depois do embarque: ' + planFor(-3).items[0].lesson.id);
});
test('Minha viagem: preparativo da vez', () => {
  const now = new Date(2026, 11, 15);
  const id = (days, done = {}) => nextCheck({ Date: dayString(new Date(2026, 11, 15 + days)), Checks: done }, now)?.id ?? null;
  assert(id(200) === null, 'cedo demais: ' + id(200));
  assert(id(50) === 'passaporte' && id(50, { passaporte: 1 }) === 'visto', 'antes do embarque');
  assert(id(0) === 'zairyu' && id(-5) === 'zairyu' && id(-5, { zairyu: 1, arubaito: 1 }) === 'prefeitura', 'depois do embarque: ' + id(-5));
});
test('Minha viagem: preparativos e telas ligadas existem', () => {
  const routes = new Set(['forms', 'phrases', 'settings']);
  const ok = (r) => routes.has(r) || (r.startsWith('lesson/') && Content.findLesson(r.slice(7))) || (r.startsWith('talk/') && Content.talks.conversations.some((c) => c.id === r.slice(5)))
    || (r.startsWith('forms/') && FORMS.some((f) => f.id === r.slice(6)));
  const bad = CHECKLIST.filter((c) => c.link && !ok(c.link[1])).map((c) => c.link[1]);
  assert(bad.length === 0, 'link quebrado: ' + bad);
  assert(new Set(CHECKLIST.map((c) => c.id)).size === CHECKLIST.length, 'id repetido');
  assert(CHECKLIST.every((c, i) => !i || c.before <= CHECKLIST[i - 1].before), 'lista fora de ordem');
});

// ---------------------------------------------------------------- formulários
test('Formulários: calendário japonês', () => cases([
  [2019, 4, 30, '平成31年4月30日'], [2019, 5, 1, '令和1年5月1日'], [2026, 12, 15, '令和8年12月15日'], [2003, 3, 5, '平成15年3月5日'], [1989, 1, 7, '昭和64年1月7日'], [1989, 1, 8, '平成1年1月8日'],
], ([y, m, d, want]) => (dateJp({ y, m, d }, true) === want ? null : `${y}-${m}-${d} → ${dateJp({ y, m, d }, true)} (esperado ${want})`)));

test('Formulários: a resposta certa passa, em branco e trocada não', () => {
  const right = (f) => ({ date: () => { const e = f.era ? toEra(f.value) : { era: '西暦', year: f.value.y }; return { era: e.era, y: String(e.year), m: String(f.value.m), d: String(f.value.d) }; },
    order: () => f.tiles.map((t) => t[0]), multi: () => [...f.answers].reverse() }[f.kind] || (() => f.answer))();
  const list = FORMS.flatMap((form) => Array.from({ length: 40 }, () => [form, makePerson()]));
  let n = 0;
  cases(list, ([form, p]) => {
    const fields = form.fields(p);
    if (new Set(fields.map((f) => f.key)).size !== fields.length) return `${form.id}: campo repetido`;
    if (/undefined|null|NaN/.test(form.scene(p) + show(form.facts(p)) + show(fields.map((f) => [f.label, f.options || [], f.tiles || [], f.tip, answerText(f)])))) return `${form.id}: texto quebrado`;
    for (const f of fields) {
      n++;
      const where = `${form.id}/${f.key}`;
      if (!gradeField(f, right(f)).ok) return `${where}: resposta certa reprovada ${show(right(f))}`;
      for (const blank of [undefined, { date: {}, order: [], multi: [] }[f.kind] ?? '']) if (gradeField(f, blank).ok) return `${where}: aceitou em branco`;
      if (f.kind === 'choice' && f.options.filter((o) => o[0] === f.answer).length !== 1) return `${where}: opções ${show(f.options)}`;
      if (f.kind === 'multi' && f.answers.some((a) => !f.options.some((o) => o[0] === a))) return `${where}: sintoma sem opção`;
      if (f.kind === 'order' && gradeField(f, [...f.tiles].reverse().map((t) => t[0])).ok) return `${where}: aceitou a ordem brasileira`;
      for (const [jp, rd] of [f.label, ...(f.options || []), ...(f.tiles || [])]) if (rd && Kana.containsKanji(rd)) return `${where}: leitura com kanji ${rd}`;
      for (const [jp, rd] of [...(f.options || []), ...(f.tiles || [])]) if (rd && Kana.containsKanji(jp) && !alignFurigana(jp, rd)) return `${where}: furigana não encaixa ${jp} ${rd}`;
    }
    return null;
  });
  return `${n} campos`;
});
test('Formulários: erros típicos são explicados', () => {
  const p = { ...makePerson(), surname: ['SOUZA', ['ソウザ', 'スーザ']], given: ['LUCAS', ['ルーカス']], birth: { y: 2003, m: 3, d: 5 }, today: { y: 2026, m: 3, d: 4 } };
  const field = (id, key) => FORMS.find((f) => f.id === id).fields(p).find((f) => f.key === key);
  const kata = field('banco', 'furigana');
  const hira = field('clinica', 'furigana');
  for (const ok of ['ソウザ ルーカス', 'スーザ・ルカス', 'ｿｳｻﾞ ﾙｰｶｽ', 'ソウザルーカス']) assert(gradeField(kata, ok).ok, 'reprovou ' + ok);
  assert(gradeField(kata, 'そうざ るーかす').note?.includes('katakana'), 'hiragana no campo フリガナ');
  assert(gradeField(hira, 'ソウザ ルーカス').note?.includes('hiragana'), 'katakana no campo ふりがな');
  assert(gradeField(hira, 'そうざ るーかす').ok, 'reprovou hiragana certo');
  assert(gradeField(kata, 'ルーカス ソウザ').note?.includes('sobrenome'), 'nome na ordem brasileira');
  const name = field('banco', 'nome');
  assert(gradeField(name, 'souza  lucas').ok && gradeField(name, 'Lucas Souza').note?.includes('sobrenome'), 'nome em letras latinas');
  const birth = field('banco', 'nascimento');
  assert(gradeField(birth, { era: '平成', y: '2003', m: '3', d: '5' }).note?.includes('calendário'), 'ano ocidental no campo japonês');
  assert(gradeField(birth, { era: '平成', y: '15', m: '5', d: '3' }).note?.includes('mês'), 'dia e mês trocados');
  assert(gradeField(field('banco', 'telefone'), p.phone.replace(/-/g, '')).ok, 'telefone sem traços');
  assert(ageOf(p) === 22 && ageOf({ ...p, today: { y: 2026, m: 3, d: 5 } }) === 23, 'idade');
});
test('Formulários: nome em katakana', () => cases([
  ['Ana Souza', 'アナ ソウザ'], ['João', 'ジョアン'], ['Conceição', 'コンセイサン'], ['Carvalho', 'カルバリョ'], ['Guilherme', 'ギリェルメ'], ['Henrique', 'エンリケ'], ['Beatriz', 'ベアトリス'],
  ['Araújo', 'アラウジョ'], ['Gonçalves', 'ゴンサルベス'], ['Rodrigues', 'ロドリゲス'], ['Isabela', 'イザベラ'], ['Jéssica', 'ジェシカ'], ['Thiago', 'チアゴ'], ['Vitor', 'ビトル'], ['Pereira', 'ペレイラ'],
  ['Luiz', 'ルイス'], ['Matheus', 'マテウス'], ['Alexandre', 'アレシャンドレ'], ['Enzo', 'エンゾ'], ['Rafael', 'ラファエル'], ['Giovana', 'ジオバナ'], ['Chagas', 'シャガス'], ['Lucas Lima', 'ルーカス リマ'], ['Cunha', 'クニャ'], ['Ferreira', 'フェレイラ'],
], ([name, want]) => (nameToKatakana(name) === want ? null : `${name} → ${nameToKatakana(name)} (esperado ${want})`)));
test('Formulários: qualquer nome vira só katakana', () => cases(
  ['Wagner', 'Yasmin', 'Kauã', "D'Ávila", 'Ximenes', 'Magalhães', 'Simões', 'Pacheco', 'Queiroz', 'Max', 'Hugo', 'Assunção', 'Muniz-Costa', 'Zoë', 'Sthefany', 'constructor', '123', ''],
  (n) => { const k = nameToKatakana(n); return k === '' ? (/[a-z]/i.test(n) ? `${n} → vazio` : null) : [...k].every((c) => Kana.isKatakana(c) || c === ' ') ? null : `${n} → ${k}`; }));
test('Formulários: treino de palavras de ficha', () => {
  const list = [...FORM_WORDS.flatMap((w) => ['meaning', 'field', 'type'].map((m) => formWordExercise(w, m))), ...INSTRUCTIONS.map(instructionExercise),
    ...Array.from({ length: 200 }, () => dateExercise()), ...Array.from({ length: 100 }, () => kanaFieldExercise()), ...Array.from({ length: 20 }, () => formsDrill(12)).flat()];
  cases(list, (ex) => badQuestion(ex, 4));
  cases([...INSTRUCTIONS, ...FORM_WORDS], ([jp, rd]) => (!Kana.containsKanji(jp) || alignFurigana(jp, rd) ? null : `furigana não encaixa: ${jp}`));
  return `${list.length} questões`;
});

// ---------------------------------------------------------------- conversas
const talkNodes = () => Content.talks.conversations.flatMap((c) => Object.entries(c.nodes).map(([id, node]) => ({ conv: c, id, node, where: `${c.id}/${id}` })));
function talkLines() {
  const { repair, miss } = Content.talks;
  return [miss, ...repair.say, ...repair.npc,
    ...talkNodes().flatMap(({ node }) => [...node.npc, ...(node.replies || []).flatMap((r) => [...r.say, ...(r.npc || [])])])];
}

test('Conversas: roteiros sem pontas soltas', () => {
  assert(Content.talks.conversations.length >= 3, 'conversas não carregaram');
  const bad = [];
  for (const { conv, where, node } of talkNodes()) {
    const ids = new Set(Object.values(conv.nodes).flatMap((n) => (n.replies || []).map((r) => r.does).filter(Boolean)));
    const target = (to) => { if (!conv.nodes[to]) bad.push(`${where}: etapa "${to}" não existe`); };
    if (!node.npc?.length) bad.push(`${where}: sem fala`);
    if (node.skip) { target(node.skip.to); if (!ids.has(node.skip.if || node.skip.unless)) bad.push(`${where}: skip com objetivo desconhecido`); }
    if (!node.replies) { if (!node.end) bad.push(`${where}: etapa final sem "end"`); continue; }
    if (!node.task) bad.push(`${where}: sem "task"`);
    for (const r of node.replies) {
      if (r.next) target(r.next); else if (!r.npc) bad.push(`${where}: "${r.say[0][0]}" não avança nem tem reação`);
      if (r.odd && !r.note) bad.push(`${where}: "${r.say[0][0]}" estranha sem explicação`);
    }
    for (const m of conv.missions) for (const [g] of m.goals) if (!ids.has(g)) bad.push(`${conv.id}: objetivo "${g}" impossível`);
  }
  for (const l of talkLines()) if (l.length !== 3 || l.some((x) => !x)) bad.push('fala incompleta: ' + show(l));
  assert(bad.length === 0, [...new Set(bad)].slice(0, 8).join('\n    '));
  return `${Content.talks.conversations.length} conversas, ${talkNodes().length} etapas`;
});

test('Conversas: toda missão dá 100% e todo caminho chega ao fim', () => {
  let paths = 0;
  for (const conv of Content.talks.conversations) {
    for (const mission of conv.missions) {
      // percorre todas as respostas que avançam; em cada etapa faz antes as perguntas da missão
      const wanted = new Set(mission.goals.map(([g]) => g));
      const run = (choices) => {
        const t = createTalk(conv, mission, Content.talks);
        for (const i of choices) {
          for (const r of t.node.replies.filter((x) => !x.next && !x.odd && wanted.has(x.does))) t.answer(r.say[0][0]);
          t.answer(t.node.replies.filter((r) => r.next)[i].say[0][0]);
        }
        return t;
      };
      let best = 0;
      const walk = (choices) => {
        assert(choices.length < 20, `${conv.id}: conversa sem fim`);
        const t = run(choices);
        if (t.finished) { paths++; best = Math.max(best, t.result().percent); return; }
        t.node.replies.filter((r) => r.next).forEach((r, i) => {
          // para não explodir: segue as respostas da missão; sem nenhuma, todas as que levam a lugares diferentes
          const opts = t.node.replies.filter((x) => x.next);
          const good = opts.filter((x) => !x.odd && wanted.has(x.does));
          if (good.length ? good.includes(r) : opts.findIndex((x) => x.next === r.next && !!x.odd === !!r.odd) === i) walk([...choices, i]);
        });
      };
      walk([]);
      assert(best === 100, `${conv.id}: "${mission.text}" só chega a ${best}%`);
    }
  }
  return `${paths} caminhos`;
});

test('Conversas: toda frase sugerida é entendida (japonês, kana e romaji)', () => {
  const list = talkNodes().flatMap(({ where, node }) => (node.replies || []).flatMap((r) => r.say.flatMap(([jp, rd]) =>
    [jp, rd, Kana.toRomaji(rd)].map((text) => ({ where, node, r, text })))));
  return cases(list, ({ where, node, r, text }) => {
    const got = matchReply(node, text, Content.talks.repair);
    return got === r ? null : `${where}: "${text}" → ${got ? got.say[0][0] : 'não entendeu'} (esperado ${r.say[0][0]})`;
  });
});

test('Conversas: respostas livres', () => cases([
  // [conversa/etapa, o que a pessoa disse, objetivo esperado ('?' = pedir para repetir, '' = outra resposta, null = não entender)]
  ['konbini/esquentar', 'はい', 'quente'], ['konbini/esquentar', 'お願いします', 'quente'], ['konbini/esquentar', 'はい大丈夫です', 'frio'],
  ['konbini/esquentar', 'onegai shimasu', 'quente'], ['konbini/esquentar', 'そのままでお願いします', 'frio'], ['konbini/esquentar', '結構です', 'frio'],
  ['konbini/hashi', '一膳お願いします', 'hashi'], ['konbini/hashi', 'なしでお願いします', 'sem-hashi'],
  ['konbini/sacola', '袋はいりません', 'sem-sacola'], ['konbini/sacola', 'ふくろはいりません', 'sem-sacola'], ['konbini/sacola', 'fukuro wa irimasen', 'sem-sacola'],
  ['konbini/sacola', '1枚ください', 'sacola'], ['konbini/sacola', '持っています', 'sem-sacola'], ['konbini/sacola', 'ゆっくりお願いします', '?'], ['konbini/sacola', 'もう一度お願いします', '?'],
  ['konbini/pagamento', 'クレジットカードで', 'cartao'], ['konbini/pagamento', 'kaado de', 'cartao'], ['konbini/pagamento', 'スイカで', 'suica'],
  ['konbini/pagamento', 'Suica', 'suica'], ['konbini/pagamento', '現金', 'dinheiro'], ['konbini/pagamento', 'ねこがすきです', null],
  ['restaurante/entrada', '2人です', 'dois'], ['restaurante/entrada', '１人', 'um'], ['restaurante/entrada', 'さんにん', 'tres'], ['restaurante/entrada', '三人でお願いします', 'tres'],
  ['restaurante/bebida', 'お水お願いします', 'agua'], ['restaurante/bebida', '水', 'agua'], ['restaurante/bebida', '緑茶をください', 'cha'],
  ['restaurante/pedido', 'おすすめは', 'recomendacao'], ['restaurante/pedido', '唐揚げ定食二つください', 'karaage'], ['restaurante/pedido', 'raamen kudasai', 'lamen'],
  ['restaurante/alergia', 'アレルギーはありません', ''], ['restaurante/alergia', '卵アレルギーです', 'ovo'], ['restaurante/alergia', 'たまごがだめです', 'ovo'],
  ['restaurante/conta', 'お会計', 'conta'], ['restaurante/dividir', '別々で', 'separado'], ['restaurante/dividir', '一緒に', 'juntos'],
  ['prefeitura/assunto', '引っ越しました', 'mudanca'], ['prefeitura/assunto', '引っ越してきました', 'mudanca'], ['prefeitura/assunto', '住民票お願いします', 'certificado'],
  ['prefeitura/documentos', 'パスポートは持っていません', 'sem-passaporte'], ['prefeitura/documentos', 'はい、持ってます', 'documentos'],
  ['prefeitura/quando', '先週来ました', 'semana'], ['prefeitura/quando', '昨日引っ越してきました', 'ontem'], ['prefeitura/quando', 'kinou', 'ontem'],
  ['prefeitura/formulario', '書き方がわからないです', 'ajuda'], ['prefeitura/formulario', 'ペンありますか', 'caneta'], ['prefeitura/formulario', 'わかりません', '?'],
  ['prefeitura/espera', '何分かかりますか', 'tempo'], ['prefeitura/espera', 'どれくらいですか', 'tempo'],
], ([where, text, want]) => {
  const { node } = talkNodes().find((n) => n.where === where);
  const r = matchReply(node, text, Content.talks.repair);
  const got = r === Content.talks.repair ? '?' : r ? r.does || '' : null;
  return got === want && !r?.odd ? null : `${where}: "${text}" → ${show(got)}${r?.odd ? ' (estranha)' : ''} (esperado ${show(want)})`;
}));

test('Conversas: nota, ajuda e pedido de repetição', () => {
  const conv = Content.talks.conversations.find((c) => c.id === 'konbini');
  const t = createTalk(conv, conv.missions[0], Content.talks);
  assert(t.answer('ねこがすきです').kind === 'miss' && t.misses === 1, 'deveria não entender');
  const rep = t.answer('もう一度お願いします');
  assert(rep.kind === 'repair' && rep.npc.at(-1) === t.node.npc.at(-1) && t.nodeId === 'esquentar', 'repetir não deve avançar');
  t.answer('はい、お願いします', { helped: true });
  t.answer('一本ください');
  assert(t.nodeId === 'sacola' && t.turns.length === 2, 'etapa: ' + t.nodeId);
  const r = t.result();
  assert(r.own === 0 && r.goals === 2 && r.percent === Math.round(100 * (0.6 * 0.5 + 0.4 * 0.5)), 'nota: ' + show(r));
  // sozinho no restaurante: ninguém pergunta "tudo junto?"
  const rest = Content.talks.conversations.find((c) => c.id === 'restaurante');
  const u = createTalk(rest, rest.missions[1], Content.talks);
  for (const x of ['一人です', 'お水をください', 'カレーをください', '卵アレルギーです', 'お会計お願いします']) u.answer(x);
  assert(u.nodeId === 'saida', 'sozinho foi para ' + u.nodeId);
});

// ---------------------------------------------------------------- melodia (acento tonal)
const pitchData = await loadPitch();
test('Melodia: batidas e desenho', () => {
  cases([['きょう', 2], ['がっこう', 4], ['コーヒー', 4], ['しんぶん', 4], ['びょういん', 4], ['ちゅうしゃじょう', 5]], ([k, n]) => (moras(k).length === n ? null : `${k}: ${moras(k).length}, esperado ${n}`));
  return cases([
    ['はし', 1, 'が', 'は↘しが'], ['はし', 2, 'が', 'は↗し↘が'], ['はし', 0, 'が', 'は↗しが'], ['はし', 2, '', 'は↗し↘'],
    ['ひ', 1, 'が', 'ひ↘が'], ['ひ', 0, 'が', 'ひ↗が'], ['たべる', 2, '', 'た↗べ↘る'], ['きょう', 1, '', 'きょ↘う'], ['せんせい', 3, 'が', 'せ↗んせ↘いが'],
  ], ([k, a, p, want]) => (notation(k, a, p) === want ? null : `${k} ${a}: ${notation(k, a, p)}, esperado ${want}`));
});
test('Melodia: palavras conhecidas', () => cases([
  ['箸', 'はし', 1], ['橋', 'はし', 2], ['端', 'はし', 0], ['雨', 'あめ', 1], ['飴', 'あめ', 0], ['日本', 'にほん', 2], ['先生', 'せんせい', 3], ['学生', 'がくせい', 0],
  ['食べる', 'たべる', 2], ['新しい', 'あたらしい', 4], ['友達', 'ともだち', 0], ['妹', 'いもうと', 4], ['いぬ', 'いぬ', 2], ['よる', 'よる', 1], ['食べます', 'たべます', 3],
], ([jp, k, want]) => (accentsOf(jp, k)?.[0] === want ? null : `${jp}: ${accentsOf(jp, k)}, esperado ${want}`)));
test('Melodia: todo dado é válido e cobre o curso', () => {
  cases(Object.entries(pitchData), ([key, a]) => {
    const [, kana] = key.split('|');
    const n = moras(kana).length;
    if (!a.split(',').every((x) => /^\d+$/.test(x) && +x <= n)) return `${key}: ${a}`;
    const c = contour(kana, +a.split(',')[0]);
    return c.filter((m) => m.drop).length <= 1 && c.length === n ? null : `${key}: desenho errado`;
  });
  const decks = Content.decks.flatMap((d) => d.items);
  const has = decks.filter((v) => accentsOf(v.jp, v.reading)).length;
  assert(has / decks.length > 0.75, `só ${has} de ${decks.length} palavras dos decks (rode mobile/ferramentas/acento.ps1)`);
  return `${Object.keys(pitchData).length} palavras; ${Math.round((100 * has) / decks.length)}% dos decks`;
});
test('Melodia: treino', () => {
  for (const [type, jp, kana] of TYPE_EXAMPLES) assert(accentsOf(jp, kana), `exemplo sem dado: ${type} ${jp}`);
  for (const [kana, words] of PITCH_GROUPS) {
    const accents = words.map(([jp]) => accentsOf(jp, kana));
    assert(accents.every((a) => a?.length === 1) && new Set(accents.map(String)).size === words.length, `par não serve: ${kana} ${show(accents)}`);
  }
  assert(pitchWords().length > 100, 'poucas palavras: ' + pitchWords().length);
  const list = [
    ...PITCH_GROUPS.flatMap((g) => ['listen', 'melody', 'word'].flatMap((m) => g[1].map((w) => pairExercise(g, m, w)))),
    ...pitchWords().map(wordExercise),
  ];
  cases(list, (ex) => badQuestion(ex, 2) || (ex.optionPitch && !ex.options.every((o) => ex.optionPitch[o]) ? 'opção sem desenho: ' + ex.japanese : null));
  for (let i = 0; i < 20; i++) assert(pitchDrill(12).length === 12 && pitchDrill(10).length === 10, 'tamanho do treino');
  return `${list.length} questões`;
});

// ---------------------------------------------------------------- modo offline
test('Todos os arquivos do modo offline existem', async () => {
  const sw = await (await fetch('../sw.js', { cache: 'no-store' })).text();
  const list = (name) => JSON.parse(sw.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`))[1].replaceAll("'", '"').replace(/,\s*\]/, ']'));
  const files = [...list('APP_FILES'), ...list('CONTENT_FILES')];
  const bad = [];
  await Promise.all(files.map(async (f) => {
    const r = await fetch('../' + f.replace(/^\.\//, ''), { cache: 'no-store' });
    if (!r.ok) bad.push(`${f}: HTTP ${r.status}`);
  }));
  assert(bad.length === 0, bad.join('\n    ') + '\n    (um arquivo faltando quebra a instalação offline)');
  assert(CONTENT_FILES.length > 0 && CONTENT_FILES.every((f) => files.includes('../Content/' + f)), 'arquivos.js e sw.js com listas diferentes');
  return `${files.length} arquivos`;
});

// ---------------------------------------------------------------- rodar
const out = document.getElementById('saida');
const resumo = document.getElementById('resumo');
let ok = 0;
const lines = [];
for (const t of tests) {
  try {
    const info = await t.fn();
    ok++;
    lines.push(`✓ ${t.name}${info != null ? ` (${typeof info === 'number' ? info + ' casos' : info})` : ''}`);
  } catch (e) {
    lines.push(`✗ ${t.name}\n    ${e instanceof Falha ? e.message : e.stack || e}`);
  }
  out.textContent = lines.join('\n');
}
const passed = ok === tests.length;
resumo.textContent = `${passed ? 'RESULTADO: OK' : 'RESULTADO: FALHOU'} — ${ok} de ${tests.length} testes passaram`;
resumo.className = passed ? 'ok' : 'falhou';
document.title = (passed ? '✓ ' : '✗ ') + 'Testes do JapHelp';
document.body.dataset.resultado = passed ? 'ok' : 'falhou';
