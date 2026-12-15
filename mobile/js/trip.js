// Minha viagem: plano de estudo até o embarque, com prioridade para as lições de "Vida no Japão", e lista de preparativos.
import { Content } from './content.js';
import { Store, toIso, today } from './store.js';

const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');
/** "2027-03-28" → data local (new Date("2027-03-28") seria em UTC e cairia no dia anterior no Brasil). */
export function parseDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
export const dayString = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysBetween = (a, b) => Math.round((a - b) / DAY); // arredonda: horário de verão
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const PACES = [3, 5, 7, 14]; // lições por semana

// ---------- ordem das lições ----------
// Vida no Japão na ordem em que a pessoa vai precisar: do aeroporto aos amigos
const LIFE = ['n6-01', 'n6-02', 'n6-03', 'n6-04', 'n6-05', 'n6-08', 'n6-06', 'n6-09', 'n6-10', 'n6-07', 'n6-11', 'n6-12'];
// o mínimo para quem embarca logo
const SURVIVAL = ['n0-01', 'n1-01', 'n6-01', 'n6-03', 'n6-02', 'n6-04', 'n6-05', 'n6-10'];
const MODULES = ['n0', 'n1', 'n2', 'n3', 'n7', 'n4', 'n5']; // resto do curso, por utilidade

const ofModule = (lessons, id) => lessons.filter((l) => l.module.id === id);
const byIds = (lessons, ids) => ids.map((id) => lessons.find((l) => l.id === id)).filter(Boolean);
const unique = (list) => [...new Set(list)];

/** O que entra primeiro quando falta tempo. */
export function priorityOrder(lessons) {
  return unique([...byIds(lessons, SURVIVAL), ...ofModule(lessons, 'n0'), ...ofModule(lessons, 'n1'), ...byIds(lessons, LIFE),
    ...ofModule(lessons, 'n6'), ...MODULES.flatMap((m) => ofModule(lessons, m)), ...lessons]);
}
/** A ordem de estudar o que coube: a base primeiro e Vida no Japão por último, para chegar fresca no embarque. */
function studyOrder(lessons) {
  const life = unique([...byIds(lessons, LIFE), ...ofModule(lessons, 'n6')]);
  const rest = unique([...MODULES.flatMap((m) => ofModule(lessons, m)), ...lessons]).filter((l) => !life.includes(l));
  return [...rest, ...life];
}

/**
 * Plano calculado a partir de hoje: se a pessoa atrasa, as lições menos urgentes saem sozinhas.
 * { days, studyDays, items: [{ lesson, due }], phases, review, lifeLeft, lifeCut, neededPace, cut }
 */
export function buildPlan(trip, { lessons = Content.allLessons, isDone = (id) => Store.isCompleted(id), now = today() } = {}) {
  const date = parseDay(trip?.Date);
  if (!date) return null;
  const pace = PACES.includes(trip.Pace) ? trip.Pace : 5;
  const days = daysBetween(date, now);
  const left = priorityOrder(lessons).filter((l) => !isDone(l.id));
  const life = left.filter((l) => l.module.id === 'n6');

  if (days <= 0) { // já embarcou: Vida no Japão primeiro
    const order = [...byIds(left, LIFE), ...studyOrder(left)];
    const items = unique(order).map((lesson, i) => ({ lesson, due: addDays(now, Math.floor((i * 7) / pace)) }));
    return { days, pace, date, studyDays: 0, items, phases: [], review: null, lifeLeft: life.length, lifeCut: 0, neededPace: 0, cut: 0 };
  }
  const reserve = days >= 21 ? 7 : Math.floor(days / 4); // reta final só de revisão
  const studyDays = days - reserve;
  const capacity = Math.max(1, Math.floor((studyDays * pace) / 7));
  const chosen = new Set(left.slice(0, capacity));
  const items = studyOrder(lessons).filter((l) => chosen.has(l))
    .map((lesson, i) => ({ lesson, due: addDays(now, Math.min(studyDays - 1, Math.floor((i * 7) / pace))) }));
  const phases = [];
  for (const it of items) {
    const last = phases[phases.length - 1];
    if (last && last.module === it.lesson.module) { last.lessons.push(it.lesson); last.to = it.due; }
    else phases.push({ module: it.lesson.module, lessons: [it.lesson], from: it.due, to: it.due });
  }
  // quantas lições até caber toda a Vida no Japão
  const upToLife = left.reduce((n, l, i) => (l.module.id === 'n6' ? i + 1 : n), 0);
  return {
    days, pace, date, studyDays, items, phases,
    review: reserve > 0 ? { from: addDays(now, studyDays), days: reserve } : null,
    lifeLeft: life.length,
    lifeCut: life.filter((l) => !chosen.has(l)).length,
    neededPace: Math.ceil((upToLife * 7) / studyDays),
    cut: left.length - chosen.size,
  };
}

