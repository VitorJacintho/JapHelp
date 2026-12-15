// Sugestão de nome brasileiro em katakana, por regras de som (é uma sugestão: quem decide a escrita é a pessoa).
const ROWS = {
  '': ['ア', 'イ', 'ウ', 'エ', 'オ'],
  k: ['カ', 'キ', 'ク', 'ケ', 'コ'], g: ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ'],
  s: ['サ', 'シ', 'ス', 'セ', 'ソ'], z: ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ'],
  t: ['タ', 'チ', 'トゥ', 'テ', 'ト'], d: ['ダ', 'ジ', 'ドゥ', 'デ', 'ド'],
  n: ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ'], m: ['マ', 'ミ', 'ム', 'メ', 'モ'],
  b: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'], v: ['バ', 'ビ', 'ブ', 'ベ', 'ボ'], p: ['パ', 'ピ', 'プ', 'ペ', 'ポ'],
  f: ['ファ', 'フィ', 'フ', 'フェ', 'フォ'], r: ['ラ', 'リ', 'ル', 'レ', 'ロ'], l: ['ラ', 'リ', 'ル', 'レ', 'ロ'],
  j: ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ'], x: ['シャ', 'シ', 'シュ', 'シェ', 'ショ'],
  L: ['リャ', 'リ', 'リュ', 'リェ', 'リョ'], N: ['ニャ', 'ニ', 'ニュ', 'ニェ', 'ニョ'],
  w: ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ'], K: ['クア', 'クイ', 'ク', 'クエ', 'クオ'], G: ['グア', 'グイ', 'グ', 'グエ', 'グオ'],
};
// consoante sem vogal depois (as outras usam a coluna do "u")
const ALONE = { t: 'ト', d: 'ド', j: 'ジ', L: 'ル', N: 'ン', w: 'ウ', m: 'ン', n: 'ン' };
const V = 'aiueo';
// nomes com jeito já consagrado, que as regras não alcançam
const USUAL = {
  lucas: 'ルーカス', david: 'ダビド', william: 'ウィリアム', washington: 'ワシントン', wellington: 'ウェリントン', michael: 'マイケル',
  kelly: 'ケリー', emily: 'エミリー', thomas: 'トーマス', arthur: 'アルトゥール', victor: 'ビクトル', bruno: 'ブルーノ',
};

function word(raw) {
  const plain = raw.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase();
  if (Object.hasOwn(USUAL, plain)) return USUAL[plain];
  // sons do português viram códigos de uma letra: S = s forte (ç, ss), L = lh, N = nh, K = qua, G = gua, ~ = nasal
  const s = raw.toLowerCase().normalize('NFC')
    .replace(/ç/g, 'S').replace(/ã/g, 'a~').replace(/õ/g, 'o~')
    .normalize('NFD').replace(/\p{Mn}/gu, '').replace(/[^a-zS~]/g, '')
    .replace(/lh/g, 'L').replace(/nh/g, 'N').replace(/ch|sh/g, 'x').replace(/ph/g, 'f').replace(/th/g, 't')
    .replace(/sc(?=[ei])/g, 'S').replace(/c(?=[eiy])/g, 'S').replace(/ss/g, 'S').replace(/ck/g, 'k')
    .replace(/qu(?=[ei])/g, 'k').replace(/qu/g, 'K').replace(/gu(?=[ei])/g, 'H').replace(/gu(?=[ao])/g, 'G')
    .replace(/g(?=[eiy])/g, 'j').replace(/H/g, 'g').replace(/[cq]/g, 'k').replace(/h/g, '').replace(/y/g, 'i')
    .replace(/([b-df-hj-np-tv-z])\1+/g, '$1')
    .replace(/([aiueo~])s(?=[aiueo])/g, '$1z').replace(/z$/, 's').replace(/x$/, 'ks').replace(/S/g, 's');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '~') { out += 'ン'; continue; }
    if (V.includes(c)) {
      if (c === 'o' && s[i - 1] === '~') continue; // "João" soa ジョアン, sem a última vogal
      out += ROWS[''][V.indexOf(c)];
      continue;
    }
    const v = V.indexOf(s[i + 1] ?? '-');
    if (v >= 0) { out += ROWS[c][v]; i++; } else out += ALONE[c] ?? ROWS[c][2];
  }
  return out;
}

/** "Ana Souza" → "アナ ソウザ" */
export const nameToKatakana = (name) => (name || '').trim().split(/[\s.\-]+/).map(word).filter(Boolean).join(' ');
