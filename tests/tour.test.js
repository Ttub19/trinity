/* Welcome tour (js/26-tour.js): it must open for a new visitor even when the fonts never arrive or they leave home first. */
const vm = require('vm');
const {load, check, done} = require('./_load');

const sleep = ms => new Promise(ok => setTimeout(ok, ms));
/* opened = how many times the tour opened. Browser timers run 20 times faster here */
function visit({screen = 'home', search = '', seen = false, fonts = Promise.resolve()} = {}){
  const c = load([], {state:{screen}, rerender(){}, location:{hostname:'example.github.io', search}, setTimeout:(f, ms) => setTimeout(f, ms / 20)});
  if (seen) c.localStorage.setItem('trinity.tour.v1', 'done');
  c.document.fonts = {ready:fonts};
  const fs = require('fs'), path = require('path');
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/26-tour.js'), 'utf8'), c);
  c.opened = 0;
  vm.runInContext('tourOpen = () => { opened++; TOUR.el = {}; }', c);
  return c;
}
(async () => {
  const never = new Promise(() => {});
  const normal = visit(), hang = visit({fonts:never}), old = visit({seen:true}), off = visit({search:'?notour'}), away = visit({screen:'market'});
  await sleep(250);
  check('new visitor sees the tour', normal.opened === 1);
  check('fonts that never load do not block the tour', hang.opened === 1);
  check('a visitor who has seen it does not get it again', old.opened === 0);
  check('?notour keeps it closed', off.opened === 0);
  check('not opened on another page', away.opened === 0);
  away.state.screen = 'home'; away.rerender();
  off.rerender(); normal.rerender();
  await sleep(100);
  check('opens when the visitor comes back to home', away.opened === 1);
  check('?notour stays closed after a redraw', off.opened === 0);
  check('a redraw does not open it twice', normal.opened === 1);
  let removed = 0;
  normal.document.querySelector = q => q === '.hhelp' ? {remove(){ removed++; }} : null;
  normal.window.removeEventListener = () => {};
  vm.runInContext("TOUR.kind = 'tour'; TOUR.el = {remove(){}}; tourClose('skip')", normal);
  check('closing the tour removes the first-visit button and is remembered', removed === 1 && normal.localStorage.getItem('trinity.tour.v1') === 'done');
  done();
})();
