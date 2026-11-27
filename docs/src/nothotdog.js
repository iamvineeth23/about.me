const startup = document.querySelector('#startup');
const start = document.querySelector('#start');
const examples = document.querySelector('#examples');
const result = document.querySelector('#result');
const verdict = document.querySelector('#verdict');

const preview = document.querySelector('#preview');
const badge = document.querySelector('#badge');

const samples = {
  hotdog: { food: 'hotdog', label: 'Hotdog', symbol: '✓', description: 'Illustration of a hot dog' },
  'not-hotdog': { food: 'pizza', label: 'Not hotdog', symbol: '×', description: 'Illustration of a pizza slice' },
};

start.addEventListener('click', () => {
  examples.hidden = false;
  start.setAttribute('aria-expanded', 'true');
  examples.querySelector('button').focus();
});

for (const button of examples.querySelectorAll('[data-result]')) {
  button.addEventListener('click', () => {
    const choice = button.dataset.result;
    const sample = samples[choice];
    result.dataset.verdict = choice;
    verdict.textContent = sample.label;
    badge.textContent = sample.symbol;
    preview.className = `food plate ${sample.food}`;
    preview.setAttribute('aria-label', sample.description);
    startup.hidden = true;
    result.hidden = false;
    verdict.focus();
  });
}

document.querySelector('#retry').addEventListener('click', () => {
  result.hidden = true;
  startup.hidden = false;
  examples.hidden = true;
  start.setAttribute('aria-expanded', 'false');
  start.focus();
});
