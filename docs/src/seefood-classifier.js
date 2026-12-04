let modelPromise;

const TOP_K = 5;
const INPUT_SIZE = 224;
const MIN_HOTDOG_PROBABILITY = 0.2;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error('Could not load classifier script'));
    };
    document.head.append(script);
  });
}

async function loadModel() {
  if (!window.tf) {
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');
  }
  if (!window.mobilenet) {
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js');
  }
  return window.mobilenet.load({ version: 2, alpha: 0.5 });
}

function centerSquare(image) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) return image;

  const side = Math.min(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = INPUT_SIZE;
  canvas.height = INPUT_SIZE;
  const context = canvas.getContext('2d');
  if (!context) return image;

  context.drawImage(
    image,
    (width - side) / 2,
    (height - side) / 2,
    side,
    side,
    0,
    0,
    INPUT_SIZE,
    INPUT_SIZE
  );
  return canvas;
}

function looksLikeHotdog(predictions) {
  return predictions.some(({ className, probability }) =>
    probability >= MIN_HOTDOG_PROBABILITY && className.split(', ').includes('hotdog')
  );
}

export async function classifyPhoto(image) {
  modelPromise ??= loadModel().catch(error => {
    modelPromise = undefined;
    throw error;
  });

  const model = await modelPromise;
  for (const view of [image, centerSquare(image)]) {
    const predictions = await model.classify(view, TOP_K);
    if (looksLikeHotdog(predictions)) return true;
  }
  return false;
}
