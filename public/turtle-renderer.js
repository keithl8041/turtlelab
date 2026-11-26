// Shared turtle renderer used by the studio canvas, the ready-made drawing thumbnails and the admin preview.
// A surface is { ctx, width, height, background?, minLineWidth? } measured in turtle pixels (800×600);
// the ctx may be pre-scaled, e.g. for thumbnails.

export function createTurtle() {
  return {
    x: 0,
    y: 0,
    heading: 0,
    penDown: true,
    strokeColor: '#111111',
    fillColor: '#111111',
    penSize: 2,
    fillPath: null,
    fillCircles: []
  };
}

export function toSurfaceX(surface, x) {
  return surface.width / 2 + x;
}

export function toSurfaceY(surface, y) {
  return surface.height / 2 - y;
}

export function clearSurface(surface, background = surface.background || '#ffffff') {
  const { ctx } = surface;
  ctx.clearRect(0, 0, surface.width, surface.height);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, surface.width, surface.height);
}

function lineWidthFor(surface, turtle) {
  return Math.max(turtle.penSize, surface.minLineWidth || 0);
}

function strokeLine(surface, turtle, fromX, fromY, toX, toY) {
  const { ctx } = surface;
  ctx.beginPath();
  ctx.strokeStyle = turtle.strokeColor;
  ctx.lineWidth = lineWidthFor(surface, turtle);
  // Round caps keep thick lines joined smoothly at corners and along curves.
  ctx.lineCap = 'round';
  ctx.moveTo(toSurfaceX(surface, fromX), toSurfaceY(surface, fromY));
  ctx.lineTo(toSurfaceX(surface, toX), toSurfaceY(surface, toY));
  ctx.stroke();
}

function moveTurtle(surface, turtle, nextX, nextY, { draw = true } = {}) {
  if (draw && turtle.penDown) {
    strokeLine(surface, turtle, turtle.x, turtle.y, nextX, nextY);
  }
  turtle.x = nextX;
  turtle.y = nextY;
  // Every point the turtle visits between beginfill() and endfill() becomes a corner of the filled shape.
  if (turtle.fillPath) {
    turtle.fillPath.push([nextX, nextY]);
  }
}

function fillShape(surface, turtle) {
  const { ctx } = surface;
  ctx.fillStyle = turtle.fillColor;

  if (turtle.fillPath && turtle.fillPath.length >= 3) {
    ctx.beginPath();
    turtle.fillPath.forEach(([x, y], index) => {
      if (index === 0) {
        ctx.moveTo(toSurfaceX(surface, x), toSurfaceY(surface, y));
      } else {
        ctx.lineTo(toSurfaceX(surface, x), toSurfaceY(surface, y));
      }
    });
    ctx.closePath();
    ctx.fill();
  }

  for (const circle of turtle.fillCircles) {
    ctx.beginPath();
    ctx.arc(toSurfaceX(surface, circle.x), toSurfaceY(surface, circle.y), circle.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function runTurtleCommand(command, turtle, surface) {
  if (!command || !command.cmd) {
    return;
  }

  const { ctx } = surface;

  switch (command.cmd) {
    case 'penup':
      turtle.penDown = false;
      break;
    case 'pendown':
      turtle.penDown = true;
      break;
    case 'setheading':
      turtle.heading = Number(command.value) || 0;
      break;
    case 'left':
      turtle.heading += Number(command.value) || 0;
      break;
    case 'right':
      turtle.heading -= Number(command.value) || 0;
      break;
    case 'goto':
      moveTurtle(surface, turtle, Number(command.x) || 0, Number(command.y) || 0);
      break;
    case 'forward':
    case 'backward': {
      const multiplier = command.cmd === 'forward' ? 1 : -1;
      const radians = (Math.PI / 180) * turtle.heading;
      const distance = (Number(command.value) || 0) * multiplier;
      moveTurtle(surface, turtle, turtle.x + Math.cos(radians) * distance, turtle.y + Math.sin(radians) * distance);
      break;
    }
    case 'color':
      turtle.strokeColor = command.value;
      turtle.fillColor = command.value;
      break;
    case 'pensize':
      turtle.penSize = Math.max(1, Number(command.value) || 1);
      break;
    case 'circle': {
      const radius = Math.abs(Number(command.value) || 0);
      ctx.beginPath();
      ctx.strokeStyle = turtle.strokeColor;
      ctx.lineWidth = lineWidthFor(surface, turtle);
      ctx.arc(toSurfaceX(surface, turtle.x), toSurfaceY(surface, turtle.y), radius, 0, Math.PI * 2);
      ctx.stroke();
      if (turtle.fillPath) {
        turtle.fillCircles.push({ x: turtle.x, y: turtle.y, radius });
      }
      break;
    }
    case 'dot':
      ctx.beginPath();
      ctx.fillStyle = turtle.fillColor;
      ctx.arc(toSurfaceX(surface, turtle.x), toSurfaceY(surface, turtle.y), Math.abs(Number(command.value) || 0) / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'beginfill':
      turtle.fillPath = [[turtle.x, turtle.y]];
      turtle.fillCircles = [];
      break;
    case 'endfill':
      if (turtle.fillPath) {
        fillShape(surface, turtle);
      }
      turtle.fillPath = null;
      turtle.fillCircles = [];
      break;
    case 'home':
      moveTurtle(surface, turtle, 0, 0, { draw: false });
      turtle.heading = 0;
      break;
    case 'clear':
      clearSurface(surface);
      break;
    default:
      break;
  }
}

// Runs a whole execution plan without animation and returns the final turtle state.
export function drawPlan(executionPlan, surface) {
  const turtle = createTurtle();
  for (const command of executionPlan || []) {
    runTurtleCommand(command, turtle, surface);
  }
  return turtle;
}
