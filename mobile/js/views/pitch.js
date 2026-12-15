// Melodia das palavras (acento tonal): explicação, os quatro tipos, pares para comparar e o treino.
import { Store } from '../store.js';
import { Speech } from '../speech.js';
import { h, icons, infoBox, jpText, pitchMark, section } from '../ui.js';
import { page } from './common.js';
import { TYPES, accentsOf, canPlayMelody, playMelody } from '../pitch.js';
import { PITCH_GROUPS, TYPE_EXAMPLES, pitchDrill } from '../pitch-drill.js';
import { App } from '../app.js';

function start() {
  App.runExercises({
    title: 'Melodia das palavras',
    generator: () => pitchDrill(12),
    onComplete: (r) => { Store.addXp(r.correct * 2); return `+${r.correct * 2} XP`; },
  });
}

function wordRow(jp, kana, pt, particle) {
  const accent = accentsOf(jp, kana)?.[0];
  return h('div.pitch-row',
    h('div.pitch-word',
      h('div', jpText('strong.pitch-jp', jp, null), h('span.muted.small', ' ' + pt)),
      accent == null ? null : pitchMark(kana, accent, particle)),
    accent != null && canPlayMelody()
      ? h('button.icon-btn.soft', { type: 'button', 'aria-label': `Ouvir a melodia de ${jp}`, onclick: () => playMelody(kana, accent, particle) }, '♪') : null,
    Speech.available
      ? h('button.icon-btn.soft', { type: 'button', 'aria-label': `Ouvir ${jp} com voz`, onclick: () => Speech.speak(jp + particle) }, icons.volume) : null);
}

export function PitchView() {
  const ready = accentsOf('橋', 'はし') != null;
  return page(
    h('div.sub-head', h('button.icon-btn.ghost', { type: 'button', 'aria-label': 'Voltar', onclick: () => App.go('drills') }, icons.back),
      h('h1.page-title', 'Melodia das palavras')),
    h('p.page-sub', 'Em japonês cada batida da palavra é alta ou baixa. Mudar a melodia pode mudar a palavra: 箸 (pauzinhos), 橋 (ponte) e 端 (beirada) são todas はし.'),
    ready ? h('button.btn.primary.wide', { type: 'button', onclick: start }, '▶ Treinar (12 questões)')
      : infoBox('Não consegui carregar os dados de melodia. Abra o app com internet e tente de novo.', 'warn'),
    section('Como ler o desenho'),
    h('div.card',
      h('p', 'A linha em cima marca as batidas altas. O cantinho que desce mostra onde a voz cai. O が no fim ajuda a ouvir: há palavras que só caem nele.'),
      h('div.pitch-list', TYPE_EXAMPLES.map(([type, jp, kana, pt]) => h('div',
        h('div.small', h('strong', { lang: 'ja' }, TYPES[type][0]), ` · ${TYPES[type][1]}`),
        wordRow(jp, kana, pt, 'が'))))),
    section('Compare os pares'),
    h('p.muted.small', '♪ toca só a melodia, sempre exata. 🔊 usa a voz do aparelho, que às vezes erra o acento.'),
    h('div.pitch-groups', PITCH_GROUPS.map(([kana, words, verb]) => h('div.card.pitch-list', words.map(([jp, pt]) => wordRow(jp, kana, pt, verb ? '' : 'が'))))),
    infoBox('• É a melodia do japonês padrão, de Tóquio. Em Osaka e em Kyoto muita coisa é diferente.\n' +
      '• Não trave por causa disso: pelo contexto, todo mundo entende. Comece ouvindo e imitando.\n' +
      '• Algumas palavras têm mais de uma melodia aceita; o app mostra a mais comum.\n' +
      '• Nem toda palavra do curso tem esse dado. Dá para esconder a melodia em Ajustes.', 'neutral'),
    h('p.muted.small', 'Dados de acento: UniDic, © The UniDic Consortium, licença BSD.'),
  );
}
