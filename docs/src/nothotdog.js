const startup = document.querySelector('#startup');
const evaluating = document.querySelector('#evaluating');
const result = document.querySelector('#result');

const start = document.querySelector('#start');
const choose = document.querySelector('#choose');
const camera = document.querySelector('#camera');
const picker = document.querySelector('#picker');
const status = document.querySelector('#status');

const evaluatingPhoto = document.querySelector('#evaluating-photo');
const evaluatingText = document.querySelector('#evaluating-text');
const evaluatingDetail = document.querySelector('#evaluating-detail');
const evaluatingRetry = document.querySelector('#evaluating-retry');
const cancel = document.querySelector('#cancel');

const resultPhoto = document.querySelector('#result-photo');
const verdict = document.querySelector('#verdict');
const retry = document.querySelector('#retry');
const examples = document.querySelector('#examples');

const outcomes = {
  hotdog: { label: 'Hotdog', food: 'hotdog' },
  'not-hotdog': { label: 'Not hotdog', food: 'pizza' },
};

const MIN_EVALUATING_MS = 1200;
const screens = { startup, evaluating, result };

let session = 0;
let photoUrl;
let sourceImage;

function loadImage(url, alt) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.alt = alt;
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not open image'));
    image.src = url;
  });
}

function setScreen(name) {
  for (const [key, screen] of Object.entries(screens)) {
    screen.hidden = key !== name;
  }
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function releasePhoto() {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = undefined;
}

function resetEvaluating() {
  evaluating.dataset.state = 'loading';
  evaluatingText.textContent = 'Evaluating...';
  evaluatingDetail.hidden = true;
  evaluatingRetry.hidden = true;
  cancel.textContent = 'Cancel';
}

function sampleArt(kind) {
  if (kind === 'hotdog') {
    const template = document.querySelector('#sample-hotdog');
    return template ? template.content.firstElementChild.cloneNode(true) : null;
  }

  const source = document.querySelector(`.food-art--${kind} svg`);
  if (!source) return null;

  const svg = source.cloneNode(true);
  const suffix = `sample-${kind}`;

  for (const node of svg.querySelectorAll('[id]')) {
    node.id = `${node.id}-${suffix}`;
  }

  for (const node of svg.querySelectorAll('*')) {
    for (const attribute of [...node.attributes]) {
      if (attribute.value.includes('url(#')) {
        attribute.value = attribute.value.replace(
          /url\(#([^)]+)\)/g,
          (match, id) => `url(#${id}-${suffix})`,
        );
      }
    }
  }

  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

function showResult(choice, image) {
  const outcome = outcomes[choice];
  result.dataset.verdict = choice;
  verdict.textContent = outcome.label;
  resultPhoto.className = 'photo';
  resultPhoto.replaceChildren(image ?? sampleArt(outcome.food));

  setScreen('result');
  verdict.focus({ preventScroll: true });
}

function showEvaluationError() {
  evaluating.dataset.state = 'error';
  evaluatingText.textContent = 'Could not classify';
  evaluatingDetail.hidden = false;
  evaluatingRetry.hidden = false;
  cancel.textContent = 'Choose another';
  evaluatingRetry.focus({ preventScroll: true });
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForMinimum(startedAt) {
  const remaining = MIN_EVALUATING_MS - (performance.now() - startedAt);
  if (remaining > 0) await wait(remaining);
}

async function runEvaluation(sessionId) {
  resetEvaluating();
  setScreen('evaluating');
  scrollToTop();

  const startedAt = performance.now();

  try {
    const { classifyPhoto } = await import('./nothotdog-classifier.js');
    const isHotdog = await classifyPhoto(sourceImage);
    await waitForMinimum(startedAt);
    if (sessionId !== session) return;
    showResult(isHotdog ? 'hotdog' : 'not-hotdog', resultPhoto.firstElementChild);
  } catch {
    await waitForMinimum(startedAt);
    if (sessionId !== session) return;
    showEvaluationError();
  }
}

async function openPhoto(file) {
  const sessionId = ++session;
  status.textContent = 'Opening photo…';

  const url = URL.createObjectURL(file);

  try {
    const [image, evaluatingImage, resultImage] = await Promise.all([
      loadImage(url, 'Photo you selected'),
      loadImage(url, ''),
      loadImage(url, 'Photo you selected'),
    ]);

    if (sessionId !== session) {
      URL.revokeObjectURL(url);
      return;
    }

    releasePhoto();
    photoUrl = url;
    sourceImage = image;
    status.textContent = '';
    resultPhoto.className = 'photo';
    evaluatingPhoto.replaceChildren(evaluatingImage);
    resultPhoto.replaceChildren(resultImage);
    runEvaluation(sessionId);
  } catch {
    URL.revokeObjectURL(url);
    if (sessionId === session) {
      status.textContent = 'Could not open this photo. Try another image, such as a JPEG or PNG.';
    }
  }
}

function restart() {
  session++;
  sourceImage = undefined;
  releasePhoto();
  evaluatingPhoto.replaceChildren();
  resultPhoto.replaceChildren();
  resultPhoto.className = 'photo';
  result.removeAttribute('data-verdict');
  verdict.textContent = '';
  status.textContent = '';
  resetEvaluating();
  setScreen('startup');
  scrollToTop();
  start.focus({ preventScroll: true });
}

start.addEventListener('click', () => {
  const usePicker = matchMedia('(hover: hover) and (pointer: fine)').matches;
  (usePicker ? picker : camera).click();
});

choose.addEventListener('click', () => picker.click());

for (const input of [camera, picker]) {
  input.addEventListener('change', () => {
    const [file] = input.files;
    input.value = '';
    if (file) openPhoto(file);
  });
}

cancel.addEventListener('click', restart);
retry.addEventListener('click', restart);

evaluatingRetry.addEventListener('click', () => {
  if (!sourceImage) {
    restart();
    return;
  }
  runEvaluation(session);
});

for (const button of examples.querySelectorAll('[data-result]')) {
  button.addEventListener('click', () => {
    session++;
    sourceImage = undefined;
    releasePhoto();
    evaluatingPhoto.replaceChildren();
    resultPhoto.replaceChildren();
    resetEvaluating();
    showResult(button.dataset.result, null);
  });
}
