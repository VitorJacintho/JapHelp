// Menu Praticar.
import { Content } from '../content.js';
import { Store } from '../store.js';
import { Trip, countdown } from '../trip.js';
import { h } from '../ui.js';
import { page, title } from './common.js';
import { startWeakSpots } from './home.js';
import { App } from '../app.js';

export function PracticeView() {
  const item = (icon, name, desc, route) => h('button.menu-item', { type: 'button', onclick: () => App.go(route) },
    h('span.menu-icon', { lang: 'ja' }, icon), h('span.menu-text', h('strong', name), h('small', desc)), h('span.chev', '›'));
  const weak = Object.keys(Store.data.Mistakes).length;
  return page(
    ...title('Praticar'),
    h('div.menu',
      item('旅', 'Minha viagem', Trip.active ? countdown(Trip.plan().days) : 'Plano de estudo até o embarque e lista de preparativos', 'trip'),
      item('あ', 'Hiragana & Katakana', 'Tabelas, quiz e escrita por traçado', 'kana'),
      item('漢', 'Kanji', `${Content.kanji.length} kanji: N5, N4, N3 e placas`, 'kanji'),
      item('語', 'Vocabulário', `${Content.decks.reduce((n, d) => n + d.items.length, 0)} palavras em ${Content.decks.length} decks`, 'vocab'),
      item('話', 'Frases úteis', `${Content.phrases.reduce((n, c) => n + c.phrases.length, 0)} frases para situações reais`, 'phrases'),
      item('会', 'Conversas', 'Simule o konbini, o restaurante e a prefeitura — com missões', 'talk'),
      item('書', 'Formulários', 'Preencha fichas da prefeitura, do banco, da clínica e o currículo', 'forms'),
      item('声', 'Treino de fala', 'Ouvir, gravar, comparar e verificar a pronúncia', 'speak'),
      item('試', 'Simulado JLPT', 'Prova N5, N4 ou N3 com tempo e nota por seção', 'exam'),
      item('練', 'Treinos', 'Conjugação, keigo, contadores, pares parecidos, melodia, números, partículas, ditado e fala', 'drills'),
      item('辞', 'Dicionário', 'Busca em português, romaji ou japonês', 'dict'),
      item('私', 'Minhas palavras', 'Cadastre palavras da aula ou da rua para revisar', 'mywords')),
    weak > 0 ? h('button.btn.wide', { type: 'button', onclick: startWeakSpots }, `🎯 Treinar pontos fracos (${weak})`) : null,
  );
}
