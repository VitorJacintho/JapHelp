// Preencher formulários: fichas fictícias (prefeitura, banco, clínica e currículo) com correção campo a campo.
// Os dados são sempre de uma pessoa inventada: o app nunca pede dados reais.
import * as Kana from './kana.js';
import { makeExercise, shuffle } from './exercises.js';
import { pick, withOptions } from './drills.js';
import { today } from './store.js';

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const datePt = ({ y, m, d }) => `${d === 1 ? '1º' : d} de ${MONTHS[m - 1]} de ${y}`;

// =====================================================================
// CALENDÁRIO JAPONÊS
// =====================================================================
const ERAS = [['令和', 2019, 5, 1], ['平成', 1989, 1, 8], ['昭和', 1926, 12, 25]];
/** 5/3/2003 → { era: '平成', year: 15 } */
export function toEra({ y, m, d }) {
  const n = y * 10000 + m * 100 + d;
  const e = ERAS.find(([, ey, em, ed]) => n >= ey * 10000 + em * 100 + ed);
  return e ? { era: e[0], year: y - e[1] + 1 } : null;
}
const ERA_TIP = '令和 = ano − 2018 · 平成 = ano − 1988 · 昭和 = ano − 1925';
export const ERA_NAMES = ['西暦', '令和', '平成', '昭和'];

export function dateJp(v, era = false) {
  const e = era ? toEra(v) : null;
  return `${e ? e.era + e.year : v.y}年${v.m}月${v.d}日`;
}

// =====================================================================
// PESSOA INVENTADA
// =====================================================================
// [como no passaporte, escritas aceitas em katakana]
const SURNAMES = [
  ['SOUZA', ['ソウザ', 'スーザ', 'ソーザ']], ['SILVA', ['シルバ', 'シウバ']], ['OLIVEIRA', ['オリベイラ']], ['SANTOS', ['サントス']],
  ['COSTA', ['コスタ']], ['PEREIRA', ['ペレイラ']], ['LIMA', ['リマ']], ['MARTINS', ['マルチンス', 'マルティンス']],
];
const GIVEN = {
  f: [['ANA', ['アナ']], ['JULIA', ['ジュリア']], ['MARIANA', ['マリアナ']], ['CAMILA', ['カミラ']]],
  m: [['LUCAS', ['ルーカス', 'ルカス']], ['PEDRO', ['ペドロ']], ['GABRIEL', ['ガブリエル']], ['BRUNO', ['ブルーノ', 'ブルノ']]],
};
// parts: do maior para o menor [japonês, leitura]; pt: do jeito brasileiro, do menor para o maior
const PLACES = [
  { zip: '530-0001', parts: [['大阪府', 'おおさかふ'], ['大阪市', 'おおさかし'], ['北区', 'きたく'], ['梅田', 'うめだ']], pt: 'bairro Umeda, distrito Kita-ku, cidade de Osaka, província de Osaka' },
  { zip: '160-0023', parts: [['東京都', 'とうきょうと'], ['新宿区', 'しんじゅくく'], ['西新宿', 'にししんじゅく']], pt: 'bairro Nishi-Shinjuku, distrito Shinjuku-ku, Tóquio' },
  { zip: '810-0001', parts: [['福岡県', 'ふくおかけん'], ['福岡市', 'ふくおかし'], ['中央区', 'ちゅうおうく'], ['天神', 'てんじん']], pt: 'bairro Tenjin, distrito Chuo-ku, cidade de Fukuoka, província de Fukuoka' },
  { zip: '460-0008', parts: [['愛知県', 'あいちけん'], ['名古屋市', 'なごやし'], ['中区', 'なかく'], ['栄', 'さかえ']], pt: 'bairro Sakae, distrito Naka-ku, cidade de Nagoya, província de Aichi' },
];
const BUILDINGS = [['さくらハイツ', 'さくらハイツ', 'Sakura Heights'], ['コーポ山田', 'コーポやまだ', 'Corpo Yamada'], ['みどり荘', 'みどりそう', 'Midori-so']];
const ILLNESS = [
  { symptoms: ['発熱', 'せき'], pt: 'febre e tosse' },
  { symptoms: ['頭痛', '吐き気'], pt: 'dor de cabeça e enjoo' },
  { symptoms: ['腹痛', '下痢'], pt: 'dor de barriga e diarreia' },
  { symptoms: ['のどの痛み', '鼻水'], pt: 'dor de garganta e nariz escorrendo' },
];
const SINCE = [['今日', 'きょう', 'hoje'], ['昨日', 'きのう', 'ontem'], ['3日前', 'みっかまえ', 'três dias atrás'], ['1週間前', 'いっしゅうかんまえ', 'uma semana atrás']];
const WEEK_DAYS = { 1: 'いちにち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか' };

