/* Final interactive logic:
   - Realistic fireworks canvas
   - Light It Up: ignites both phuljhadis, continuous spark generation, music
   - Lantern wishes spawn & reveal on click (emoji trails)
   - Memories grid present with 6 images (place images/photo1..6.jpg)
   - Fireworks & Fun buttons trigger screen fireworks
   - Typing final note
   - Careful bounds/clamping to avoid overflow
*/

/* -------------------------
   Utilities
   ------------------------- */
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* -------------------------
   Canvas (fireworks + particles)
   ------------------------- */
const canvas = document.getElementById("bgCanvas");
const ctx = canvas.getContext("2d");
let W = (canvas.width = innerWidth);
let H = (canvas.height = innerHeight);
window.addEventListener("resize", () => {
  W = canvas.width = innerWidth;
  H = canvas.height = innerHeight;
});

// particles array for fireworks & sparks
let particles = [];

function makeParticle(x, y, vx, vy, size, color, life) {
  particles.push({ x, y, vx, vy, size, color, life, age: 0 });
}

function burstFireworks(x, y, hue, count = 60) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const speed = rand(0.6, 5.2);
    makeParticle(
      x,
      y,
      Math.cos(ang) * speed,
      Math.sin(ang) * speed - rand(0, 1.6),
      rand(1.2, 3.6),
      `hsl(${hue + rand(-30, 30)},88%,${rand(50, 65)}%)`,
      rand(50, 120)
    );
  }
}

function spawnSpark(x, y, color) {
  makeParticle(
    x,
    y,
    rand(-0.6, 0.6),
    rand(-2.4, -0.6),
    rand(0.8, 2.2),
    color,
    rand(18, 44)
  );
}

// animation loop
let last = performance.now();
function animate(now) {
  const dt = (now - last) * 0.06;
  last = now;
  // semi-transparent fill for trails
  ctx.fillStyle = "rgba(3,2,12,0.18)";
  ctx.fillRect(0, 0, W, H);

  // draw starfield faintly (few static dots)
  // (optional: could animate; kept subtle)
  // update & draw particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.vy += 0.002 * dt;
    p.vx *= 0.998;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const alpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.beginPath();
    ctx.fillStyle = p.color;
    ctx.globalAlpha = alpha;
    ctx.arc(p.x, p.y, Math.max(0.4, p.size * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (p.age >= p.life) particles.splice(i, 1);
  }

  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

/* -------------------------
   Light It Up: sparklers on characters
   ------------------------- */
let lit = false;
const lightBtn = document.getElementById("lightBtn");
const lightText = document.getElementById("lightText");
const music = document.getElementById("bgMusic");

function getSvgPoint(svgEl, x, y) {
  try {
    const pt = svgEl.createSVGPoint();
    pt.x = x;
    pt.y = y;
    const screen = pt.matrixTransform(svgEl.getScreenCTM());
    return { x: screen.x, y: screen.y };
  } catch (e) {
    return { x: 0, y: 0 };
  }
}

function ignite() {
  if (lit) return;
  lit = true;
  lightBtn.textContent = "Lit 🔥";
  lightBtn.setAttribute("aria-pressed", "true");
  lightText.textContent = "Sparklers lit — our festival begins!";
  // start music (user gesture allowed since user clicked)
  music.volume = 0.28;
  music.play().catch(() => {
    /* ignore */
  });

  // continuous sparks from both sparkler anchor points
  const womanSvg = document.querySelector(".woman svg");
  const manSvg = document.querySelector(".man svg");
  const womanAnchor = { x: 142, y: 118 }; // same coords used in SVG
  const manAnchor = { x: 18, y: 118 };

  // create a repeating interval to spawn sparks
  const interval = setInterval(() => {
    if (!lit) {
      clearInterval(interval);
      return;
    }
    const wp = getSvgPoint(womanSvg, womanAnchor.x, womanAnchor.y);
    const mp = getSvgPoint(manSvg, manAnchor.x, manAnchor.y);

    // some sparks each tick
    for (let i = 0; i < 6; i++) {
      spawnSpark(
        wp.x + rand(-6, 6),
        wp.y + rand(-6, 6),
        `hsl(${rand(30, 60)},90%,60%)`
      );
      spawnSpark(
        mp.x + rand(-6, 6),
        mp.y + rand(-6, 6),
        `hsl(${rand(30, 60)},90%,60%)`
      );
    }
    // occasional small bursts above sparklers
    if (Math.random() < 0.22)
      burstFireworks(
        wp.x + rand(-30, 30),
        wp.y - rand(30, 6),
        rand(30, 80),
        28
      );
    if (Math.random() < 0.22)
      burstFireworks(
        mp.x + rand(-30, 30),
        mp.y - rand(30, 6),
        rand(30, 80),
        28
      );
  }, 110);

  // a few immediate bigger fireworks
  setTimeout(() => burstFireworks(W * 0.5, H * 0.2, rand(30, 60), 100), 400);
  setTimeout(() => burstFireworks(W * 0.35, H * 0.15, rand(120, 240), 80), 700);
  setTimeout(() => burstFireworks(W * 0.65, H * 0.12, rand(300, 20), 80), 1000);
}

lightBtn.addEventListener("click", ignite);

/* -------------------------
   Lantern wishes: spawn & reveal
   ------------------------- */
const lanternArea = document.getElementById("lanternArea");
const lanternTexts = [
  "Distance won't stop us✨",
  "I am proud of my kuchu pucchu baby 🪔",
  "💞 You are my brightest diya.",
  "You'll do everything you want my love🍬",
  "Keep shining and brooming🌟",
  "💌 I miss you more than words",
];

function spawnLantern(text, delay = 0) {
  const el = document.createElement("div");
  el.className = "lantern";
  el.innerHTML = `<small>Tap to reveal</small>`;
  lanternArea.appendChild(el);

  const left = rand(4, 42);
  el.style.left = left + "%";
  el.style.bottom = "-80px";

  const duration = rand(9000, 16000);
  const start = performance.now() + delay;
  const sway = rand(8, 24);

  (function animate(now) {
    const t = now - start;
    if (t < 0) {
      requestAnimationFrame(animate);
      return;
    }
    const prog = Math.min(1, t / duration);
    const bottomPx = -80 + prog * (window.innerHeight * 0.9 + 160);
    el.style.bottom = bottomPx + "px";
    el.style.transform = `translateX(${Math.sin(prog * 6 + left) * sway}px)`;
    if (prog < 1) requestAnimationFrame(animate);
    else el.remove();
  })(performance.now());

  let revealed = false;
  el.addEventListener("click", () => {
    if (revealed) return;
    revealed = true;
    el.classList.add("revealed");
    el.innerHTML = `<small>${text}</small>`;
    // emoji trail
    createEmojiTrail(
      el.getBoundingClientRect().left + el.offsetWidth / 2,
      el.getBoundingClientRect().top + el.offsetHeight / 2
    );
  });
}

// spawn a few initially & periodically
for (let i = 0; i < 6; i++) spawnLantern(lanternTexts[i], i * 540);
setInterval(
  () => spawnLantern(lanternTexts[Math.floor(rand(0, lanternTexts.length))], 0),
  4200
);

function createEmojiTrail(x, y) {
  const emojis = ["✨", "💖", "🪔", "🌟", "💌", "🎇"];
  for (let i = 0; i < 8; i++) {
    const span = document.createElement("div");
    span.className = "emoji-float";
    span.textContent = emojis[Math.floor(rand(0, emojis.length))];
    document.body.appendChild(span);
    span.style.left = x + rand(-18, 18) + "px";
    span.style.top = y + rand(-8, 8) + "px";
    const life = 1100 + rand(200, 900);
    const start = performance.now();
    (function step(now) {
      const t = now - start;
      const p = t / life;
      span.style.transform = `translateY(${-p * 140}px) scale(${
        1 - p * 0.12
      }) rotate(${p * 80}deg)`;
      span.style.opacity = String(Math.max(0, 1 - p));
      if (t < life) requestAnimationFrame(step);
      else span.remove();
    })(performance.now());
  }
}

/* -------------------------
   Fireworks & Fun buttons (explicit bursts)
   ------------------------- */
document.querySelectorAll(".fw-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const hue = Number(btn.dataset.hue) || rand(0, 360);
    // multiple bursts across top area
    for (let i = 0; i < 5; i++) {
      const x = rand(80, W - 80);
      const y = rand(40, H * 0.25);
      setTimeout(
        () => burstFireworks(x, y, hue, 60 + Math.floor(rand(0, 40))),
        i * 120
      );
    }
    showFwToast("Boom! That's my love bursting for you 💥");
  });
});

