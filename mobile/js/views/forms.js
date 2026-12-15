// Formulários: lista de fichas, nome em katakana e a ficha para preencher (dados e correção em ../forms.js).
import * as Kana from '../kana.js';
import { Store } from '../store.js';
import { ERA_NAMES, FORMS, answerText, formsDrill, gradeField, makePerson } from '../forms.js';
import { nameToKatakana } from '../katakana-name.js';
import { shuffle } from '../exercises.js';
import { h, icons, button, jpSpan, jpText, section, speakButtons } from '../ui.js';
import { page } from './common.js';
import { App } from '../app.js';

const back = (route) => h('button.icon-btn.ghost', { type: 'button', 'aria-label': 'Voltar', onclick: () => App.go(route) }, icons.back);

export function FormsView(id) {
  const form = FORMS.find((f) => f.id === id);
  return form ? fill(form) : list();
}

function list() {
  const best = Store.data.Forms;
  return page(
    h('div.sub-head', back('practice'), h('h1.page-title', 'Formulários')),
    h('p.page-sub', 'Preencha fichas como as do Japão com os dados de uma pessoa inventada. O app confere campo por campo.'),
    h('div.menu', FORMS.map((f) => h('button.menu-item' + (best[f.id]?.Best >= 80 ? '.done' : ''), { type: 'button', onclick: () => App.go('forms/' + f.id) },
      h('span.menu-icon', { lang: 'ja' }, f.icon),
      h('span.menu-text', h('strong', f.title, ' ', h('span.jp', { lang: 'ja' }, f.jp[0])), h('small', best[f.id] ? `Melhor nota: ${best[f.id].Best}% (${best[f.id].Count}×)` : jpSpan(f.where))),
      h('span.chev', '›')))),
    button('⚡ Treino rápido: palavras de ficha', () => App.runExercises({
      title: 'Palavras de ficha',
      generator: () => formsDrill(12),
      onComplete: (r) => { Store.addXp(r.correct * 2); return `+${r.correct * 2} XP`; },
    }), 'btn wide'),
    section('Meu nome em katakana'),
    nameTool());
}

