/* script.js */

// ===== CUSTOM CURSOR =====
const cursor = document.getElementById('cursor');
const trail = document.getElementById('cursorTrail');
let mx = 0, my = 0;

document.addEventListener('mousemove', e => {
  mx = e.clientX; my = e.clientY;
  cursor.style.left = mx + 'px';
  cursor.style.top = my + 'px';
  setTimeout(() => {
    trail.style.left = mx + 'px';
    trail.style.top = my + 'px';
  }, 80);
});

document.querySelectorAll('a, button, .project-card, .contact-card, .skill-group').forEach(el => {
  el.addEventListener('mouseenter', () => {
    cursor.style.transform = 'translate(-50%,-50%) scale(2.5)';
    trail.style.transform = 'translate(-50%,-50%) scale(0.6)';
    trail.style.borderColor = 'var(--primary)';
    trail.style.opacity = '0.7';
  });
  el.addEventListener('mouseleave', () => {
    cursor.style.transform = 'translate(-50%,-50%) scale(1)';
    trail.style.transform = 'translate(-50%,-50%) scale(1)';
    trail.style.opacity = '0.4';
  });
});

// ===== NOISE CANVAS =====
const canvas = document.getElementById('noiseCanvas');
const ctx = canvas.getContext('2d');
let noiseFrame;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function renderNoise() {
  const imageData = ctx.createImageData(canvas.width, canvas.height);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const val = Math.random() * 255;
    data[i] = val;
    data[i+1] = val;
    data[i+2] = val;
    data[i+3] = 255;
  }
  ctx.putImageData(imageData, 0, 0);
  noiseFrame = requestAnimationFrame(renderNoise);
}

resizeCanvas();
renderNoise();
window.addEventListener('resize', resizeCanvas);

// ===== SCROLL REVEAL =====
const reveals = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });

reveals.forEach(el => revealObserver.observe(el));

// ===== COUNTER ANIMATION =====
function animateCounter(el, target, duration = 1800) {
  let start = 0;
  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = Math.min((timestamp - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 4);
    el.textContent = Math.floor(ease * target);
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = target;
  };
  requestAnimationFrame(step);
}

const statNums = document.querySelectorAll('.stat-num');
const statsObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      const target = parseInt(e.target.dataset.target);
      animateCounter(e.target, target);
      statsObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.5 });

statNums.forEach(el => statsObserver.observe(el));

// ===== ACTIVE NAV ON SCROLL =====
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');

window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    if (window.scrollY >= section.offsetTop - 120) {
      current = section.getAttribute('id');
    }
  });
  navLinks.forEach(link => {
    link.style.color = link.getAttribute('href') === `#${current}` ? 'var(--primary)' : '';
  });
});


// ===== AI TERMINAL =====
const OPENROUTER_KEY = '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';
const AI_MODEL = 'openai/gpt-4o-mini-search-preview'; // free OpenRouter model

let moonData = null;

// Load data.json from the same folder
async function loadMoonData() {
  try {
    const res = await fetch('./data.json');
    if (res.ok) moonData = await res.json();
  } catch(e) {
    // data.json not found yet — will use fallback context
  }
}
loadMoonData();

function buildSystemPrompt() {
  const base = `You are Moon's personal AI assistant embedded on his portfolio website.
Moon's online handle is _mxvn_. He is a young developer and entrepreneur who builds games, AI agents, Discord bots, websites, desktop apps, automation tools, and hardware prototypes.
Key facts:
- Email: sufiyan@mxvn.dev | Discord: _mxvn_ | GitHub: mxvn-vx21 | Portfolio: mxvn.dev
- Projects: Knight (Discord bot), JJK Ascension (RPG bot), Cognify (trivia game bot), ManageX (shop bot), HOM Agent (AI agent for homautomation.com), Chaos Core (3D FPS), Quotation Maker app, RFID/Arduino barrier systems
- Community: Knight's Armour gaming community at knightsamour.netlify.app
- Skills: JavaScript, TypeScript, Python, HTML, CSS, Web Dev, AI Dev, API Integration, Arduino, UI/UX
- Stats: 37+ projects, 8+ years building, 7+ bots, 3+ AI agents, 5+ websites
Answer in a friendly, concise, terminal-style tone. Keep answers under 150 words unless asked for detail. Do NOT make up anything not in this context or the provided data.`;
  if (moonData) {
    return base + `\n\nAdditional data about Moon:\n${JSON.stringify(moonData, null, 2)}`;
  }
  return base;
}