const asDate = (d) => ({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });

export function makePerson(now = today()) {
  const sex = pick(['f', 'm']);
  return {
    sex, surname: pick(SURNAMES), given: pick(GIVEN[sex]),
    birth: { y: now.getFullYear() - rand(19, 28), m: rand(1, 12), d: rand(1, 28) },
    place: pick(PLACES), building: pick(BUILDINGS), block: `${rand(1, 5)}-${rand(1, 12)}-${rand(1, 20)}`, room: `${rand(1, 4)}0${rand(1, 6)}`,
    phone: `090-${rand(1000, 9999)}-${rand(1000, 9999)}`,
    today: asDate(now), moved: asDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - rand(2, 10))),
    illness: pick(ILLNESS), since: pick(SINCE), allergy: pick([true, false]), medicine: pick([true, false]),
    jlpt: pick(['N4', 'N5']), shift: rand(2, 4),
  };
}

const cap = (s) => s[0] + s.slice(1).toLowerCase();
export const fullName = (p) => `${cap(p.given[0])} ${cap(p.surname[0])}`;
export function ageOf({ birth: b, today: t }) {
  return t.y - b.y - (t.m * 100 + t.d < b.m * 100 + b.d ? 1 : 0);
}
export function addressParts(p) {
  const [town, townRd] = p.place.parts.at(-1);
  return [...p.place.parts.slice(0, -1), [town + p.block, townRd + p.block], [p.building[0], p.building[1]], [p.room + '号室', p.room + 'ごうしつ']];
}
const addressPt = (p) => `apartamento ${p.room}, prédio ${p.building[2]}, ${p.block}, ${p.place.pt}`;

// =====================================================================
// CAMPOS
// =====================================================================
// label: [japonês, leitura, português]. tip: explicação mostrada depois de conferir.
const YEAR_TIP = '西暦 é o ano do nosso calendário. A ordem é ano, mês e dia.';
const F = {
  name: (p) => ({
    key: 'nome', kind: 'latin', label: ['氏名（ローマ字）', 'しめい（ローマじ）', 'nome completo, em letras latinas'],
    answer: `${p.surname[0]} ${p.given[0]}`, reversed: `${p.given[0]} ${p.surname[0]}`, tip: 'No Japão o sobrenome vem primeiro, como no 在留カード.',
  }),
  kanaName: (p, script = 'katakana') => {
    const conv = script === 'katakana' ? (x) => x : Kana.toHiragana;
    const all = (a, b) => a[1].flatMap((x) => b[1].map((y) => conv(`${x} ${y}`)));
    return {
      key: 'furigana', kind: 'kana', script,
      label: script === 'katakana' ? ['フリガナ', 'フリガナ', 'leitura do nome, em katakana'] : ['ふりがな', 'ふりがな', 'leitura do nome, em hiragana'],
      accepted: all(p.surname, p.given), answer: all(p.surname, p.given)[0], reversed: all(p.given, p.surname),
      tip: 'フリガナ, escrito em katakana, pede katakana; ふりがな, em hiragana, pede hiragana. O sobrenome vem primeiro.',
    };
  },
  date: (key, label, value, era) => ({ key, kind: 'date', label, value, era, tip: era ? ERA_TIP : YEAR_TIP }),
  birth: (p, era = false) => F.date('nascimento', era
    ? ['生年月日（和暦）', 'せいねんがっぴ（われき）', 'data de nascimento, no calendário japonês']
    : ['生年月日（西暦）', 'せいねんがっぴ（せいれき）', 'data de nascimento, no calendário ocidental'], p.birth, era),
  zip: (p) => ({ key: 'cep', kind: 'digits', label: ['郵便番号 〒', 'ゆうびんばんごう', 'código postal'], answer: p.place.zip, tip: '〒 é o símbolo do correio: depois dele vêm 7 números.' }),
  phone: (p) => ({ key: 'telefone', kind: 'digits', label: ['電話番号', 'でんわばんごう', 'número de telefone'], answer: p.phone, tip: 'Celulares têm 11 números e começam com 070, 080 ou 090.' }),
  address: (p, label) => ({
    key: 'endereco', kind: 'order', label, tiles: addressParts(p), answer: addressParts(p).map((x) => x[0]).join(''),
    tip: 'Do maior para o menor: província, cidade, distrito, bairro e número, prédio, apartamento. É o contrário do Brasil.',
  }),
  brazil: (label, tip) => ({ key: 'pais', kind: 'kana', script: 'katakana', label, accepted: ['ブラジル'], answer: 'ブラジル', tip }),
  choice: (key, label, options, answer, tip) => ({ key, kind: 'choice', label, options, answer, tip }),
  sex: (p) => F.choice('sexo', ['性別', 'せいべつ', 'sexo'], [['男', 'おとこ', 'masculino'], ['女', 'おんな', 'feminino']], p.sex === 'f' ? '女' : '男', '男 = masculino · 女 = feminino'),
};
const YES_NO = [['あり', '', 'tem'], ['なし', '', 'não tem']];
const sexPt = (p) => (p.sex === 'f' ? 'feminino' : 'masculino');
const shiftOption = (n) => [`週${n}日勤務を希望します。`, `しゅう${WEEK_DAYS[n]}きんむをきぼうします。`, `quero trabalhar ${n} ${n === 1 ? 'dia' : 'dias'} por semana`];

