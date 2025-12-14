// Future tweaks: edit focusData to change suggested steps, titles, and durations.
const focusData = {
  Flow: [
    { title: 'Shape the problem', body: 'Sketch the boundary of the task and decide what NOT to do.', mins: 10 },
    { title: 'Prototype fast', body: 'Create a throwaway spike; prefer console logs to polish.', mins: 20 },
    { title: 'Reflect', body: 'Write one line about what feels unclear before shipping.', mins: 5 },
  ],
  Shipping: [
    { title: 'Pick the blocker', body: 'Name the one obstacle keeping this from done.', mins: 5 },
    { title: 'Ship the slice', body: 'Deliver a thin vertical path—even if it is hidden.', mins: 25 },
    { title: 'Verify', body: 'Test the one risky path and capture a quick note.', mins: 10 },
  ],
  Maintenance: [
    { title: 'Tidy edges', body: 'Remove one obsolete branch, flag, or TODO.', mins: 10 },
    { title: 'Stabilize', body: 'Add or fix a single test to guard a brittle path.', mins: 15 },
    { title: 'Document', body: 'Write two lines in the README about how to run or debug.', mins: 8 },
  ],
  Recharge: [
    { title: 'Step away', body: 'Go outside or stretch for three minutes. Really.', mins: 3 },
    { title: 'Ritual', body: 'Reset your desk: close tabs, align windows, clear downloads.', mins: 7 },
    { title: 'Micro-learn', body: 'Read a tiny article or doc page and jot one takeaway.', mins: 10 },
  ],
};

// Future tweaks: edit moodMap to change the mood-based lede text.
const moodMap = {
  Curious: 'Lean into exploration with a small, safe sandbox.',
  Restless: 'Channel the energy by shipping a visible micro-outcome.',
  Calm: 'Protect depth; avoid extra tabs and meetings.',
  Bold: 'Take a risk: try the harder path first.',
};

// DOM lookups — if you add new UI pieces, wire them here and in init().
const pinGrid = document.getElementById('pin-grid');
const planGrid = document.getElementById('plan-grid');
const focusChips = document.getElementById('focus-chips');
const moodChips = document.getElementById('mood-chips');
const energyRange = document.getElementById('energy-range');
const energyValue = document.getElementById('energy-value');
const focusValue = document.getElementById('focus-value');
const moodValue = document.getElementById('mood-value');
const intent = document.getElementById('intent');
const intentLength = document.getElementById('intent-length');
const generateBtn = document.getElementById('generate-btn');
const saveBtn = document.getElementById('save-btn');
const vibeTitle = document.getElementById('vibe-title');
const vibeTag = document.getElementById('vibe-tag');
const vibeLede = document.getElementById('vibe-lede');
const vibeEnergy = document.getElementById('vibe-energy');
const vibeFocus = document.getElementById('vibe-focus');
const vibeTime = document.getElementById('vibe-time');
const vibeMeter = document.getElementById('vibe-meter');
const planDuration = document.getElementById('plan-duration');
const clock = document.getElementById('clock');

let currentPlan = [];
let pins = [];

// Format minutes as a short label.
const formatMinutes = total => `${total} min`;

// Generate a unique id with a legacy-friendly fallback.
const safeId = () => (crypto.randomUUID ? crypto.randomUUID() : `pin-${Date.now()}-${Math.random().toString(16).slice(2)}`);

// Persist JSON to storage; ignore failures (e.g., private mode).
const safeSet = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage might be unavailable; ignore
  }
};

// Read from storage; return null when blocked.
const safeGet = key => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// Fisher-Yates shuffle to avoid biased random order.
function shuffle(list) {
  const items = [...list];
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// Update the live clock in the top bar.
function updateClock() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  clock.textContent = time;
}

// Toggle chip active state and sync its value display.
function setActiveChip(target, group, valueEl) {
  [...group.querySelectorAll('.chip')].forEach(chip => {
    chip.classList.toggle('active', chip === target);
  });
  valueEl.textContent = target.dataset.focus || target.dataset.mood;
}

