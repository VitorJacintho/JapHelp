// Simulador de conversa: entende a resposta do aluno e decide o que a outra pessoa diz em seguida.
// Só a lógica; a tela fica em views/talk.js e os roteiros em Content/conversas.json (formato explicado lá).
import * as Kana from './kana.js';
import { heardReadings, similarity } from './speechmatch.js';

const norm = (s) => Kana.normalizeAnswer(s).replace(/\p{P}/gu, '');
const FUZZY = 0.75; // semelhança mínima quando nenhum trecho conhecido aparece (erro de digitação, fala cortada)

/** Tamanho do maior trecho de `keys` que aparece em alguma das formas do texto (0 = nenhum). */
function longestKey(forms, keys) {
  let best = 0;
  for (const k of keys || []) {
    const n = norm(k);
    if (n.length > best && forms.some((f) => f.includes(n))) best = n.length;
  }
  return best;
}

function bestBy(list, score) {
  let best = null;
  let top = 0;
  for (const x of list) {
    const s = score(x);
    if (s > top) { top = s; best = x; }
  }
  return best;
}

/**
 * Qual das respostas da etapa a pessoa deu? Devolve a resposta, `repair` (pediu para repetir) ou null.
 * Ordem: frase igual → pedido de repetição e erros típicos → trecho mais longo → trecho genérico (はい…) → parecida.
 */
export function matchReply(node, text, repair) {
  const raw = norm(text);
  if (!raw) return null;
  // o texto como veio (com kanji) e as leituras possíveis em kana
  const forms = [...new Set([raw, ...heardReadings(text.normalize('NFKC')).map(norm)])];
  const all = repair ? [...node.replies, repair] : node.replies;
  const same = (r) => r.say.some((s) => forms.includes(norm(s[0])) || forms.includes(norm(s[1])));

  return all.find((r) => !r.odd && same(r)) || all.find(same)
    || bestBy(all.filter((r) => r.odd || r === repair), (r) => longestKey(forms, r.keys))
    || bestBy(node.replies.filter((r) => !r.odd), (r) => longestKey(forms, r.keys))
    || bestBy(all, (r) => longestKey(forms, r.weak))
    || bestBy(all, (r) => {
      const s = Math.max(...r.say.flatMap((v) => forms.flatMap((f) => [similarity(f, v[0]), similarity(f, v[1])])));
      return s >= FUZZY ? s : 0;
    });
}

/** Já é uma das formas naturais da resposta? (senão a tela mostra "Forma natural: …") */
export function isNatural(reply, text) {
  return reply.say.some((s) => Kana.compare(text, s[1]) !== 'wrong' || norm(text) === norm(s[0]));
}

/**
 * Uma conversa em andamento.
 * answer() devolve { kind: 'miss' | 'repair' | 'stay' | 'next', reply, npc: falas, finished }.
 */
export function createTalk(conv, mission, { repair, miss }) {
  const done = new Set();
  const turns = []; // uma por etapa vencida: { node, reply, text, helped }
  let nodeId = null;
  let misses = 0;
  let finished = false;

  /** Entra na etapa, pulando as que não fazem sentido (ex.: "tudo junto?" para quem está sozinho). */
  function enter(id) {
    let node = conv.nodes[id];
    while (node.skip && (node.skip.if ? done.has(node.skip.if) : !done.has(node.skip.unless))) {
      id = node.skip.to;
      node = conv.nodes[id];
    }
    nodeId = id;
    misses = 0;
    finished = !node.replies;
    return node.npc;
  }
  const opening = enter(conv.start);

  return {
    conv,
    mission,
    opening,
    done,
    turns,
    get node() { return conv.nodes[nodeId]; },
    get nodeId() { return nodeId; },
    get misses() { return misses; },
    get finished() { return finished; },
    /** O texto faz sentido nesta etapa? (para escolher entre as alternativas do reconhecimento de fala) */
    understands(text) { return !finished && !!matchReply(conv.nodes[nodeId], text, repair); },
    goals() { return mission.goals.map(([id, text]) => ({ id, text, done: done.has(id) })); },

    /** text = o que foi dito/digitado; picked = resposta escolhida na lista; helped = viu as opções nesta etapa. */
    answer(text, { picked = null, helped = false } = {}) {
      if (finished) return null;
      const node = conv.nodes[nodeId];
      const reply = picked || matchReply(node, text, repair);
      if (!reply) {
        misses++;
        return { kind: 'miss', reply: null, npc: [miss], finished };
      }
      if (reply === repair) return { kind: 'repair', reply, npc: [...repair.npc, ...node.npc], finished };
      if (reply.does) done.add(reply.does);
      if (!reply.next) {
        // pergunta ou erro que não avança: a etapa continua
        if (reply.odd) turns.push({ node: nodeId, reply, text, helped });
        return { kind: 'stay', reply, npc: reply.npc || [], finished };
      }
      turns.push({ node: nodeId, reply, text, helped });
      return { kind: 'next', reply, npc: [...(reply.npc || []), ...enter(reply.next)], finished };
    },

    /** Nota: 60% pelas respostas (sozinho e natural = 1; com opções ou estranha = metade) e 40% pela missão. */
    result() {
      const value = (t) => (t.helped ? 0.5 : 1) * (t.reply.odd ? 0.5 : 1);
      const answers = turns.reduce((s, t) => s + value(t), 0) / Math.max(1, turns.length);
      const goals = mission.goals.filter(([id]) => done.has(id)).length;
      const own = turns.filter((t) => !t.helped && !t.reply.odd).length;
      return {
        percent: Math.round(100 * (0.6 * answers + 0.4 * (goals / mission.goals.length))),
        goals,
        totalGoals: mission.goals.length,
        own,
        total: turns.length,
        xp: own * 4 + (turns.length - own) * 2 + goals * 3,
      };
    },
  };
}