/** facts: o que a pessoa precisa saber para preencher, em português e na ordem brasileira. */
export const FORMS = [
  {
    id: 'prefeitura', icon: '役', title: 'Registro de endereço', jp: ['転入届', 'てんにゅうとどけ'], where: 'Prefeitura · até 14 dias depois de se mudar',
    scene: (p) => `${fullName(p)} chegou do Brasil para estudar, mora ${p.sex === 'f' ? 'sozinha' : 'sozinho'} e foi à prefeitura registrar o endereço novo.`,
    facts: (p) => [['Nome', fullName(p)], ['Nascimento', datePt(p.birth)], ['Sexo', sexPt(p)], ['Hoje é', datePt(p.today)], ['Mudou-se em', datePt(p.moved)],
      ['Endereço novo', addressPt(p)], ['Morava antes', 'no Brasil'], ['Visto', 'de estudante']],
    fields: (p) => [
      F.date('entrega', ['届出日（和暦）', 'とどけでび（われき）', 'data de entrega da ficha, no calendário japonês'], p.today, true),
      F.date('mudanca', ['異動日（和暦）', 'いどうび（われき）', 'data da mudança, no calendário japonês'], p.moved, true),
      F.name(p), F.kanaName(p), F.birth(p), F.sex(p),
      F.address(p, ['新しい住所', 'あたらしいじゅうしょ', 'endereço novo']),
      F.brazil(['前の住所', 'まえのじゅうしょ', 'endereço anterior'], 'Quem vem do exterior escreve só o nome do país, em katakana.'),
      F.choice('chefe', ['世帯主', 'せたいぬし', 'responsável pelo domicílio'], [['本人', 'ほんにん', 'a própria pessoa'], ['父', 'ちち', 'pai'], ['大家', 'おおや', 'dono do imóvel']], '本人', 'Quem mora sozinho é o próprio 世帯主: marque 本人.'),
      F.choice('visto', ['在留資格', 'ざいりゅうしかく', 'tipo de visto'], [['留学', 'りゅうがく', 'estudo'], ['短期滞在', 'たんきたいざい', 'turismo, visita curta'], ['永住者', 'えいじゅうしゃ', 'residente permanente']], '留学', '留学 = estudar no exterior. O tipo de visto está escrito no 在留カード.'),
    ],
  },
  {
    id: 'banco', icon: '銀', title: 'Abertura de conta', jp: ['口座開設申込書', 'こうざかいせつもうしこみしょ'], where: 'Banco · leve o 在留カード com o endereço',
    scene: (p) => `${fullName(p)} quer abrir uma conta para pagar as despesas do dia a dia.`,
    facts: (p) => [['Nome', fullName(p)], ['Nascimento', datePt(p.birth)], ['Nacionalidade', 'brasileira'], ['Endereço', addressPt(p)], ['Código postal', p.place.zip],
      ['Celular', p.phone], ['Ocupação', 'estudante'], ['Uso da conta', 'despesas do dia a dia'], ['Hoje é', datePt(p.today)]],
    fields: (p) => [
      F.date('pedido', ['お申込日（西暦）', 'おもうしこみび（せいれき）', 'data do pedido, no calendário ocidental'], p.today, false),
      F.kanaName(p), F.name(p), F.birth(p, true),
      F.brazil(['国籍', 'こくせき', 'nacionalidade'], 'Nomes de países estrangeiros são escritos em katakana.'),
      F.zip(p), F.address(p, ['ご住所', 'ごじゅうしょ', 'endereço']), F.phone(p),
      F.choice('ocupacao', ['ご職業', 'ごしょくぎょう', 'profissão'], [['会社員', 'かいしゃいん', 'funcionário de empresa'], ['学生', 'がくせい', 'estudante'], ['無職', 'むしょく', 'sem ocupação'], ['自営業', 'じえいぎょう', 'autônomo']], '学生', 'O ご na frente da pergunta é só educação: 職業 = profissão.'),
      F.choice('uso', ['ご利用目的', 'ごりようもくてき', 'para que vai usar a conta'], [['生活費決済', 'せいかつひけっさい', 'pagar despesas do dia a dia'], ['投資', 'とうし', 'investimento'], ['事業費決済', 'じぎょうひけっさい', 'pagar despesas de empresa']], '生活費決済', '生活費 = custo de vida. 事業 = negócio, empresa.'),
      F.choice('senha', ['暗証番号', 'あんしょうばんごう', 'senha de 4 números: como escolher?'], [[`${pad(p.birth.m)}${pad(p.birth.d)} (aniversário)`, '', ''], ['1234 (sequência)', '', ''], ['4 números que só você sabe', '', '']], '4 números que só você sabe', 'Aniversário, telefone e sequências são fáceis de adivinhar e muitos bancos recusam. Não conte a senha a ninguém, nem ao atendente.'),
    ],
  },
  {
    id: 'clinica', icon: '医', title: 'Ficha da clínica', jp: ['問診票', 'もんしんひょう'], where: 'Clínica · você preenche antes da consulta',
    scene: (p) => `${fullName(p)} não está bem e foi à clínica do bairro pela primeira vez.`,
    facts: (p) => [['Nome', fullName(p)], ['Nascimento', datePt(p.birth)], ['Sexo', sexPt(p)], ['Celular', p.phone], ['Está com', p.illness.pt], ['Começou', p.since[2]],
      ['Alergia', p.allergy ? 'tem, a um remédio' : 'não tem'], ['Remédios', p.medicine ? 'toma um todos os dias' : 'não toma nenhum']],
    fields: (p) => [
      F.kanaName(p, 'hiragana'), F.name(p), F.birth(p, true), F.sex(p), F.phone(p),
      {
        key: 'sintomas', kind: 'multi', label: ['どうしましたか', 'どうしましたか', 'o que você está sentindo? (marque todos)'],
        options: [['発熱', 'はつねつ', 'febre'], ['せき', 'せき', 'tosse'], ['鼻水', 'はなみず', 'nariz escorrendo'], ['のどの痛み', 'のどのいたみ', 'dor de garganta'],
          ['頭痛', 'ずつう', 'dor de cabeça'], ['腹痛', 'ふくつう', 'dor de barriga'], ['吐き気', 'はきけ', 'enjoo'], ['下痢', 'げり', 'diarreia']],
        answers: p.illness.symptoms, tip: '痛 = dor: 頭痛 (cabeça), 腹痛 (barriga), のどの痛み (garganta). 熱 = febre.',
      },
      F.choice('desde', ['いつからですか', 'いつからですか', 'desde quando?'], SINCE, p.since[0], '〜前 = há tanto tempo: 3日前 (há 3 dias), 1週間前 (há 1 semana).'),
      F.choice('alergia', ['薬や食べ物のアレルギー', 'くすりやたべもののアレルギー', 'alergia a remédio ou comida'], YES_NO, p.allergy ? 'あり' : 'なし', 'あり = tem · なし = não tem. Se tiver, diga o nome do remédio no balcão.'),
      F.choice('remedio', ['現在飲んでいる薬', 'げんざいのんでいるくすり', 'remédios que toma hoje'], YES_NO, p.medicine ? 'あり' : 'なし', '現在 = atualmente. Leve a caixa ou uma foto do remédio.'),
    ],
  },
  {
    id: 'curriculo', icon: '履', title: 'Currículo de arubaito', jp: ['履歴書', 'りれきしょ'], where: 'Trabalho · leve na entrevista, com foto',
    scene: (p) => `${fullName(p)} vai a uma entrevista num konbini e precisa do currículo no padrão japonês.`,
    facts: (p) => [['Nome', fullName(p)], ['Nascimento', datePt(p.birth)], ['Hoje é', datePt(p.today)], ['Endereço', addressPt(p)], ['Celular', p.phone],
      ['Estudo', 'estuda agora numa escola de japonês'], ['Certificado', `passou no JLPT ${p.jlpt}`], ['Quer trabalhar', `${p.shift} dias por semana`]],
    fields: (p) => [
      F.kanaName(p, 'hiragana'), F.name(p), F.birth(p),
      { key: 'idade', kind: 'digits', label: ['年齢（満 歳）', 'ねんれい（まん さい）', 'idade, em anos completos'], answer: String(ageOf(p)), tip: '満〜歳 = anos completos, como se conta no Brasil.' },
      F.address(p, ['現住所', 'げんじゅうしょ', 'endereço atual']), F.phone(p),
      F.choice('estudo', ['学歴：日本語学校', 'がくれき：にほんごがっこう', 'estudos: escola de japonês'], [['卒業', 'そつぎょう', 'formado'], ['在学中', 'ざいがくちゅう', 'cursando'], ['中退', 'ちゅうたい', 'parou de estudar']], '在学中', '〜中 = em andamento: 在学中 (cursando). 入学 = entrou, 卒業 = formou-se.'),
      F.choice('licencas', ['免許・資格', 'めんきょ・しかく', 'licenças e certificados'], [
        [`日本語能力試験${p.jlpt}合格`, `にほんごのうりょくしけん${p.jlpt}ごうかく`, `aprovado no JLPT ${p.jlpt}`],
        [`日本語能力試験${p.jlpt}不合格`, `にほんごのうりょくしけん${p.jlpt}ふごうかく`, `reprovado no JLPT ${p.jlpt}`],
        ['普通自動車免許', 'ふつうじどうしゃめんきょ', 'carteira de motorista']], `日本語能力試験${p.jlpt}合格`, '合格 = aprovado · 不合格 = reprovado. 日本語能力試験 é o nome do JLPT.'),
      F.choice('desejo', ['本人希望', 'ほんにんきぼう', 'seus pedidos (dias, horário)'], [p.shift - 1, p.shift, p.shift + 1].map(shiftOption), shiftOption(p.shift)[0], '週〜日 = dias por semana. Durante as aulas, estudantes podem trabalhar até 28 horas por semana.'),
      F.choice('fim', ['学歴・職歴の最後の行', 'がくれき・しょくれきのさいごのぎょう', 'última linha de estudos e empregos'], [['以上', 'いじょう', 'fim, é só isso'], ['終わり', 'おわり', 'acabou'], ['さようなら', '', 'adeus']], '以上', 'A lista de estudos e empregos sempre fecha com 以上, no canto direito.'),
    ],
  },
];

