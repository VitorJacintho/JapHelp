// Minha viagem: contagem regressiva, plano de lições até o embarque e preparativos (lógica em ../trip.js).
import { Store, today } from '../store.js';
import { CHECKLIST, PACES, Trip, checkDue, countdown, dayString, parseDay } from '../trip.js';
import { h, icons, button, infoBox, jpSpan, lessonCard, progressBar, section, toast } from '../ui.js';
import { COLORS, page } from './common.js';
import { App } from '../app.js';

const br = (d) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const paceText = (p) => (p === 7 ? '1 por dia' : p === 14 ? '2 por dia' : `${p} por semana`);
const head = () => h('div.sub-head', h('button.icon-btn.ghost', { type: 'button', 'aria-label': 'Voltar', onclick: () => App.go('practice') }, icons.back),
  h('h1.page-title', 'Minha viagem'));

export function TripView(mode) {
  return Trip.active && mode !== 'edit' ? planPage() : setup();
}

function setup() {
  const cur = Trip.data;
  const date = h('input.search', { type: 'date', value: cur?.Date || '', 'aria-label': 'Data do embarque', required: true });
  let pace = cur?.Pace || 5;
  const chips = h('div.chips');
  const drawChips = () => chips.replaceChildren(...PACES.map((p) => h('button.chip' + (p === pace ? '.on' : ''), {
    type: 'button', 'aria-pressed': String(p === pace), onclick: () => { pace = p; drawChips(); },
  }, paceText(p))));
  drawChips();
  const save = (e) => {
    e.preventDefault();
    if (!parseDay(date.value)) { toast('Escolha a data do embarque.'); return; }
    Trip.set(date.value, pace);
    App.go('trip', true);
  };
  return page(head(),
    h('p.page-sub', 'Diga quando você embarca. O app monta um plano até lá, com prioridade para o que você vai usar na chegada: aeroporto, trem, compras, prefeitura, moradia e saúde.'),
    h('form.card.stack', { onsubmit: save },
      h('label.field.col', 'Data do embarque', date),
      h('div.field.col', 'Quantas lições você consegue fazer?', chips),
      h('button.btn.primary', { type: 'submit' }, cur ? 'Salvar' : '✈️ Montar meu plano')),
    cur ? button('Apagar a viagem', () => {
      if (!confirm('Apagar a data e a lista de preparativos? As lições feitas continuam salvas.')) return;
      Trip.clear();
      App.go('trip', true);
    }, 'btn wide') : null);
}

function planPage() {
  const p = Trip.plan();
  const now = today();
  const week = p.items.filter((it) => (it.due - now) / 86400000 < 6.5);
  const before = CHECKLIST.filter((c) => c.before > 0);
  const after = CHECKLIST.filter((c) => c.before <= 0);
  const abroad = p.days <= 0;
  return page(head(),
    h('div.card.trip-count',
      h('div.trip-days', abroad ? '🗾' : String(p.days)),
      h('div.trip-text',
        h('strong', jpSpan(countdown(p.days))),
        h('small.muted', `Embarque em ${p.date.toLocaleDateString('pt-BR')} · lições: ${paceText(p.pace)}`)),
      button('Mudar', () => App.go('trip/edit'), 'btn small')),
    warning(p),
    abroad ? checks(after, 'Chegada ao Japão') : null,
    section(abroad ? 'Estude agora' : 'Nesta semana'),
    week.length
      ? h('div.cards', week.slice(0, 7).map((it) => lessonCard(it.lesson, { wide: true, onclick: () => App.go('lesson/' + it.lesson.id) })))
      : infoBox(p.items.length ? 'Nada para esta semana.' : 'Você já fez todas as lições do plano. 🎌 Continue com as revisões, as conversas e as fichas.', 'success'),
    week.length > 7 ? h('p.muted.small', `E mais ${week.length - 7} nesta semana.`) : null,
    abroad ? null : [section('O caminho até lá'), timeline(p)],
    section('Treine as situações'),
    h('div.btn-row',
      button('💬 Conversas', () => App.go('talk'), 'btn small'),
      button('📝 Formulários', () => App.go('forms'), 'btn small'),
      button('🗣 Frases úteis', () => App.go('phrases'), 'btn small'),
      button('🔁 Revisar', () => App.go('review'), 'btn small')),
    checks(before, 'Antes de embarcar'),
    abroad ? null : checks(after, 'Depois de chegar'),
    h('p.muted.small', 'As regras podem mudar: confirme documentos e prazos com a sua escola e com o consulado.'));
}

