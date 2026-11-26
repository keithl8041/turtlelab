const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const { parseDisplayCode } = require('../lib/turtle-program');

const CANVAS_HALF_WIDTH = 400;
const CANVAS_HALF_HEIGHT = 300;
// Allows for floating-point drift on drawings that run exactly to the canvas edge.
const EDGE_TOLERANCE = 1;

async function loadExamples() {
  const moduleUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'examples.mjs')).href;
  const { EXAMPLES } = await import(moduleUrl);
  return EXAMPLES;
}

// Walks the execution plan like the canvas renderer does and returns the furthest x/y the drawing reaches.
function measureDrawingExtent(executionPlan) {
  const turtle = { x: 0, y: 0, heading: 0 };
  let maxX = 0;
  let maxY = 0;
  const reach = (x, y, radius = 0) => {
    maxX = Math.max(maxX, Math.abs(x) + radius);
    maxY = Math.max(maxY, Math.abs(y) + radius);
  };

  for (const command of executionPlan) {
    switch (command.cmd) {
      case 'setheading':
        turtle.heading = command.value;
        break;
      case 'left':
        turtle.heading += command.value;
        break;
      case 'right':
        turtle.heading -= command.value;
        break;
      case 'forward':
      case 'backward': {
        const distance = command.cmd === 'forward' ? command.value : -command.value;
        const radians = (Math.PI / 180) * turtle.heading;
        turtle.x += Math.cos(radians) * distance;
        turtle.y += Math.sin(radians) * distance;
        reach(turtle.x, turtle.y);
        break;
      }
      case 'goto':
        turtle.x = command.x;
        turtle.y = command.y;
        reach(turtle.x, turtle.y);
        break;
      case 'home':
        turtle.x = 0;
        turtle.y = 0;
        turtle.heading = 0;
        break;
      case 'circle':
        reach(turtle.x, turtle.y, Math.abs(command.value));
        break;
      case 'dot':
        reach(turtle.x, turtle.y, Math.abs(command.value) / 2);
        break;
      default:
        break;
    }
  }

  return { maxX, maxY };
}

test('ready-made drawing library has at least 12 drawings with unique ids', async () => {
  const examples = await loadExamples();
  assert.ok(examples.length >= 12, `expected at least 12 drawings, found ${examples.length}`);

  const ids = examples.map((example) => example.id);
  assert.equal(new Set(ids).size, ids.length, 'drawing ids must be unique');
});

test('every ready-made drawing has the text the studio shows', async () => {
  for (const example of await loadExamples()) {
    for (const field of ['id', 'title', 'prompt', 'description', 'explanation']) {
      assert.equal(typeof example[field], 'string', `${example.id}: ${field} should be a string`);
      assert.ok(example[field].trim(), `${example.id}: ${field} should not be empty`);
    }
    assert.ok(Array.isArray(example.suggestions) && example.suggestions.length > 0, `${example.id}: needs at least one suggestion`);
  }
});

test('every ready-made drawing parses and stays within the playground limits', async () => {
  for (const example of await loadExamples()) {
    const result = parseDisplayCode(example.code);
    assert.equal(result.valid, true, `${example.id}: ${JSON.stringify(result.errors)}`);
    assert.ok(result.executionPlan.length > 0, `${example.id}: should draw something`);
  }
});

test('every ready-made drawing fits on the 800x600 canvas', async () => {
  for (const example of await loadExamples()) {
    const { executionPlan } = parseDisplayCode(example.code);
    const { maxX, maxY } = measureDrawingExtent(executionPlan);
    assert.ok(maxX <= CANVAS_HALF_WIDTH + EDGE_TOLERANCE, `${example.id}: reaches x=±${maxX.toFixed(1)}`);
    assert.ok(maxY <= CANVAS_HALF_HEIGHT + EDGE_TOLERANCE, `${example.id}: reaches y=±${maxY.toFixed(1)}`);
  }
});
