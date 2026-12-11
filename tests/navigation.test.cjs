const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

let scrollY = 0;
const firstPanelTop = 1000;
const events = {};
const element = () => ({
  children: [],
  attributes: {},
  append(child) { this.children.push(child); },
  prepend(child) { this.children.unshift(child); },
  setAttribute(name, value) { this.attributes[name] = value; },
  removeAttribute(name) { delete this.attributes[name]; },
});
const panelIds = ['talks', 'blog', 'projects', 'resume', 'contact'];
const homepageSource = fs.readFileSync('docs/src/main.js', 'utf8');
for (const [index, section] of ['talks', 'projects', 'resume', 'contact'].entries()) {
  assert.ok(homepageSource.includes(`<section id="${section}" class="placeholder-window"><div id="panel-${index + 1}" class="legacy-panel-anchor"`));
}
const panels = ['My Talks..', 'Blog', 'Projects', 'Resume', 'Contact'].map((label, index) => ({
  id: panelIds[index],
  querySelector(selector) { return selector === 'span' ? { textContent: label } : { cloneNode: () => ({}) }; },
  insertAdjacentHTML() {},
  getBoundingClientRect() {
    const top = firstPanelTop + index * 1000 - scrollY;
    return { top, bottom: top + 1000 };
  },
}));
const stage = { prepend(indicator) { this.indicator = indicator; } };
const nav = { innerHTML: '' };
const projectNext = { addEventListener(event, callback) { this[event] = callback; } };
const projectPrevious = { ...projectNext };
const projectCards = {
  children: [{ offsetLeft: 0 }, { offsetLeft: 350 }],
  scrollLeft: 0,
  scrollWidth: 1000,
  clientWidth: 650,
  addEventListener(event, callback) { this[event] = callback; },
  scrollBy({ left }) {
    this.scrollLeft += left;
    this.scroll();
  },
};
const app = {
  querySelector(selector) {
    if (selector === '.placeholder-window:nth-child(3) .placeholder-panel') return { className: '', innerHTML: '', replaceWith() {} };
    if (selector === 'nav') return nav;
    if (selector === '.placeholder-stage') return stage;
    if (selector === '.project-next') return projectNext;
    if (selector === '.project-previous') return projectPrevious;
    if (selector === '#project-cards') return projectCards;
    return { before() {}, insertAdjacentHTML() {}, innerHTML: '', href: '', ariaLabel: '' };
  },
  querySelectorAll(selector) { return selector === '.placeholder-window' ? panels : []; },
};
const document = { querySelector: () => app, createElement: element };
vm.runInNewContext(homepageSource, {
  document, location: { pathname: '/index.html' },
  window: { addEventListener: (event, callback) => { events[event] = callback; } },
  innerHeight: 1000,
});
assert.deepEqual([...nav.innerHTML.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]), panelIds);
const links = stage.indicator.children;
assert.equal(projectNext.disabled, false);
assert.equal(projectPrevious.disabled, true);
projectNext.click();
assert.equal(projectCards.scrollLeft, 350);
assert.equal(projectNext.disabled, true);
assert.equal(projectPrevious.disabled, false);
projectPrevious.click();
assert.equal(projectCards.scrollLeft, 0);
assert.equal(projectPrevious.disabled, true);
assert.equal(projectNext.disabled, false);
projectCards.scrollLeft = 2;
projectCards.scroll();
assert.equal(projectPrevious.disabled, true);
assert.equal(projectNext.disabled, false);
projectCards.scrollLeft = 175;
projectCards.scroll();
assert.equal(projectPrevious.disabled, false);
assert.equal(projectNext.disabled, false);
projectCards.scrollLeft = 349.5;
projectCards.scroll();
assert.equal(projectPrevious.disabled, false);
assert.equal(projectNext.disabled, true);
const css = fs.readFileSync('docs/src/style.css', 'utf8');
assert.match(css, /\.panel-indicator \{[^}]*position: sticky/);
assert.match(css, /body \{[^}]*overflow-x: clip/);
assert.deepEqual(links.map((link) => link.href), panelIds.map((id) => `#${id}`));
assert.equal(links[1].attributes['aria-label'], 'Blog');
assert.ok(!stage.indicator.hidden);
scrollY = firstPanelTop - 300;
events.scroll();
assert.ok(!stage.indicator.hidden);
assert.ok(links.every((link) => !link.attributes['aria-current']));
scrollY = firstPanelTop;
events.scroll();
assert.equal(links[0].attributes['aria-current'], 'step');
for (let index = 1; index < panels.length; index++) {
  scrollY = firstPanelTop + index * 1000;
  events.scroll();
  assert.equal(links.filter((link) => link.attributes['aria-current'] === 'step').length, 1);
  assert.equal(links[index].attributes['aria-current'], 'step');
}
scrollY = firstPanelTop - 300;
events.scroll();
assert.ok(links.every((link) => !link.attributes['aria-current']));

for (const pathname of ['/resume/', '/about.me/resume/index.html']) {
  vm.runInNewContext(fs.readFileSync('docs/src/main.js', 'utf8'), {
    document, location: { pathname },
  });
  assert.match(app.innerHTML, /src="\.\.\/support\/cv_bg\.PNG"/);
}
