// Reuse literal vector shapes across animation frames. Dynamic paths are drawn directly.
const drawingInk = "#14132c";
const inkPaths = new Map();

function paintShape(g, path, fill, stroke = drawingInk, width = 1.8) {
  if (!inkPaths.has(path)) inkPaths.set(path, new Path2D(path));
  const shape = inkPaths.get(path);
  if (fill) {
    g.fillStyle = fill;
    g.fill(shape);
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke(shape);
  }
}

function paintLine(g, color, width, ...points) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.stroke();
}

function paintDot(g, x, y, r, color, outline = null) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 2 * Math.PI);
  g.fill();
  if (outline) {
    g.strokeStyle = outline;
    g.lineWidth = 1.6;
    g.stroke();
  }
}

function drawActionPrompt(x, y, text, ready) {
  if (useCompactStatus()) return;
  ctx.save();
  ctx.translate(x, y);
  const compact = canvas.clientWidth <= 560;
  ctx.font = "bold " + (compact ? 26 : 20) + "px Microsoft YaHei";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const width = Math.min(214, Math.max(100, ctx.measureText(text).width + 28));
  ctx.fillStyle = ready ? "#70ffed" : "#2c1833ec";
  ctx.strokeStyle = ready ? "#d4fffe" : "#ffab51";
  ctx.lineWidth = 2;
  ctx.beginPath();
  const height = compact ? 46 : 38;
  ctx.roundRect(-width / 2, -height / 2, width, height, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ready ? "#0f324b" : "#ffe084";
  ctx.fillText(text, 0, 0, width - 20);
  ctx.restore();
}
