/* Beginner quiz (js/24-port.js): 3 choices, shuffled order, a wrong answer restarts from question 1. */
const vm = require('vm');
const {load, check, done} = require('./_load');
const c = load(['js/31-i18n.js', 'js/i18n-port.js', 'js/24-port.js'], {LS:{get:(k, d) => d, set(){}}, pageTop:s => `<h1>${s}</h1>`, OWL:''});
const QUIZ = vm.runInContext('QUIZ', c);
const count = (s, re) => (s.match(re) || []).length;
const isPerm = o => o.length === 3 && [...o].sort().join() === '0,1,2';

check('3 questions', QUIZ.length === 3);
check('every question has 3 different choices with text', QUIZ.every(Q => Q.a.length === 3 && new Set(Q.a).size === 3 && Q.a.every(a => a && !a.startsWith('pt.'))));
check('every question has a reason', QUIZ.every(Q => Q.ex && !Q.ex.startsWith('pt.')));

const fixed = c.quizOrder(() => 0);
check('order is one list per question', fixed.length === 3 && fixed.every(isPerm));
check('different random numbers give a different order', c.quizOrder(() => 0).join('|') !== c.quizOrder(() => 0.99).join('|'));
const seen = [new Set(), new Set(), new Set()];
for (let n = 0; n < 300; n++) c.quizOrder().forEach((o, i) => seen[i].add(o.indexOf(QUIZ[i].ok)));
check('the right answer moves to every position', seen.every(s => s.size === 3));

const show = st => { c.state = {qi:0, qa:null, qord:[[2, 1, 0], [0, 1, 2], [1, 2, 0]], ...st}; return c.quizScreen(); };
let h = show({});
check('before answering: 3 choices, none locked', count(h, /data-qa="/g) === 3 && !h.includes('disabled'));
check('choices follow the shuffled order', h.indexOf('data-qa="2"') < h.indexOf('data-qa="1"') && h.indexOf('data-qa="1"') < h.indexOf('data-qa="0"'));
check('before answering: no next, no restart', !h.includes('data-qnext') && !h.includes('data-qrestart'));

h = show({qa:1});
check('wrong answer: all choices locked', count(h, /disabled/g) === 3);
check('wrong answer: marks the pick and the right one', h.includes('data-qa="1" class="wrong"') && h.includes('data-qa="0" class="right"'));
check('wrong answer: names the right answer and the reason', h.includes(QUIZ[0].a[0]) && h.includes(QUIZ[0].ex));
check('wrong answer: only a restart button', h.includes('data-qrestart') && !h.includes('data-qnext'));

h = show({qa:0});
check('right answer: next button, no restart', h.includes('data-qnext') && !h.includes('data-qrestart'));
check('right answer: shows the reason', h.includes(QUIZ[0].ex));

c.state = {qi:1, qa:null};
c.quizScreen();
check('order is made when missing', Array.isArray(c.state.qord) && c.state.qord.length === 3 && c.state.qord.every(isPerm));
c.state = {qi:3};
check('after 3 right answers: result page', c.quizScreen().includes('data-quizgo'));
done();
