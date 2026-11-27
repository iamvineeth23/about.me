const startup = document.querySelector('#startup');
const start = document.querySelector('#start');
const choose = document.querySelector('#choose');
const camera = document.querySelector('#camera');
const picker = document.querySelector('#picker');
const photoPreview = document.querySelector('#photo-preview');
const photoTitle = document.querySelector('#photo-title');
const photoFrame = document.querySelector('#photo-frame');
const photoStatus = document.querySelector('#photo-status');
const classify = document.querySelector('#classify');
const classificationStatus = document.querySelector('#classification-status');
const examples = document.querySelector('#examples');
const result = document.querySelector('#result');
const verdict = document.querySelector('#verdict');

const preview = document.querySelector('#preview');
const badge = document.querySelector('#badge');

const outcomes = {
  hotdog: { food: 'hotdog', label: 'Hotdog', symbol: '✓', description: 'Illustration of a hot dog' },
  'not-hotdog': { food: 'pizza', label: 'Not hotdog', symbol: '×', description: 'Illustration of a pizza slice' },
};

let photoUrl;

function showResult(choice, image) {
  const outcome = outcomes[choice];
  result.dataset.verdict = choice;
  verdict.textContent = outcome.label;
  badge.textContent = outcome.symbol;
  preview.className = 'food';
  preview.removeAttribute('role');
  preview.removeAttribute('aria-label');

  if (image) {
    preview.replaceChildren(image);
  } else {
    preview.classList.add('plate', outcome.food);
    preview.setAttribute('role', 'img');
    preview.setAttribute('aria-label', outcome.description);
  }

  startup.hidden = true;
  photoPreview.hidden = true;
  result.hidden = false;
  verdict.focus();
}

function clearPhoto() {
  photoFrame.replaceChildren();
  preview.replaceChildren();
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = undefined;
  classificationStatus.textContent = '';
  photoStatus.textContent = '';
}

function restart() {
  clearPhoto();
  photoPreview.hidden = true;
  result.hidden = true;
  startup.hidden = false;
  choose.focus();
}

start.addEventListener('click', () => camera.click());
choose.addEventListener('click', () => picker.click());

for (const input of [camera, picker]) {
  input.addEventListener('change', async () => {
    const [file] = input.files;
    input.value = '';
    if (!file) return;

    photoStatus.textContent = 'Opening photo…';
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    const url = URL.createObjectURL(file);
    photoUrl = url;
    const image = new Image();
    image.alt = 'Selected photo';
    image.src = url;

    try {
      await image.decode();
    } catch {
      if (photoUrl !== url) return;
      URL.revokeObjectURL(url);
      photoUrl = undefined;
      photoStatus.textContent = 'Could not open this photo. Try another image, such as a JPEG or PNG.';
      return;
    }

    if (photoUrl !== url) return;
    photoStatus.textContent = '';
    photoFrame.replaceChildren(image);
    classify.disabled = false;
    classificationStatus.textContent = '';
    startup.hidden = true;
    photoPreview.hidden = false;
    photoTitle.focus();
  });
}

classify.addEventListener('click', async () => {
  const image = photoFrame.firstElementChild;
  classify.disabled = true;
  classificationStatus.textContent = 'Classifying photo… The first run may take a moment to download the model.';

  try {
    const { classifyPhoto } = await import('./nothotdog-classifier.js');
    if (photoFrame.firstElementChild !== image) return;
    const isHotdog = await classifyPhoto(image);
    if (photoFrame.firstElementChild === image) {
      classificationStatus.textContent = '';
      showResult(isHotdog ? 'hotdog' : 'not-hotdog', image);
    }
  } catch {
    if (photoFrame.firstElementChild === image) {
      classificationStatus.textContent = 'Could not classify this photo. Check your connection and select Classify photo to retry.';
    }
  } finally {
    if (photoFrame.firstElementChild === image) classify.disabled = false;
  }
});

document.querySelector('#photo-retry').addEventListener('click', restart);

for (const button of examples.querySelectorAll('[data-result]')) {
  button.addEventListener('click', () => {
    clearPhoto();
    showResult(button.dataset.result);
  });
}

document.querySelector('#retry').addEventListener('click', restart);