let fwTimer = null;
const fwToastEl = document.getElementById("fwToast");
function showFwToast(msg) {
  fwToastEl.textContent = msg;
  fwToastEl.style.opacity = "1";
  clearTimeout(fwTimer);
  fwTimer = setTimeout(() => {
    fwToastEl.style.opacity = "0";
  }, 1800);
}

/* -------------------------
   Typing final note
   ------------------------- */
const typedNoteEl = document.getElementById("typedNote");
const finalText = [
  "My dearest,",
  "Happy Diwali my shining star ♥ May this diwali brings you more and more joy and you get more and more happiness bachcha ♥ We may not be together right now but I'm forever in your heart and protecting you hai ki nhi love ♥ Our first Diwali celebrating baby and I pinky promise we'll celebrate next Diwali next to each other ♥ you deserve all the good things cute things beautifull things sb kuch that makes you happy ♥ Thank you for loving and I'm forever gratedful for you babyyyyy ♥ I hope you'll love the little surprise my baby ♥ Happy Diwali Bachchaaaa ♥ You also deserved to celebrate Diwali too bachcha and ghar jake lights lagte thik h ♥ Happy Diwali My Love ♥",
  "I love you baby ✨",
].join("\n");

function typeWriter(text, el, speed = 18) {
  el.textContent = "";
  let i = 0;
  (function step() {
    if (i < text.length) {
      el.textContent += text[i];
      i++;
      setTimeout(step, speed + Math.random() * 18);
    }
  })();
}
typeWriter(finalText, typedNoteEl);

/* -------------------------
   Accessibility & small UX
   ------------------------- */
document.querySelectorAll("button").forEach((b) => {
  b.addEventListener(
    "focus",
    () => (b.style.outline = "3px solid rgba(255,210,90,0.12)")
  );
  b.addEventListener("blur", () => (b.style.outline = "none"));
});

/* -------------------------
   Prevent text selection on interactive elements
   ------------------------- */
document
  .querySelectorAll(".btn, .fw-btn, .lantern")
  .forEach((el) => (el.style.userSelect = "none"));

/* -------------------------
   Safety: Ensure images exist — graceful fallback
   ------------------------- */
document.querySelectorAll(".mem img").forEach((img) => {
  img.addEventListener("error", () => {
    img.src =
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="100%" height="100%" fill="%230c0820"/><text x="50%" y="50%" fill="%23fff" font-family="Arial" font-size="20" text-anchor="middle">Place your image in images/ folder as photo1.jpg ... photo6.jpg</text></svg>';
  });
});
