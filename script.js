const BEST_KEY = "frostForgeForestBest";

const ui = {
  splash: document.getElementById("splashScreen"),
  menu: document.getElementById("menuScreen"),
  game: document.getElementById("gameScreen"),
  over: document.getElementById("gameOverScreen"),
  splashCanvas: document.getElementById("splashCanvas"),
  menuCanvas: document.getElementById("menuCanvas"),
  gameCanvas: document.getElementById("gameCanvas"),
  overCanvas: document.getElementById("overCanvas"),
  start: document.getElementById("startButton"),
  restart: document.getElementById("restartButton"),
  menuButton: document.getElementById("menuButton"),
  useButton: document.getElementById("useButton"),
  feedButton: document.getElementById("feedButton"),
  bestMenu: document.getElementById("bestMenu"),
  score: document.getElementById("scoreText"),
  day: document.getElementById("dayText"),
  wood: document.getElementById("woodText"),
  food: document.getElementById("foodText"),
  stone: document.getElementById("stoneText"),
  warmth: document.getElementById("warmthMeter"),
  hunger: document.getElementById("hungerMeter"),
  fire: document.getElementById("fireMeter"),
  message: document.getElementById("messageText"),
  result: document.getElementById("resultText"),
  final: document.getElementById("finalScore")
};

const keys = {};
const mobileMove = { up: false, down: false, left: false, right: false };
const world = { width: 2200, height: 1600 };
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
let currentScreen = "splash";
let canvas = ui.splashCanvas;
let ctx = canvas.getContext("2d");
let lastTime = performance.now();
let game = null;
let scenery = [];

function showScreen(name) {
  currentScreen = name;
  [ui.splash, ui.menu, ui.game, ui.over].forEach((screen) => screen.classList.remove("active"));
  ui[name].classList.add("active");
  canvas = name === "game" ? ui.gameCanvas : name === "over" ? ui.overCanvas : name === "menu" ? ui.menuCanvas : ui.splashCanvas;
  ctx = canvas.getContext("2d");
  resizeCanvas();
}

function resizeCanvas() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.floor(canvas.clientWidth * scale);
  canvas.height = Math.floor(canvas.clientHeight * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createGame() {
  const player = {
    x: world.width / 2,
    y: world.height / 2 + 90,
    radius: 17,
    speed: 210,
    facing: "down",
    swing: 0
  };

  const objects = [];
  for (let i = 0; i < 95; i += 1) {
    const x = rand(80, world.width - 80);
    const y = rand(80, world.height - 80);
    if (Math.hypot(x - player.x, y - player.y) < 190) continue;
    objects.push({ type: "tree", x, y, radius: rand(22, 31), hp: 3 });
  }
  for (let i = 0; i < 34; i += 1) {
    objects.push({ type: "berry", x: rand(80, world.width - 80), y: rand(80, world.height - 80), radius: 18, hp: 1 });
  }
  for (let i = 0; i < 28; i += 1) {
    objects.push({ type: "stone", x: rand(80, world.width - 80), y: rand(80, world.height - 80), radius: 21, hp: 2 });
  }

  return {
    player,
    camp: { x: world.width / 2, y: world.height / 2, radius: 58 },
    objects,
    wood: 0,
    food: 2,
    stone: 0,
    warmth: 100,
    hunger: 100,
    fire: 60,
    day: 1,
    dayClock: 0,
    score: 0,
    alive: true,
    message: "Use WASD or arrow keys. Press E near trees, berries, rocks, or the campfire.",
    snow: Array.from({ length: 120 }, () => ({ x: rand(0, innerWidth), y: rand(0, innerHeight), speed: rand(30, 95), size: rand(1, 3) }))
  };
}

function createScenery() {
  scenery = Array.from({ length: 90 }, () => ({
    x: rand(0, world.width),
    y: rand(0, world.height),
    size: rand(1, 3),
    alpha: rand(0.08, 0.22)
  }));
}

function startGame() {
  game = createGame();
  createScenery();
  showScreen("game");
  updateHud();
}

function endGame(reason) {
  if (!game || !game.alive) return;
  game.alive = false;
  const finalScore = Math.round(game.score + game.day * 100 + game.wood * 12 + game.food * 20 + game.stone * 16);
  bestScore = Math.max(bestScore, finalScore);
  localStorage.setItem(BEST_KEY, String(bestScore));
  ui.bestMenu.textContent = bestScore;
  ui.final.textContent = finalScore;
  ui.result.textContent = `${reason} You survived until day ${game.day}.`;
  showScreen("over");
}

function updateGame(dt) {
  if (!game || !game.alive || currentScreen !== "game") return;
  const p = game.player;
  let dx = 0;
  let dy = 0;

  if (keys.w || keys.arrowup || mobileMove.up) dy -= 1;
  if (keys.s || keys.arrowdown || mobileMove.down) dy += 1;
  if (keys.a || keys.arrowleft || mobileMove.left) dx -= 1;
  if (keys.d || keys.arrowright || mobileMove.right) dx += 1;

  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
    p.x = clamp(p.x + dx * p.speed * dt, 35, world.width - 35);
    p.y = clamp(p.y + dy * p.speed * dt, 35, world.height - 35);
    p.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  }

  p.swing = Math.max(0, p.swing - dt * 6);
  game.dayClock += dt;
  game.score += dt * (8 + game.day);
  game.hunger -= dt * (1.25 + game.day * 0.08);
  game.fire -= dt * (1.7 + game.day * 0.2);
  game.warmth -= dt * (game.fire > 0 ? 0.55 : 4.2 + game.day * 0.32);

  if (distance(p, game.camp) < 105 && game.fire > 0) {
    game.warmth = clamp(game.warmth + dt * 8, 0, 100);
  }

  if (game.dayClock >= 75) {
    game.day += 1;
    game.dayClock = 0;
    game.message = `Day ${game.day}. The forest is colder now.`;
    spawnNewResources();
  }

  if (game.hunger <= 0) {
    game.warmth -= dt * 7;
    game.message = "You are starving. Find berries fast.";
  }

  if (game.warmth <= 0) {
    endGame("You froze in the snow.");
  }

  updateHud();
}

