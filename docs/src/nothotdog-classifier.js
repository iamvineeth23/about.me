let modelPromise;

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

export async function classifyPhoto(image) {
  modelPromise ??= loadModel().catch(error => {
    modelPromise = undefined;
    throw error;
  });

  const model = await modelPromise;
  const [prediction] = await model.classify(image, 1);
  return prediction.className.split(', ').includes('hotdog');
}