// Show textarea character count.
function syncIntentCount() {
  intentLength.textContent = `${intent.value.length}/120`;
}

// Return a mood-specific prompt line.
function pickMoodText(mood) {
  return moodMap[mood] || 'Follow the smallest interesting path.';
}

// Minor hue wiggle for the meter.
function randomTilt() {
  return (Math.random() * 4 - 2).toFixed(1);
}

// Map energy to a label.
function tagForEnergy(energy) {
  if (energy > 7) return 'High tempo';
  if (energy < 4) return 'Low tempo';
  return 'Steady';
}

// Reflect energy changes in the meter and label.
function updateEnergyMeter(energy) {
  const hue = (energy - 5) * 6;
  vibeMeter.style.width = `${(energy / 10) * 100}%`;
  vibeMeter.style.filter = `hue-rotate(${hue}deg)`;
  vibeEnergy.textContent = energy;
  vibeTag.textContent = tagForEnergy(energy);
}

// Build a new plan from the current inputs; adjust multipliers here if you change pacing.
function generatePlan() {
  const energy = Number(energyRange.value);
  const focus = focusValue.textContent;
  const mood = moodValue.textContent;
  const notes = intent.value.trim();

  const base = focusData[focus] ?? focusData.Flow;
  const shuffled = shuffle(base).slice(0, 3);

  const adjusted = shuffled.map((item, idx) => {
    const tilt = focus === 'Recharge' ? 0.7 : 1;
    const multiplier = energy > 7 ? 1.1 : energy < 4 ? 0.7 : tilt;
    return { ...item, mins: Math.max(3, Math.round(item.mins * multiplier)), idx };
  });

  currentPlan = adjusted;
  vibeTitle.textContent = `${mood} + ${focus}`;
  vibeTag.textContent = tagForEnergy(energy);
  vibeLede.textContent = notes || pickMoodText(mood);
  vibeFocus.textContent = focus;
  const total = adjusted.reduce((sum, step) => sum + step.mins, 0);
  vibeTime.textContent = formatMinutes(total);
  planDuration.textContent = `~${total} min`;
  updateEnergyMeter(energy);

  renderPlan(adjusted, mood);
}

// Render plan cards into the grid; adjust layout/text here for plan display.
function renderPlan(plan, mood) {
  planGrid.innerHTML = '';
  plan.forEach(step => {
    const card = document.createElement('article');
    card.className = 'card';

    const title = document.createElement('h3');
    title.textContent = step.title;
    card.appendChild(title);

    const desc = document.createElement('p');
    desc.textContent = step.body;
    card.appendChild(desc);

    const meta = document.createElement('div');
    meta.className = 'badge';
    meta.textContent = `${step.mins} min • ${mood}`;
    card.appendChild(meta);

    planGrid.appendChild(card);
  });
}

// Capture the current plan and store it locally; swap safeSet for an API call if you add a backend.
function savePin() {
  if (!currentPlan.length) {
    saveBtn.textContent = 'Generate first';
    setTimeout(() => (saveBtn.textContent = 'Pin to stack'), 1200);
    return;
  }

  const energy = Number(energyRange.value);
  const focus = focusValue.textContent;
  const mood = moodValue.textContent;
  const notes = intent.value.trim() || pickMoodText(mood);

  const entry = {
    id: safeId(),
    energy,
    focus,
    mood,
    notes,
    total: currentPlan.reduce((sum, step) => sum + step.mins, 0),
    plan: currentPlan.map(step => ({ title: step.title, body: step.body, mins: step.mins })),
  };
  pins = [entry, ...pins].slice(0, 6);
  safeSet('pins', pins);
  renderPins();
  saveBtn.textContent = 'Pinned';
  setTimeout(() => (saveBtn.textContent = 'Pin to stack'), 900);
}