function spawnNewResources() {
  for (let i = 0; i < 8; i += 1) {
    game.objects.push({ type: "berry", x: rand(80, world.width - 80), y: rand(80, world.height - 80), radius: 18, hp: 1 });
  }
  for (let i = 0; i < 5; i += 1) {
    game.objects.push({ type: "tree", x: rand(80, world.width - 80), y: rand(80, world.height - 80), radius: rand(22, 31), hp: 3 });
  }
}

function nearestUsable() {
  const p = game.player;
  let nearest = null;
  let nearestDistance = 82;
  for (const object of game.objects) {
    const hitDistance = Math.hypot(object.x - p.x, object.y - p.y) - object.radius;
    if (hitDistance < nearestDistance) {
      nearest = object;
      nearestDistance = hitDistance;
    }
  }
  if (distance(p, game.camp) < 92) {
    return { type: "campfire" };
  }
  return nearest;
}

function useTool() {
  if (!game || !game.alive || currentScreen !== "game") return;
  const target = nearestUsable();
  game.player.swing = 1;

  if (!target) {
    game.message = "Move closer to a tree, berry bush, rock, or campfire.";
    return;
  }

  if (target.type === "campfire") {
    feedFire();
    return;
  }

  target.hp -= 1;
  if (target.type === "tree") {
    game.message = "Chopping wood...";
    game.score += 12;
  }
  if (target.type === "stone") {
    game.message = "Mining stone...";
    game.score += 10;
  }

  if (target.hp > 0) return;

  if (target.type === "tree") {
    const amount = 2 + Math.floor(Math.random() * 3);
    game.wood += amount;
    game.message = `Tree down. +${amount} wood.`;
    game.score += 45;
  }
  if (target.type === "berry") {
    const amount = 1 + Math.floor(Math.random() * 2);
    game.food += amount;
    game.hunger = clamp(game.hunger + amount * 14, 0, 100);
    game.message = `Berries gathered. +${amount} food.`;
    game.score += 35;
  }
  if (target.type === "stone") {
    const amount = 1 + Math.floor(Math.random() * 2);
    game.stone += amount;
    game.message = `Stone mined. +${amount} stone.`;
    game.score += 40;
  }

  game.objects = game.objects.filter((object) => object !== target);
  updateHud();
}