function warning(p) {
  if (p.days <= 0 || !p.lifeCut) return null;
  const faster = PACES.find((x) => x >= p.neededPace);
  const n = p.lifeCut === 1 ? '1 lição de Vida no Japão ficou' : `${p.lifeCut} lições de Vida no Japão ficaram`;
  return infoBox(`⏳ Neste ritmo, ${n} de fora. ${faster
    ? `Com ${paceText(faster)}, cabem todas.`
    : 'O plano ficou só com o essencial para a chegada; o resto dá para fazer já no Japão.'}`, 'warn');
}

function timeline(p) {
  const range = (a, b) => (br(a) === br(b) ? br(a) : `${br(a)} a ${br(b)}`);
  return h('div.card.trip-line',
    p.phases.map((f) => h('div.trip-phase', { style: { '--mc': f.module.color } },
      h('span.trip-dot'),
      h('div', h('strong', f.module.title), h('small.muted', `${f.lessons.length} ${f.lessons.length === 1 ? 'lição' : 'lições'} · ${range(f.from, f.to)}`)))),
    p.review ? h('div.trip-phase', { style: { '--mc': COLORS.warning } }, h('span.trip-dot'),
      h('div', h('strong', 'Reta final: só revisão'), h('small.muted', `a partir de ${br(p.review.from)} · revisões, conversas e fichas`))) : null,
    h('div.trip-phase', { style: { '--mc': COLORS.accent } }, h('span.trip-dot'),
      h('div', h('strong', '✈️ Embarque'), h('small.muted', br(p.date)))),
    p.cut > 0 ? h('p.muted.small', `${p.cut} ${p.cut === 1 ? 'lição menos urgente fica' : 'lições menos urgentes ficam'} para depois. O plano se ajusta sozinho conforme você estuda.`) : null);
}

function checks(items, name) {
  const done = () => items.filter((c) => Trip.data.Checks[c.id]).length;
  const count = h('span.muted.small');
  const bar = h('div');
  const refresh = () => {
    count.textContent = `${done()} de ${items.length}`;
    bar.replaceChildren(progressBar(done() / items.length, COLORS.success));
  };
  const date = parseDay(Trip.data.Date);
  const now = today();
  const list = h('div.trip-checks', items.map((c) => {
    const due = checkDue(c, date);
    const when = h('small.trip-when');
    const row = h('div.trip-check');
    const paint = () => {
      const ok = !!Trip.data.Checks[c.id];
      const late = !ok && due < now;
      row.classList.toggle('done', ok);
      when.classList.toggle('late', late);
      when.textContent = ok ? 'feito' : c.before === 0 ? 'no aeroporto' : late ? 'o quanto antes' : `até ${br(due)}`;
    };
    const box = h('input', { type: 'checkbox', checked: !!Trip.data.Checks[c.id], onchange: () => { Trip.toggle(c.id); paint(); refresh(); } });
    row.append(h('label', box, h('span', h('span.trip-item', jpSpan(c.text)), when)),
      ...(c.note ? [h('p.muted.small', jpSpan(c.note))] : []),
      ...(c.link ? [button(c.link[0] + ' ›', () => App.go(c.link[1]), 'btn small soft')] : []));
    paint();
    return row;
  }));
  refresh();
  return [h('div.trip-checks-head', section(name), count), bar, list];
}

/** Cartão da tela inicial (só com viagem marcada). */
export function tripCard() {
  if (!Trip.active) return null;
  const p = Trip.plan();
  if (p.days < -60) return null; // já está instalado no Japão
  const todo = Trip.nextCheck();
  return h('button.menu-item.trip-home', { type: 'button', onclick: () => App.go('trip') },
    h('span.menu-icon', '✈️'),
    h('span.menu-text', h('strong', jpSpan(countdown(p.days))), h('small', todo ? jpSpan('A resolver: ' + todo.text) : 'Preparativos em dia')),
    h('span.chev', '›'));
}