function nameTool() {
  const input = h('input.search', { type: 'text', placeholder: 'Ex.: João Carvalho', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Seu nome', maxlength: '60' });
  const out = h('div.name-kana', { role: 'status' });
  input.addEventListener('input', () => {
    const words = nameToKatakana(input.value).split(' ').filter(Boolean);
    if (!words.length) { out.replaceChildren(); return; }
    const normal = words.join('・');
    const speak = speakButtons(normal);
    out.replaceChildren(
      h('div.name-big', { lang: 'ja' }, normal),
      ...(words.length > 1 ? [h('p.small', 'Na ficha, o sobrenome vem primeiro: ', h('span.jp', { lang: 'ja' }, [words.at(-1), ...words.slice(0, -1)].join(' ')))] : []),
      ...(speak ? [speak] : []));
  });
  return h('div.card.stack', input, out,
    h('p.muted.small', 'É uma sugestão pelo som. Mais de uma escrita pode estar certa (', h('span.jp', { lang: 'ja' }, 'ルカス'), ' ou ', h('span.jp', { lang: 'ja' }, 'ルーカス'),
      '): escolha uma e use sempre a mesma. O nome não fica salvo nem sai do aparelho.'));
}

// ---------------- a ficha ----------------
function fill(form, person = makePerson()) {
  const fields = form.fields(person).map(control);
  const result = h('div');
  const foot = h('div.stack', button('Conferir a ficha', check, 'btn primary big wide'));
  const root = h('div.page.form-page',
    h('div.sub-head', back('forms'), h('h1.page-title', form.title)),
    h('p.page-sub', form.scene(person)),
    h('details.card.form-facts', { open: true }, h('summary', '📋 Dados para preencher'),
      h('dl', form.facts(person).map(([k, v]) => [h('dt', k), h('dd', v)]))),
    h('p.muted.small', 'Não entendeu um campo? Toque no nome dele.'),
    h('div.form-paper', jpText('div.form-title', form.jp[0], Store.settings.ShowReading ? form.jp[1] : null), fields.map((f) => f.el)),
    foot, result);

  function check() {
    const empty = fields.filter((f) => f.empty()).length;
    if (empty && !confirm(`${empty === 1 ? 'Falta 1 campo' : `Faltam ${empty} campos`}. Conferir mesmo assim?`)) return;
    const ok = fields.filter((f) => f.grade()).length;
    const percent = Math.round((100 * ok) / fields.length);
    const prev = Store.data.Forms[form.id];
    Store.data.Forms[form.id] = { Best: Math.max(prev?.Best || 0, percent), Count: (prev?.Count || 0) + 1 };
    Store.addXp(ok * 2);
    Store.save();
    foot.hidden = true;
    result.replaceChildren(
      h('div.finish',
        h('div.finish-face' + (percent >= 70 ? '.ok' : ''), { lang: 'ja' }, percent >= 90 ? '素晴らしい！' : percent >= 70 ? 'よくできました！' : 'もう少し！'),
        h('div.finish-score', `${percent}%`),
        h('div.muted', `${ok} de ${fields.length} campos certos`),
        h('div.finish-extra', `+${ok * 2} XP`)),
      h('div.stack',
        button('📝 Outra pessoa, mesma ficha', () => restart(), 'btn primary wide'),
        button('🔁 Refazer com os mesmos dados', () => restart(person), 'btn wide'),
        button('Ver todas as fichas', () => App.go('forms'), 'btn wide')));
    // vai para o primeiro erro; sem erros, para a nota
    const wrong = fields.find((f) => f.el.classList.contains('bad'));
    (wrong?.el || result).scrollIntoView({ behavior: 'smooth', block: wrong ? 'center' : 'start' });
  }

  function restart(p) {
    root.replaceWith(fill(form, p));
    window.scrollTo(0, 0);
  }
  return root;
}

let nextId = 0;

/** Um campo da ficha: { el, empty(), grade() }. */
function control(f) {
  const showReading = Store.settings.ShowReading;
  const name = { 'aria-labelledby': 'ficha-' + (++nextId) };
  // números ficam sem furigana: 天神2-10-7, 101号室
  const ruby = ([jp, rd]) => {
    if (!showReading || !rd) return jpText('span', jp, null);
    const [a, b] = [jp, rd].map((s) => s.split(/([\d-]+)/).filter(Boolean));
    return a.length === b.length ? h('span', a.map((x, i) => jpText('span', x, b[i] === x ? null : b[i]))) : jpText('span', jp, rd);
  };
  const [jp, reading, pt] = f.label;
  const meaning = h('div.form-meaning', { hidden: true }, reading !== jp ? [jpSpan(reading), ' · '] : null, pt);
  const label = h('button.form-label', { type: 'button', id: name['aria-labelledby'], lang: 'ja', 'aria-expanded': 'false', onclick: () => explain(meaning.hidden) }, jp);
  const explain = (on) => { meaning.hidden = !on; label.setAttribute('aria-expanded', String(on)); };
  const feedback = h('div.form-feedback', { role: 'status' });

  const kinds = { latin, kana, digits, date, order, choice: () => pickers(false), multi: () => pickers(true) };
  const c = kinds[f.kind]();
  const el = h('div.form-field', h('div.form-head', label, c.extra), meaning, h('div.form-input', { role: 'group', ...name }, c.el), feedback);

  return {
    el,
    empty: c.empty,
    grade() {
      const r = gradeField(f, c.value());
      el.classList.add(r.ok ? 'good' : 'bad');
      el.querySelectorAll('input, select, .form-input button, .form-head .chip').forEach((x) => { x.disabled = true; });
      explain(true);
      c.reveal?.();
      feedback.replaceChildren(
        h('strong', r.ok ? '✓ Certo' : ['✗ O certo: ', jpSpan(answerText(f))]),
        ...(r.note ? [h('div', jpSpan(r.note))] : []),
        h('div.muted', jpSpan(f.tip)));
      return r.ok;
    },
  };

  function textInput(attrs) {
    return h('input.search', { type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', ...name, ...attrs });
  }
  function latin() {
    const i = textInput({ autocapitalize: 'characters', placeholder: 'ABC' });
    return { el: i, value: () => i.value, empty: () => !i.value.trim() };
  }
  function digits() {
    const i = textInput({ inputmode: 'tel', placeholder: '0–9' });
    return { el: i, value: () => i.value, empty: () => !i.value.trim() };
  }

  // a pessoa escolhe entre hiragana e katakana: reparar no nome do campo faz parte do treino
  function kana() {
    let script = 'hiragana';
    const isRomaji = () => /[a-zA-Z]/.test(i.value);
    const i = textInput({ lang: 'ja', placeholder: 'romaji ou かな' });
    const preview = h('div.typing-preview', { lang: 'ja' });
    const value = (final = true) => {
      if (!isRomaji()) return i.value;
      const k = Kana.romajiToHiragana(i.value, final);
      return script === 'katakana' ? Kana.toKatakana(k) : k;
    };
    const draw = () => { preview.textContent = isRomaji() ? '→ ' + value(false) : ''; };
    i.addEventListener('input', draw);
    const chips = [['hiragana', 'あ'], ['katakana', 'ア']].map(([id, ch]) => h('button.chip' + (id === script ? '.on' : ''), {
      type: 'button', lang: 'ja', 'aria-label': `Escrever em ${id}`, 'aria-pressed': String(id === script),
      onclick: (e) => {
        script = id;
        chips.forEach((x) => { const on = x === e.currentTarget; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
        draw();
      },
    }, ch));
    return { el: h('div', i, preview), extra: h('div.chips', chips), value, empty: () => !i.value.trim() };
  }

  function date() {
    const era = h('select.select', { 'aria-label': 'Calendário', lang: 'ja' }, ERA_NAMES.map((e) => h('option', { value: e }, e)));
    const num = (aria, max) => h('input.num', { type: 'text', inputmode: 'numeric', maxlength: String(max), 'aria-label': aria, autocomplete: 'off' });
    const parts = [num('Ano', 4), num('Mês', 2), num('Dia', 2)];
    const read = () => parts.map((x) => x.value.normalize('NFKC').trim());
    return {
      el: h('div.form-date', era, parts.map((x, i) => [x, h('span.jp', { lang: 'ja' }, '年月日'[i])])),
      value: () => { const [y, m, d] = read(); return { era: era.value, y, m, d }; },
      empty: () => read().some((x) => !x),
    };
  }

  function order() {
    let chosen = [];
    const tiles = shuffle(f.tiles);
    const line = h('div.form-line', { 'aria-live': 'polite' });
    const bank = h('div.chips');
    const tile = (t, next) => h('button.chip.form-tile', { type: 'button', onclick: () => { chosen = next; draw(); } }, ruby(t));
    const draw = () => {
      line.replaceChildren(...(chosen.length
        ? chosen.map((t) => tile(t, chosen.filter((x) => x !== t)))
        : [h('span.muted.small', 'Toque nas partes, na ordem japonesa.')]));
      bank.replaceChildren(...tiles.filter((t) => !chosen.includes(t)).map((t) => tile(t, [...chosen, t])));
    };
    draw();
    return { el: h('div.stack', line, bank), value: () => chosen.map((t) => t[0]), empty: () => chosen.length < tiles.length };
  }

  function pickers(many) {
    let on = [];
    const options = many || f.options.length <= 2 ? f.options : shuffle(f.options);
    const paint = () => chips.forEach((x, i) => {
      const yes = on.includes(options[i][0]);
      x.classList.toggle('on', yes);
      x.setAttribute('aria-pressed', String(yes));
    });
    const chips = options.map((o) => h('button.chip.form-option', {
      type: 'button', 'aria-pressed': 'false',
      onclick: () => { on = !many ? [o[0]] : on.includes(o[0]) ? on.filter((x) => x !== o[0]) : [...on, o[0]]; paint(); },
    }, ruby(o), h('small.form-opt-pt', { hidden: true }, o[2])));
    return {
      el: h('div.chips', chips),
      value: () => (many ? on : on[0]),
      empty: () => on.length === 0,
      reveal: () => chips.forEach((x, i) => { x.lastChild.hidden = !options[i][2]; }),
    };
  }
}