// =====================================================================
// CORREÇÃO
// =====================================================================
const VU = { 'ヴァ': 'バ', 'ヴィ': 'ビ', 'ヴェ': 'ベ', 'ヴォ': 'ボ', 'ヴ': 'ブ' };
/** Kana sem espaço, ponto ou traço longo: ルカス e ルーカス contam igual. */
const flat = (s) => String(s ?? '').normalize('NFKC').replace(/ヴ[ァィェォ]?/g, (m) => VU[m]).replace(/[\s・ー-]/g, '');
const latin = (s) => String(s ?? '').normalize('NFKD').replace(/\p{Mn}/gu, '').toUpperCase().replace(/[^A-Z]+/g, ' ').trim();
const digits = (s) => String(s ?? '').normalize('NFKC').replace(/\D/g, '');

/**
 * value: texto (latin, kana, digits), { era, y, m, d } (date), lista de textos (order, multi) ou texto (choice).
 * Devolve { ok, note }; note explica um erro típico.
 */
export function gradeField(f, value) {
  const no = (note = null) => ({ ok: false, note });
  switch (f.kind) {
    case 'latin':
      if (latin(value) === f.answer) return { ok: true, note: null };
      if (latin(value) === f.reversed) return no('Quase: faltou pôr o sobrenome primeiro.');
      return no(Kana.containsJapanese(value) ? 'Aqui são letras latinas, como no passaporte.' : null);
    case 'kana': {
      const v = flat(value);
      if (!v) return no();
      const to = f.script === 'katakana' ? Kana.toKatakana : Kana.toHiragana;
      const has = (list, x) => !!list?.some((a) => flat(a) === x);
      if (has(f.accepted, v)) return { ok: true, note: null };
      if (has(f.accepted, to(v))) return no(`O som está certo, mas este campo pede ${f.script}.`);
      return no(has(f.reversed, to(v)) ? 'Quase: faltou pôr o sobrenome primeiro.' : null);
    }
    case 'digits': return { ok: digits(value) === digits(f.answer), note: null };
    case 'date': {
      const { y, m, d } = f.value;
      const v = value || {};
      const want = f.era ? toEra(f.value) : { era: '西暦', year: y };
      if (v.era === want.era && +v.y === want.year && +v.m === m && +v.d === d) return { ok: true, note: null };
      if (f.era && +v.y === y) return no('Aqui o ano é o do calendário japonês.');
      if (m !== d && +v.m === d && +v.d === m) return no('Primeiro o mês (月), depois o dia (日).');
      return no();
    }
    case 'order': return { ok: (value || []).join('') === f.answer, note: null };
    case 'multi': return { ok: [...(value || [])].sort().join() === [...f.answers].sort().join(), note: null };
    default: return { ok: value === f.answer, note: null };
  }
}

