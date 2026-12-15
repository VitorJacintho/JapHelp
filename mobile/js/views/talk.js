// Conversas: lista de situações e a tela de chat do simulador (lógica em ../talk.js).
import * as Kana from '../kana.js';
import { Content, VocabItem } from '../content.js';
import { Store } from '../store.js';
import { Speech, Practice } from '../speech.js';
import { createTalk, isNatural } from '../talk.js';
import { shuffle, distinctBy } from '../exercises.js';
import { h, icons, button, infoBox, jpSpan, jpText, tappableJp, section, sentenceCard } from '../ui.js';
import { page } from './common.js';
import { App } from '../app.js';

const back = (route) => h('button.icon-btn.ghost', { type: 'button', 'aria-label': 'Voltar', onclick: () => App.go(route) }, icons.back);

export function TalkView(id) {
  const conv = Content.talks.conversations.find((c) => c.id === id);
  return conv ? chat(conv) : list();
}

function list() {
  const best = Store.data.Talks;
  return page(
    h('div.sub-head', back('practice'), h('h1.page-title', 'Conversas')),
    h('p.page-sub', 'A outra pessoa fala, você responde do seu jeito — falando, digitando ou escolhendo. A conversa muda conforme a sua resposta, e cada vez vem uma missão diferente.'),
    h('div.menu', Content.talks.conversations.map((c) => h('button.menu-item' + (best[c.id]?.Best >= 70 ? '.done' : ''), { type: 'button', onclick: () => App.go('talk/' + c.id) },
      h('span.menu-icon', { lang: 'ja' }, c.icon),
      h('span.menu-text', h('strong', c.title), h('small', best[c.id] ? `${c.level} · melhor nota: ${best[c.id].Best}% (${best[c.id].Count}×)` : c.level)),
      h('span.chev', '›')))),
    !Practice.canRecognize ? infoBox('Este navegador não reconhece fala: responda digitando ou escolhendo. Para falar, use o Chrome no Android ou o Safari no iPhone.', 'warn') : null,
  );
}

const lastMission = {}; // não repete a mesma missão duas vezes seguidas

function pickMission(conv) {
  const options = conv.missions.map((_, i) => i).filter((i) => i !== lastMission[conv.id]);
  const i = options[Math.floor(Math.random() * options.length)] ?? 0;
  lastMission[conv.id] = i;
  return conv.missions[i];
}