const termBody = document.getElementById('termBody');
const termInput = document.getElementById('termInput');
const termSend = document.getElementById('termSend');
const termHistory = document.getElementById('termHistory');
const termClear = document.getElementById('termClear');

function scrollTerm() {
  termBody.scrollTop = termBody.scrollHeight;
}

function appendUserLine(query) {
  const row = document.createElement('div');
  row.className = 'term-line';
  row.innerHTML = `<span class="term-prompt">visitor@mxvn ~</span><span class="term-dollar">$</span><span class="term-cmd">${escHtml(query)}</span>`;
  termHistory.appendChild(row);
}

function appendLoading() {
  const div = document.createElement('div');
  div.className = 'term-loading';
  div.id = 'termLoader';
  div.innerHTML = `moon-ai thinking<span class="ld">.</span><span class="ld">.</span><span class="ld">.</span>`;
  termHistory.appendChild(div);
  scrollTerm();
  return div;
}

function removeLoading() {
  const el = document.getElementById('termLoader');
  if (el) el.remove();
}

function appendAIResponse(text) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="term-ai-label">// moon-ai</div><div class="term-ai-output"></div>`;
  termHistory.appendChild(wrap);
  const output = wrap.querySelector('.term-ai-output');

  // Typewriter effect
  let i = 0;
  const cursor = document.createElement('span');
  cursor.className = 'typing-cursor';
  output.appendChild(cursor);

  const interval = setInterval(() => {
    if (i < text.length) {
      output.insertBefore(document.createTextNode(text[i]), cursor);
      i++;
      scrollTerm();
    } else {
      clearInterval(interval);
      cursor.remove();
    }
  }, 12);
}

function appendError(msg) {
  const div = document.createElement('div');
  div.className = 'term-output';
  div.style.color = '#ff5f57';
  div.textContent = `Error: ${msg}`;
  termHistory.appendChild(div);
  scrollTerm();
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

async function askAI(query) {
  termSend.disabled = true;
  termInput.disabled = true;
  appendUserLine(query);
  const loader = appendLoading();

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_KEY}`,
        'HTTP-Referer': 'https://mxvn.dev',
        'X-Title': "Moon's Portfolio"
      },
      body: JSON.stringify({
        model: AI_MODEL,
        max_tokens: 300,
        messages: [
          { role: 'system', content: buildSystemPrompt() },
          { role: 'user', content: query }
        ]
      })
    });

    const data = await res.json();
    removeLoading();

    if (data.error) {
      appendError(data.error.message || 'API returned an error.');
    } else {
      const reply = data.choices?.[0]?.message?.content?.trim() || 'No response received.';
      appendAIResponse(reply);
    }
  } catch(e) {
    removeLoading();
    appendError('Could not reach AI. Check your connection.');
  }

  termSend.disabled = false;
  termInput.disabled = false;
  termInput.focus();
  scrollTerm();
}

function submitQuery() {
  const q = termInput.value.trim();
  if (!q) return;
  termInput.value = '';
  askAI(q);
}

termSend.addEventListener('click', submitQuery);
termInput.addEventListener('keydown', e => { if (e.key === 'Enter') submitQuery(); });

// Suggestion buttons
document.querySelectorAll('.sugg-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    termInput.value = btn.dataset.q;
    termInput.focus();
    submitQuery();
  });
});

// Clear terminal
termClear.addEventListener('click', () => {
  termHistory.innerHTML = '';
});

document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// ===== NAV SCROLL STYLE =====
window.addEventListener('scroll', () => {
  const nav = document.querySelector('nav');
  if (window.scrollY > 30) {
    nav.style.background = 'rgba(5,10,16,0.95)';
  } else {
    nav.style.background = 'rgba(5,10,16,0.75)';
  }
});