/** Resposta certa por extenso. */
export function answerText(f) {
  if (f.kind === 'date') return dateJp(f.value, f.era);
  if (f.kind === 'multi') return f.answers.join('、');
  return f.answer;
}

// =====================================================================
// TREINO RÁPIDO: PALAVRAS DE FICHA
// =====================================================================
export const FORM_WORDS = [
  ['氏名', 'しめい', 'nome completo'], ['住所', 'じゅうしょ', 'endereço'], ['生年月日', 'せいねんがっぴ', 'data de nascimento'], ['性別', 'せいべつ', 'sexo'],
  ['国籍', 'こくせき', 'nacionalidade'], ['電話番号', 'でんわばんごう', 'telefone'], ['郵便番号', 'ゆうびんばんごう', 'código postal'], ['署名', 'しょめい', 'assinatura'],
  ['職業', 'しょくぎょう', 'profissão'], ['年齢', 'ねんれい', 'idade'], ['勤務先', 'きんむさき', 'local de trabalho'], ['緊急連絡先', 'きんきゅうれんらくさき', 'contato de emergência'],
  ['世帯主', 'せたいぬし', 'responsável pelo domicílio'], ['在留資格', 'ざいりゅうしかく', 'tipo de visto'], ['記入日', 'きにゅうび', 'data do preenchimento'], ['押印', 'おういん', 'carimbo (hanko)'],
  ['続柄', 'つづきがら', 'parentesco'], ['有効期限', 'ゆうこうきげん', 'validade'], ['暗証番号', 'あんしょうばんごう', 'senha numérica'], ['記入例', 'きにゅうれい', 'exemplo de preenchimento'],
];
export const INSTRUCTIONS = [
  ['該当するものに〇をつけてください。', 'がいとうする ものに 〇を つけて ください。', 'Circule o que se aplica a você'],
  ['太枠の中をご記入ください。', 'ふとわくの なかを ごきにゅう ください。', 'Preencha só dentro da borda grossa'],
  ['黒のボールペンでご記入ください。', 'くろの ボールペンで ごきにゅう ください。', 'Preencha com caneta preta'],
  ['裏面もご記入ください。', 'うらめんも ごきにゅう ください。', 'Preencha também o verso'],
  ['はっきりとお書きください。', 'はっきりと おかき ください。', 'Escreva de forma bem legível'],
  ['ここには記入しないでください。', 'ここには きにゅう しないで ください。', 'Não escreva neste espaço'],
  ['写真を貼ってください。', 'しゃしんを はって ください。', 'Cole a sua foto'],
  ['本人確認書類をお持ちください。', 'ほんにん かくにん しょるいを おもち ください。', 'Traga um documento de identidade'],
];

