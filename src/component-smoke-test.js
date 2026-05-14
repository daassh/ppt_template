const pptxgen = require('pptxgenjs');
const { addCard, addMarkerTextRow, addStat } = require('./components');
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
  addCard(slide, { x: 0.5, y: 1.7, w: 2.8, h: 0.9 }, {
    title: 'Rail card',
    body: 'Text should stay visually within the accented rail container.',
    rail: {
      side: 'right',
      width: 0.24,
    },
  });
  addMarkerTextRow(slide, { x: 0.5, y: 2.8, w: 3.2, h: 0.6 }, {
    markerText: '1',
    text: 'Marker and label should share the same vertical center line.',
  });

  const pptx = applyPresentationTheme(new pptxgen());
  const realSlide = pptx.addSlide();
  addCard(realSlide, { x: 0.5, y: 0.5, w: 1.0, h: 0.35 }, {
    kicker: 'Tiny',
    title: 'Small card',
    body: 'This body should be skipped when there is not enough room.',
  });
  addCard(realSlide, { x: 0.5, y: 1.0, w: 3.0, h: 1.0 }, {
    title: 'Right rail',
    body: 'Shared layout should keep content inside the rail-backed area.',
    rail: {
      side: 'right',
      width: 0.24,
    },
  });
  addMarkerTextRow(realSlide, { x: 0.5, y: 2.2, w: 3.4, h: 0.64 }, {
    markerText: '2',
    text: 'Center-aligned row',
  });
}

if (require.main === module) {
  runComponentSmokeTest();
}

module.exports = { runComponentSmokeTest };