function feedFire() {
  if (!game || game.wood <= 0) {
    if (game) game.message = "You need wood to feed the campfire.";
    return;
  }
  game.wood -= 1;
  game.fire = clamp(game.fire + 24, 0, 100);
  game.warmth = clamp(game.warmth + 8, 0, 100);
  game.score += 25;
  game.message = "The campfire roars back to life.";
  updateHud();
}

function eatFood() {
  if (!game || game.food <= 0) return;
  game.food -= 1;
  game.hunger = clamp(game.hunger + 28, 0, 100);
  game.message = "You eat stored food.";
  updateHud();
}

function updateHud() {
  if (!game) return;
  ui.score.textContent = Math.round(game.score);
  ui.day.textContent = game.day;
  ui.wood.textContent = game.wood;
  ui.food.textContent = game.food;
  ui.stone.textContent = game.stone;
  ui.warmth.value = clamp(game.warmth, 0, 100);
  ui.hunger.value = clamp(game.hunger, 0, 100);
  ui.fire.value = clamp(game.fire, 0, 100);
  ui.message.textContent = game.message;
}

function drawBackground(view) {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.clientHeight);
  gradient.addColorStop(0, "#17283b");
  gradient.addColorStop(1, "#e8f5fb");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  ctx.save();
  ctx.translate(-view.x, -view.y);
  ctx.fillStyle = "#eaf7fc";
  ctx.fillRect(0, 0, world.width, world.height);
  scenery.forEach((flake) => {
    ctx.fillStyle = `rgba(104, 134, 149, ${flake.alpha})`;
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawTree(object, view) {
  const x = object.x - view.x;
  const y = object.y - view.y;
  ctx.fillStyle = "#80522b";
  ctx.fillRect(x - 5, y + 4, 10, 28);
  ctx.fillStyle = "#24533c";
  ctx.beginPath();
  ctx.moveTo(x, y - object.radius - 18);
  ctx.lineTo(x - object.radius, y + 18);
  ctx.lineTo(x + object.radius, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(244, 251, 255, 0.82)";
  ctx.beginPath();
  ctx.arc(x - 8, y - 8, 7, 0, Math.PI * 2);
  ctx.arc(x + 9, y + 3, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawBerry(object, view) {
  const x = object.x - view.x;
  const y = object.y - view.y;
  ctx.fillStyle = "#315f3d";
  ctx.beginPath();
  ctx.arc(x, y, object.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e34f73";
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(x + Math.cos(i) * 10, y + Math.sin(i * 2) * 8, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStone(object, view) {
  const x = object.x - view.x;
  const y = object.y - view.y;
  ctx.fillStyle = "#8d9aaa";
  ctx.beginPath();
  ctx.ellipse(x, y + 8, object.radius, object.radius * 0.66, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c8d4df";
  ctx.fillRect(x - 8, y - 4, 14, 4);
}

function drawCamp(view) {
  const camp = game.camp;
  const x = camp.x - view.x;
  const y = camp.y - view.y;
  ctx.fillStyle = "rgba(255, 157, 63, 0.16)";
  ctx.beginPath();
  ctx.arc(x, y, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b4428";
  ctx.fillRect(x - 38, y + 24, 76, 10);
  ctx.fillStyle = "#ff9d3f";
  ctx.beginPath();
  ctx.moveTo(x, y - 36 - game.fire * 0.08);
  ctx.quadraticCurveTo(x + 22, y, x, y + 24);
  ctx.quadraticCurveTo(x - 20, y, x, y - 36 - game.fire * 0.08);
  ctx.fill();
  ctx.fillStyle = "#ffe183";
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.quadraticCurveTo(x + 10, y + 4, x, y + 17);
  ctx.quadraticCurveTo(x - 9, y + 4, x, y - 18);
  ctx.fill();
}

function drawPlayer(view) {
  const p = game.player;
  const x = p.x - view.x;
  const y = p.y - view.y;
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
  ctx.beginPath();
  ctx.ellipse(x, y + 21, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#315a8d";
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd3a6";
  ctx.beginPath();
  ctx.arc(x, y - 18, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c84f46";
  ctx.fillRect(x - 13, y - 31, 26, 9);

  if (p.swing > 0) {
    ctx.strokeStyle = "#73451f";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 5);
    ctx.lineTo(x + 38, y - 28 + p.swing * 20);
    ctx.stroke();
  }
}

function drawSnow(dt) {
  if (!game) return;
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  game.snow.forEach((snow) => {
    snow.y += snow.speed * dt;
    snow.x += Math.sin((snow.y + performance.now() * 0.04) * 0.02) * 0.5;
    if (snow.y > canvas.clientHeight + 8) {
      snow.y = -8;
      snow.x = rand(0, canvas.clientWidth);
    }
    ctx.beginPath();
    ctx.arc(snow.x, snow.y, snow.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawGame(dt) {
  if (!game) return;
  const view = {
    x: clamp(game.player.x - canvas.clientWidth / 2, 0, world.width - canvas.clientWidth),
    y: clamp(game.player.y - canvas.clientHeight / 2, 0, world.height - canvas.clientHeight)
  };

  drawBackground(view);
  ctx.save();
  ctx.translate(-view.x, -view.y);
  ctx.strokeStyle = "rgba(42, 83, 58, 0.22)";
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, world.width - 40, world.height - 40);
  ctx.restore();

  const sorted = [...game.objects, { type: "camp", y: game.camp.y }, { type: "player", y: game.player.y }].sort((a, b) => a.y - b.y);
  sorted.forEach((item) => {
    if (item.type === "tree") drawTree(item, view);
    if (item.type === "berry") drawBerry(item, view);
    if (item.type === "stone") drawStone(item, view);
    if (item.type === "camp") drawCamp(view);
    if (item.type === "player") drawPlayer(view);
  });
  drawSnow(dt);
}

function drawMenuScene(dt) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, "#081426");
  gradient.addColorStop(0.62, "#18344a");
  gradient.addColorStop(1, "#edf8ff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "rgba(9, 29, 23, 0.82)";
  for (let i = -1; i < 16; i += 1) {
    const x = i * 120 + ((performance.now() * 0.01) % 120);
    const base = h * 0.68 + Math.sin(i) * 28;
    ctx.beginPath();
    ctx.moveTo(x, base - 150);
    ctx.lineTo(x - 58, base + 40);
    ctx.lineTo(x + 58, base + 40);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#f4fbff";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.76);
  ctx.quadraticCurveTo(w * 0.34, h * 0.68, w, h * 0.77);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (let i = 0; i < 80; i += 1) {
    const x = (i * 97 + performance.now() * 0.03) % w;
    const y = (i * 53 + performance.now() * 0.06) % h;
    ctx.fillRect(x, y, 2, 2);
  }
}

function loop(now) {
  const dt = Math.min(0.04, (now - lastTime) / 1000);
  lastTime = now;
  resizeCanvas();
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  if (currentScreen === "game") {
    updateGame(dt);
    drawGame(dt);
  } else {
    drawMenuScene(dt);
  }

  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  keys[event.key.toLowerCase()] = true;
  if (event.key.toLowerCase() === "e" || event.key === " ") {
    event.preventDefault();
    useTool();
  }
  if (event.key.toLowerCase() === "f") feedFire();
  if (event.key.toLowerCase() === "q") eatFood();
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

document.querySelectorAll("[data-move]").forEach((button) => {
  const direction = button.dataset.move;
  const set = (value) => {
    mobileMove[direction] = value;
  };
  button.addEventListener("pointerdown", () => set(true));
  button.addEventListener("pointerup", () => set(false));
  button.addEventListener("pointerleave", () => set(false));
});

ui.start.addEventListener("click", startGame);
ui.restart.addEventListener("click", startGame);
ui.menuButton.addEventListener("click", () => showScreen("menu"));
ui.useButton.addEventListener("click", useTool);
ui.feedButton.addEventListener("click", feedFire);

ui.bestMenu.textContent = bestScore;
window.addEventListener("resize", resizeCanvas);
setTimeout(() => showScreen("menu"), 2600);
requestAnimationFrame(loop);