const others = (list, w, i) => shuffle(list.filter((x) => x !== w)).map((x) => x[i]);

/** mode: 'meaning' (o que o campo pede), 'field' (em qual campo vai), 'type' (digitar a leitura). */
export function formWordExercise(w, mode) {
  const base = { speakText: w[0], explanation: `${w[0]}（${w[1]}）= ${w[2]}` };
  if (mode === 'meaning') return withOptions(makeExercise({ ...base, type: 'choice', prompt: 'O que este campo pede?', japanese: w[0], japaneseReading: w[1] }), w[2], others(FORM_WORDS, w, 2));
  if (mode === 'field') return withOptions(makeExercise({ ...base, type: 'choice', prompt: `Em qual campo vai: ${w[2]}?`, optionsJapanese: true }), w[0], others(FORM_WORDS, w, 0));
  return makeExercise({ ...base, type: 'typing', prompt: `Escreva a leitura (romaji vira kana): ${w[0]}`, audioRevealsAnswer: true, accepted: [...new Set([w[1], w[1].replace(/づ/g, 'ず')])], hint: w[2] });
}

export function instructionExercise(w) {
  return withOptions(makeExercise({ type: 'choice', prompt: 'O que a ficha manda fazer?', japanese: w[0], japaneseReading: w[1], speakText: w[0], explanation: `${w[0]}\n${w[2]}` }), w[2], others(INSTRUCTIONS, w, 2));
}