// Render pinned vibes; adjust card layout or metadata here.
function renderPins() {
  pinGrid.innerHTML = '';
  if (!pins.length) {
    pinGrid.innerHTML = '<p class="muted">Nothing pinned yet. Save a plan you like.</p>';
    return;
  }

  pins.forEach(pin => {
    const card = document.createElement('div');
    card.className = 'pin';

    const row = document.createElement('div');
    row.className = 'row';

    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = `${pin.mood} • ${pin.focus}`;

    const actions = document.createElement('div');
    actions.className = 'actions';

    const load = document.createElement('button');
    load.textContent = 'Load';
    load.className = 'mini';
    load.title = 'Load this vibe';
    load.onclick = () => applyPin(pin);

    const remove = document.createElement('button');
    remove.textContent = '×';
    remove.title = 'Remove pin';
    remove.onclick = () => removePin(pin.id);

    actions.appendChild(load);
    actions.appendChild(remove);

    row.appendChild(title);
    row.appendChild(actions);

    const note = document.createElement('p');
    note.className = 'muted small';
    note.textContent = pin.notes;

    const meta = document.createElement('div');
    meta.className = 'badge';
    meta.textContent = `${pin.energy}/10 energy • ${pin.total} min`;

    card.appendChild(row);
    card.appendChild(note);
    card.appendChild(meta);
    pinGrid.appendChild(card);
  });
}

// Remove a pin by id.
function removePin(id) {
  pins = pins.filter(p => p.id !== id);
  safeSet('pins', pins);
  renderPins();
}

// Load pins from storage at startup.
function loadPins() {
  const saved = safeGet('pins');
  if (!saved) return;
  try {
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) {
      pins = parsed;
      renderPins();
    }
  } catch {
    // ignore parse errors
  }
}

// Force a chip into active state by value.
function activateChip(group, value, valueEl) {
  const match = [...group.querySelectorAll('.chip')].find(chip => {
    return chip.dataset.focus === value || chip.dataset.mood === value;
  });
  if (match) {
    setActiveChip(match, group, valueEl);
  }
}

// Apply a pinned vibe back into the UI (and plan if present); expand if pins include new fields.
function applyPin(pin) {
  energyRange.value = pin.energy;
  energyValue.textContent = pin.energy;
  updateEnergyMeter(pin.energy);
  activateChip(focusChips, pin.focus, focusValue);
  activateChip(moodChips, pin.mood, moodValue);
  intent.value = pin.notes || '';
  syncIntentCount();

  if (Array.isArray(pin.plan) && pin.plan.length) {
    currentPlan = pin.plan;
    const total = currentPlan.reduce((sum, step) => sum + step.mins, 0);
    vibeTitle.textContent = `${pin.mood} • ${pin.focus}`;
    vibeTag.textContent = tagForEnergy(pin.energy);
    vibeLede.textContent = pin.notes;
    vibeFocus.textContent = pin.focus;
    vibeTime.textContent = formatMinutes(total);
    planDuration.textContent = `~${total} min`;
    renderPlan(currentPlan, pin.mood);
    return;
  }

  generatePlan();
}

// Attach click handler for a chip group.
function attachChipHandlers(group, valueEl) {
  group.addEventListener('click', event => {
    const target = event.target;
    if (target.classList.contains('chip')) {
      setActiveChip(target, group, valueEl);
    }
  });
}

// Boot the page with defaults, clock, and stored pins; add new startup hooks here.
function init() {
  updateClock();
  setInterval(updateClock, 1000);
  syncIntentCount();
  loadPins();
  generatePlan();
}

energyRange.addEventListener('input', () => {
  energyValue.textContent = energyRange.value;
  updateEnergyMeter(Number(energyRange.value));
});

intent.addEventListener('input', syncIntentCount);

attachChipHandlers(focusChips, focusValue);
attachChipHandlers(moodChips, moodValue);

generateBtn.addEventListener('click', () => {
  generatePlan();
});

saveBtn.addEventListener('click', savePin);

document.addEventListener('DOMContentLoaded', init);