// ---------- preparativos ----------
/** before: quantos dias antes do embarque convém resolver (negativo = dias depois de chegar). link: [texto, rota]. */
export const CHECKLIST = [
  { id: 'passaporte', before: 90, text: 'Passaporte válido por toda a estadia', note: 'Confira também se o nome está igual ao da matrícula na escola.' },
  { id: 'visto', before: 60, text: 'Visto no passaporte', note: 'Para estudar mais de 90 dias, o consulado pede o Certificado de Elegibilidade (在留資格認定証明書), que a escola providencia. Leve-o também na bagagem de mão.' },
  { id: 'remedios', before: 45, text: 'Conferir se os seus remédios podem entrar', note: 'Alguns são proibidos no Japão, mesmo com receita, e quantidades grandes pedem autorização antes da viagem. Consulte o consulado.', link: ['Lição: Saúde', 'lesson/n6-09'] },
  { id: 'katakana', before: 30, text: 'Decidir como seu nome fica em katakana', note: 'Use sempre a mesma escrita na escola, no banco e na prefeitura.', link: ['Ver meu nome em katakana', 'forms'] },
  { id: 'fichas', before: 30, text: 'Treinar o preenchimento de fichas', note: 'Prefeitura, banco, clínica e currículo de arubaito.', link: ['Abrir Formulários', 'forms'] },
  { id: 'seguro', before: 30, text: 'Seguro-viagem para os primeiros dias', note: 'O seguro de saúde japonês só vale depois da inscrição na prefeitura.' },
  { id: 'iene', before: 14, text: 'Ienes em dinheiro e cartão que funcione lá fora', note: 'Lojas pequenas e clínicas às vezes só aceitam dinheiro.' },
  { id: 'internet', before: 14, text: 'Internet para a chegada (eSIM, chip ou roaming)', note: 'Para abrir o mapa e avisar a família ainda no aeroporto.' },
  { id: 'endereco', before: 14, text: 'Endereço de onde vai ficar, em japonês', note: 'Anote no papel também: a imigração e o taxista vão pedir.', link: ['Frases úteis', 'phrases'] },
  { id: 'visitjapan', before: 7, text: 'Preencher o Visit Japan Web', note: 'Imigração e alfândega pelo celular. Salve os códigos QR.', link: ['Lição: Aeroporto', 'lesson/n6-01'] },
  { id: 'copias', before: 7, text: 'Cópias dos documentos e fotos 3×4', note: 'O tamanho mais pedido no Japão é 4 cm de altura por 3 cm de largura.' },
  { id: 'backup', before: 3, text: 'Backup do JapHelp', note: 'O app funciona sem internet no avião; guarde uma cópia do progresso.', link: ['Abrir Ajustes', 'settings'] },
  { id: 'mala', before: 1, text: 'Passaporte, documentos e remédios na bagagem de mão' },

  { id: 'zairyu', before: 0, text: 'Receber o 在留カード na imigração', note: 'Nos grandes aeroportos ele sai na hora. Ande sempre com ele: é obrigatório por lei.', link: ['Lição: Aeroporto', 'lesson/n6-01'] },
  { id: 'arubaito', before: 0, text: 'Pedir a permissão de arubaito (資格外活動許可)', note: 'Com visto de estudante, dá para pedir no próprio aeroporto.', link: ['Lição: Arubaito', 'lesson/n6-11'] },
  { id: 'prefeitura', before: -14, text: 'Registrar o endereço na prefeitura (転入届)', note: 'Até 14 dias depois de entrar na moradia.', link: ['Simular a conversa', 'talk/prefeitura'] },
  { id: 'saude', before: -14, text: 'Entrar no seguro de saúde (国民健康保険)', note: 'No mesmo dia e lugar do registro de endereço.', link: ['Lição: Prefeitura', 'lesson/n6-05'] },
  { id: 'nenkin', before: -14, text: 'Previdência: pedir a isenção de estudante', note: 'Vale para quem tem 20 anos ou mais (学生納付特例). Pergunte no mesmo dia.', link: ['Lição: Prefeitura', 'lesson/n6-05'] },
  { id: 'celular', before: -21, text: 'Número de celular japonês', note: 'Banco e trabalho costumam pedir.', link: ['Lição: Banco e celular', 'lesson/n6-06'] },
  { id: 'banco', before: -30, text: 'Abrir conta no banco', note: 'Para estudantes, o ゆうちょ銀行 costuma ser o mais fácil.', link: ['Treinar a ficha', 'forms/banco'] },
];

export const checkDue = (item, date) => addDays(date, -item.before);

/** Preparativo mais urgente ainda não feito; depois do embarque, só o que se resolve na chegada. */
export function nextCheck(trip, now = today()) {
  const date = parseDay(trip.Date);
  const open = CHECKLIST.filter((c) => !trip.Checks?.[c.id]);
  return (date <= now ? open.find((c) => c.before <= 0) : open.find((c) => c.before > 0 && checkDue(c, date) <= now)) || null;
}

// ---------- estado salvo ----------
export const Trip = {
  get data() { return Store.data.Trip; },
  get active() { return !!parseDay(this.data?.Date); },
  set(date, pace) {
    Store.data.Trip = { Checks: {}, ...(this.data || {}), Date: date, Pace: pace };
    Store.save();
  },
  clear() { Store.data.Trip = null; Store.save(); },
  toggle(id) {
    const c = this.data.Checks;
    if (c[id]) delete c[id]; else c[id] = toIso(new Date()).slice(0, 10);
    Store.save();
  },
  plan() { return this.active ? buildPlan(this.data) : null; },
  /** Próxima lição: a do plano de viagem, se houver; senão a do curso. */
  nextLesson() { return this.plan()?.items[0]?.lesson ?? Content.nextRecommended(); },
  nextCheck() { return this.active ? nextCheck(this.data) : null; },
};

/** "Faltam 43 dias", "É hoje!", "Você está no Japão há 5 dias". */
export function countdown(days) {
  if (days > 1) return `Faltam ${days} dias para o embarque`;
  if (days === 1) return 'O embarque é amanhã!';
  if (days === 0) return 'O embarque é hoje! いってらっしゃい！';
  return `${-days === 1 ? '1 dia' : `${-days} dias`} desde o embarque`;
}