function chat(conv, mission = pickMission(conv)) {
  const talk = createTalk(conv, mission, Content.talks);
  const s = Store.settings;
  let helped = false; // viu as opções nesta etapa
  let listening = false;
  let lastNpc = talk.opening;

  const goals = h('ul.talk-goals');
  const log = h('div.talk-log', { role: 'log', 'aria-live': 'polite' });
  const composer = h('div.talk-composer');
  const root = h('div.page.talk',
    h('div.sub-head', back('talk'), h('h1.page-title', conv.title)),
    h('p.muted.small', jpSpan(conv.scene)),
    h('div.card.talk-mission', h('strong', '🎯 Missão'), h('p', jpSpan(mission.text)), goals),
    log, composer);

  // ---------- balões ----------
  const showGoals = () => goals.replaceChildren(...talk.goals().map((g) => h('li' + (g.done ? '.done' : ''), g.done ? '✓ ' : '○ ', jpSpan(g.text))));
  const scrollDown = () => requestAnimationFrame(() => { if (root.isConnected) window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); });
  const line = ([jp, reading]) => (s.TapToDefine ? tappableJp : jpText)('div.talk-jp', jp, s.ShowReading ? reading : null);
  const romaji = ([, reading]) => (s.ShowRomaji ? h('div.sc-romaji', Kana.toRomaji(reading)) : null);

  function npcSays(lines, { slow = false, scroll = true } = {}) {
    lastNpc = lines;
    for (const l of lines) {
      const tr = h('button.talk-translate', { type: 'button', onclick: () => { tr.replaceWith(h('div.sc-meaning', l[2])); } }, 'Traduzir');
      log.append(h('div.talk-row',
        h('div.avatar', { lang: 'ja', style: { background: 'var(--talk-npc)' } }, conv.role),
        h('div.bubble', line(l), romaji(l), tr),
        Speech.available ? h('button.icon-btn.soft.small', { type: 'button', 'aria-label': 'Ouvir devagar', onclick: () => Speech.speak(l[0], true) }, icons.slow) : null));
    }
    if (slow) Speech.speak(lines.map((l) => l[0]).join(' '), true);
    else if (s.AutoPlayAudio) Speech.speakQueue(lines.map((l) => l[0]));
    if (scroll) scrollDown();
  }

  function youSay(text, reply, kind) {
    const bubble = h('div.bubble.me', h('div.talk-jp', { lang: 'ja' }, text));
    if (reply?.odd) bubble.classList.add('odd');
    log.append(h('div.talk-row.me', bubble));
    if (reply?.note) log.append(infoBox((reply.odd ? '🤔 ' : '💡 ') + reply.note, reply.odd ? 'warn' : 'indigo'));
    else if (reply && kind !== 'repair' && !isNatural(reply, text)) log.append(h('div.talk-natural', 'Entendi! Um jeito natural: ', jpSpan(reply.say[0][0])));
  }

  // ---------- responder ----------
  function submit(text, { picked = null, typed = false } = {}) {
    text = text.trim();
    if (!text || talk.finished || !root.isConnected) return;
    Speech.stop();
    const r = talk.answer(text, { picked, helped });
    youSay(text, r.reply, r.kind);
    showGoals();
    if (r.kind === 'next') helped = false;
    npcSays(r.npc, { slow: r.kind === 'repair' });
    if (talk.finished) finish();
    else showComposer(r.kind === 'miss' && talk.misses >= 2, typed);
  }

  function showComposer(withOptions = false, focus = false) {
    const left = talk.goals().filter((g) => !g.done);
    const node = talk.node;
    const status = h('div.speak-status', { role: 'status' });
    const preview = h('div.typing-preview', { lang: 'ja' });
    const toKana = (v, final) => (/[a-zA-Z]/.test(v) ? Kana.romajiToHiragana(v, final) : v);
    const input = h('input.search', {
      type: 'text', lang: 'ja', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
      enterkeyhint: 'send', placeholder: 'Digite em romaji ou かな…', 'aria-label': 'Sua resposta',
    });
    const send = h('button.icon-btn', { type: 'submit', 'aria-label': 'Enviar', disabled: true }, '➤');
    input.addEventListener('input', () => {
      preview.textContent = /[a-zA-Z]/.test(input.value) ? '→ ' + toKana(input.value, false) : '';
      send.disabled = !input.value.trim();
    });
    const form = h('form.talk-form', { onsubmit: (e) => { e.preventDefault(); submit(toKana(input.value, true), { typed: true }); } }, input, send);

    const mic = Practice.canRecognize ? h('button.mic-btn.talk-mic', { type: 'button', 'aria-label': 'Responder falando' }, icons.mic) : null;
    if (mic) mic.onclick = async () => {
      if (listening) return;
      listening = true;
      Speech.stop();
      mic.classList.add('listening');
      status.className = 'speak-status';
      status.textContent = 'Ouvindo… fale agora.';
      const o = await Practice.listen();
      listening = false;
      mic.classList.remove('listening');
      if (!mic.isConnected) return; // saiu da tela ou respondeu de outro jeito
      if (!o.ok) { status.classList.add('bad'); status.textContent = o.message; return; }
      status.textContent = '';
      // fica com a primeira alternativa que faz sentido nesta etapa
      submit(o.alternatives.find((a) => talk.understands(a)) || o.alternatives[0]);
    };

    const options = h('div.talk-options');
    const openOptions = () => {
      helped = true;
      optBtn.disabled = true;
      options.replaceChildren(...shuffle(node.replies).map((r) => h('button.option.jp-opt', { type: 'button', onclick: () => submit(r.say[0][0], { picked: r }) },
        h('span.opt-text', jpText('div', r.say[0][0], s.ShowReading ? r.say[0][1] : null), romaji(r.say[0]), h('small.muted', r.say[0][2])))));
      scrollDown();
    };
    const optBtn = button('💡 Ver opções', openOptions, 'btn small soft');
    composer.replaceChildren(
      h('div.talk-task', jpSpan(node.task)),
      h('div.small.muted', left.length ? jpSpan('🎯 Falta: ' + left.map((g) => g.text).join(' · ')) : '🎯 Missão cumprida!'),
      h('div.talk-inputs', mic, form),
      preview, status,
      h('div.btn-row',
        optBtn,
        Speech.available ? button('🔊 Ouvir de novo', () => Speech.speakQueue(lastNpc.map((l) => l[0])), 'btn small') : null,
        button('🙏 Pedir para repetir', () => submit(Content.talks.repair.say[0][0], { picked: Content.talks.repair }), 'btn small')),
      options);
    if (withOptions) openOptions();
    if (focus) input.focus({ preventScroll: true }); // quem está digitando continua com o teclado aberto
  }

  // ---------- fim ----------
  function finish() {
    const r = talk.result();
    const prev = Store.data.Talks[conv.id];
    Store.data.Talks[conv.id] = { Best: Math.max(prev?.Best || 0, r.percent), Count: (prev?.Count || 0) + 1 };
    Store.addXp(r.xp);
    Store.save();

    const phrases = distinctBy(talk.turns.filter((t) => !t.reply.odd).map((t) => new VocabItem(...t.reply.say[0], 'conversa:' + conv.id)), (v) => v.key);
    const odd = talk.turns.filter((t) => t.reply.odd);
    const add = button('＋ Pôr as frases na revisão', () => {
      phrases.forEach((v) => Store.addToSrs(v, 'frase'));
      Store.save();
      add.textContent = '✓ Frases na revisão';
      add.disabled = true;
    });
    composer.classList.add('done');
    composer.replaceChildren(
      h('div.finish',
        h('div.finish-face' + (r.percent >= 70 ? '.ok' : ''), { lang: 'ja' }, r.percent >= 90 ? '素晴らしい！' : r.percent >= 70 ? 'よくできました！' : 'もう少し！'),
        h('div.finish-score', `${r.percent}%`),
        h('div.muted', `Missão: ${r.goals} de ${r.totalGoals} · ${r.own} de ${r.total} respostas sem ajuda e naturais`),
        h('div.finish-extra', `+${r.xp} XP`)),
      infoBox('💡 ' + talk.node.end, 'tip'),
      h('div.stack',
        button('🎯 Outra missão', () => { Speech.stop(); restart(); }, 'btn primary wide'),
        button('🔁 Repetir esta missão', () => { Speech.stop(); restart(mission); }, 'btn wide'),
        phrases.length ? add : null),
      ...(odd.length ? [section('Para soar mais natural')] : []),
      ...odd.map((t) => infoBox(`${t.reply.say[0][0]}\n${t.reply.note}`, 'warn')),
      section('Frases desta conversa'),
      h('div.cards', phrases.map((v) => sentenceCard(v.jp, v.reading, v.meaning, { show: true }))));
  }

  function restart(m) {
    root.replaceWith(chat(conv, m));
    window.scrollTo(0, 0);
  }

  showGoals();
  showComposer();
  // espera a tela entrar na página; não rola, para a missão aparecer primeiro
  setTimeout(() => { if (root.isConnected) npcSays(talk.opening, { scroll: false }); }, 0);
  return root;
}