/** Data do nosso calendário → calendário japonês. */
export function dateExercise(v = { y: rand(1992, today().getFullYear() - 1), m: rand(1, 12), d: rand(13, 28) }) {
  const { era, year } = toEra(v);
  const write = (e, y, m = v.m, d = v.d) => `${e}${y}年${m}月${d}日`;
  return withOptions(makeExercise({
    type: 'choice', prompt: `${datePt(v)}, no calendário japonês (和暦):`, optionsJapanese: true, speakText: write(era, year),
    explanation: `${v.y} = ${era}${year}年\n${ERA_TIP}`,
  }), write(era, year), shuffle([write(era, year + 1), write(era === '令和' ? '平成' : '令和', year), write(era, year > 1 ? year - 1 : 3)]));
}

/** フリガナ ou ふりがな: em que kana e em que ordem escrever o nome. */
export function kanaFieldExercise(p = makePerson(), script = pick(['katakana', 'hiragana'])) {
  const field = F.kanaName(p, script);
  const other = F.kanaName(p, script === 'katakana' ? 'hiragana' : 'katakana');
  return withOptions(makeExercise({
    type: 'choice', prompt: `${fullName(p)} vai preencher este campo. Como fica?`, japanese: field.label[0], speakText: field.label[0], optionsJapanese: true,
    explanation: `${field.answer}\n${field.tip}`,
  }), field.answer, [other.answer, field.reversed[0], `${p.surname[0]} ${p.given[0]}`]);
}

export function formsDrill(count = 12) {
  const words = shuffle(FORM_WORDS);
  const inst = shuffle(INSTRUCTIONS);
  const modes = ['meaning', 'field', 'type'];
  let w = 0;
  let n = 0;
  return Array.from({ length: count }, (_, i) => {
    if (i % 6 === 2) return instructionExercise(inst[n++ % inst.length]);
    if (i % 6 === 4) return dateExercise();
    if (i % 6 === 5) return kanaFieldExercise();
    return formWordExercise(words[w % words.length], modes[w++ % modes.length]);
  });
}
