// Questões do simulado N3 nos formatos da prova que o curso não cobre: gramática em contexto e sinônimos (言い換え).
// São questões próprias, no estilo do JLPT; não vêm da prova oficial.
import { makeExercise } from './exercises.js';
import { withOptions } from './drills.js';

/** [frase com ___, certa, [erradas], tradução, explicação] */
export const N3_GRAMMAR = [
  ['天気予報___、明日は雪が降るそうだ。', 'によると', ['にとって', 'に対して', 'について'], 'Segundo a previsão, amanhã vai nevar.', '〜によると = segundo (fonte da informação)'],
  ['日本に来た___で、まだ友達が少ない。', 'ばかり', ['とおり', 'うち', 'ほど'], 'Acabei de chegar ao Japão e ainda tenho poucos amigos.', 'た + ばかり = acabou de'],
  ['忘れない___、手帳に書いておきます。', 'ように', ['ところに', 'ばかりに', 'とおりに'], 'Vou anotar na agenda para não esquecer.', '〜ないように = para que não'],
  ['先生の___、日本語が上手になりました。', 'おかげで', ['くせに', 'ところで', 'うちに'], 'Graças ao professor, meu japonês melhorou.', '〜のおかげで = graças a'],
  ['電車が遅れた___、会議に間に合わなかった。', 'せいで', ['くせに', 'うちに', 'ように'], 'Por culpa do atraso do trem, não cheguei a tempo na reunião.', '〜せいで = por culpa de'],
  ['彼は知っている___、教えてくれなかった。', 'くせに', ['おかげで', 'ように', 'ほど'], 'Mesmo sabendo, ele não me contou.', '〜くせに = mesmo, apesar de (com crítica)'],
  ['日本の冬はロシアの冬___寒くないと思う。', 'ほど', ['こそ', 'だけ', 'ばかり'], 'Acho que o inverno do Japão não é tão frio quanto o da Rússia.', 'A は B ほど 〜ない = A não é tão … quanto B'],
  ['温かい___、どうぞ召し上がってください。', 'うちに', ['ところに', 'たびに', 'とおりに'], 'Coma enquanto está quente, por favor.', '〜うちに = enquanto (antes que mude)'],
  ['この歌を聞く___、国の家族を思い出す。', 'たびに', ['ところに', 'ように', 'ほどに'], 'Toda vez que ouço esta música, lembro da minha família.', '〜たびに = toda vez que'],
  ['窓を開けた___、寝てしまった。', 'まま', ['うち', 'ほど', 'とおり'], 'Dormi com a janela aberta.', 'た + まま = deixando do jeito que estava'],
  ['説明書に書いてある___に、組み立ててください。', 'とおり', ['うち', 'たび', 'ばかり'], 'Monte do jeito que está escrito no manual.', '〜とおりに = do jeito que'],
  ['練習すれば___ほど、上手になる。', 'する', ['した', 'して', 'しよう'], 'Quanto mais se pratica, melhor se fica.', '〜ば + dicionário + ほど = quanto mais'],
  ['外国人___、漢字を覚えるのは大変だ。', 'にとって', ['によって', 'に対して', 'によると'], 'Para um estrangeiro, decorar kanji é difícil.', '〜にとって = para, do ponto de vista de'],
  ['国___、習慣が違う。', 'によって', ['にとって', 'に対して', 'によると'], 'Os costumes mudam conforme o país.', '〜によって = conforme, dependendo de'],
  ['今、ちょうど家を出る___です。', 'ところ', ['まま', 'うち', 'ほど'], 'Estou saindo de casa agora mesmo.', 'dicionário + ところ = a ponto de, prestes a'],
  ['彼女は今日来ない___。熱があると言っていたから。', 'はずだ', ['べきだ', 'ところだ', 'ままだ'], 'Ela não deve vir hoje, porque disse que está com febre.', '〜はずだ = deve ser (dedução com base)'],
  ['大人なら、約束は守る___だ。', 'べき', ['まま', 'うち', 'ほど'], 'Um adulto deve cumprir o que promete.', '〜べきだ = deve (dever moral)'],
  ['日本に留学する___、しっかり準備したい。', 'からには', ['くせに', 'とおりに', 'おかげで'], 'Já que vou estudar no Japão, quero me preparar bem.', '〜からには = já que, uma vez que'],
  ['ドアを開けた___、猫が飛び出してきた。', 'とたん', ['うち', 'ほど', 'とおり'], 'Assim que abri a porta, um gato saiu correndo.', 'た + とたん = no instante em que'],
  ['彼は日本語___、英語も話せる。', 'だけでなく', ['のために', 'にとって', 'のせいで'], 'Ele fala não só japonês, mas também inglês.', '〜だけでなく 〜も = não só … mas também'],
  ['来月、大阪へ転勤する___。会社が決めたのだ。', 'ことになった', ['ことにした', 'ようにした', 'ようになった'], 'Vou ser transferido para Osaka no mês que vem. Foi decisão da empresa.', '〜ことになった = ficou decidido (não por mim); 〜ことにした = eu decidi'],
  ['子供に野菜を___のは大変だ。', '食べさせる', ['食べられる', '食べる', '食べさせられる'], 'É difícil fazer criança comer verdura.', 'causativa: fazer alguém …'],
  ['帰り道で雨に___、かぜをひいた。', '降られて', ['降って', '降らせて', '降らされて'], 'Peguei chuva na volta e fiquei resfriado.', 'passiva de incômodo: sofrer com algo que aconteceu'],
  ['社長はもう___か。', 'お帰りになりました', ['お帰りしました', 'お帰りいたしました', 'お帰りさせました'], 'O presidente já foi para casa?', 'お + radical + になる = respeitoso, para a ação do outro'],
];

