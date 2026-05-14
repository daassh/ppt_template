const pptxgen = require('pptxgenjs');
const { addCard, addStat } = require('./components');
const { applyPresentationTheme } = require('./theme');

function createRecordingSlide() {
  const calls = [];
  return {
    calls,
    addShape(type, options) {
      calls.push({ kind: 'shape', type, options });
    },
    addText(text, options) {
      calls.push({ kind: 'text', text, options });
      if (!Number.isFinite(options.w) || !Number.isFinite(options.h) || options.w <= 0 || options.h <= 0) {
        throw new Error(`Invalid text box generated: ${JSON.stringify(options)}`);
      }
    },
  };
}

function runComponentSmokeTest() {
  const slide = createRecordingSlide();
  addCard(slide, { x: 0.5, y: 0.5, w: 1.0, h: 0.35 }, {
    kicker: 'Tiny',
    title: 'Small card',
    body: 'This body should be skipped when there is not enough room.',
  });
  addStat(slide, { x: 0.5, y: 1.0, w: 0.7, h: 0.5 }, '99', 'Label');

  const pptx = applyPresentationTheme(new pptxgen());
  const realSlide = pptx.addSlide();
  addCard(realSlide, { x: 0.5, y: 0.5, w: 1.0, h: 0.35 }, {
    kicker: 'Tiny',
    title: 'Small card',
    body: 'This body should be skipped when there is not enough room.',
  });
}

if (require.main === module) {
  runComponentSmokeTest();
}

module.exports = { runComponentSmokeTest };