/** [frase, palavra, certa, [erradas], tradução] */
export const N3_SYNONYMS = [
  ['この仕事はきつい。', 'きつい', '大変だ', ['楽だ', '簡単だ', '静かだ'], 'Este trabalho é puxado.'],
  ['駅はいつも混雑している。', '混雑している', '人が多い', ['人が少ない', '人が親切だ', '人が静かだ'], 'A estação está sempre lotada.'],
  ['会議は延期になった。', '延期', '後の日に変えること', ['やめること', '早く始めること', '長く続けること'], 'A reunião foi adiada.'],
  ['彼はたびたび遅刻する。', 'たびたび', '何度も', ['たまに', '初めて', '少しだけ'], 'Ele se atrasa com frequência.'],
  ['突然、雨が降り出した。', '突然', '急に', ['少しずつ', 'やっと', 'もちろん'], 'De repente começou a chover.'],
  ['予約をキャンセルした。', 'キャンセルした', '取り消した', ['確かめた', '変えた', '頼んだ'], 'Cancelei a reserva.'],
  ['宿題がやっと終わった。', 'やっと', 'ようやく', ['すぐに', '全然', 'たぶん'], 'Finalmente terminei a lição de casa.'],
  ['この道は危険だ。', '危険だ', '危ない', ['広い', '新しい', '便利だ'], 'Esta rua é perigosa.'],
  ['住所を確かめてください。', '確かめて', 'チェックして', ['教えて', '書いて', '覚えて'], 'Confira o endereço, por favor.'],
  ['彼は遅れたわけを話した。', 'わけ', '理由', ['時間', '場所', '結果'], 'Ele contou o motivo do atraso.'],
  ['部屋を整理した。', '整理した', '片付けた', ['借りた', '汚した', '探した'], 'Arrumei o quarto.'],
  ['おそらく彼は来ないだろう。', 'おそらく', 'たぶん', ['絶対に', 'やはり', '特に'], 'Provavelmente ele não vem.'],
  ['今日はくたびれた。', 'くたびれた', '疲れた', ['楽しかった', '忙しかった', '暇だった'], 'Hoje fiquei exausto.'],
  ['仕事が済んだ。', '済んだ', '終わった', ['始まった', '増えた', '見つかった'], 'O trabalho terminou.'],
];

export const n3GrammarExercise = ([jp, right, wrong, pt, why]) => withOptions(makeExercise({
  type: 'choice', prompt: 'O que completa a frase?', japanese: jp.replace('___', ' ___ '), optionsJapanese: true,
  speakText: jp.replace('___', right), audioRevealsAnswer: true, explanation: `${jp.replace('___', right)}\n${pt}\n${why}`,
}), right, wrong);

export const n3SynonymExercise = ([jp, word, right, wrong, pt]) => withOptions(makeExercise({
  type: 'choice', prompt: `O que tem o sentido mais próximo de「${word}」?`, japanese: jp, optionsJapanese: true,
  speakText: jp, explanation: `${jp} = ${pt}\n${word} ≒ ${right}`,
}), right, wrong);
