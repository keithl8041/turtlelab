import { parseDisplayCode, explainProgram } from './turtle-program-client.js';
import { clearSurface, createTurtle, drawPlan, runTurtleCommand } from './turtle-renderer.js';
import { EXAMPLES } from './examples.mjs';

// Idea chips for AI mode. They deliberately differ from the ready-made EXAMPLES so the two sections complement each other.
const AI_IDEA_PROMPTS = [
  'draw a dragon flying over a castle',
  'draw a city skyline at night',
  'draw a ladybird on a leaf'
];

const MIN_SPEED = 1;
const MAX_SPEED = 10;
const DEFAULT_SPEED = 4;
const MAX_TURN_DURATION_MS = 120;
const PROJECT_DRAFT_KEY = 'turtleflow.project';
const PROJECT_HISTORY_KEY = 'turtleflow.projects';
const MAX_SAVED_PROJECTS = 20;
const PROVIDER_BASE_URLS = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
  custom: ''
};
const PROVIDER_TOKEN_URLS = {
  openai: 'https://platform.openai.com/settings/organization/api-keys',
  anthropic: 'https://console.anthropic.com/settings/keys',
  gemini: 'https://aistudio.google.com/app/apikey',
  custom: ''
};
const AI_REVIEW_HINT = 'Suggest → Review → Edit: let the AI guess, then fix the code.';
const EXAMPLES_REVIEW_HINT = 'Pick → Read → Change: start from a ready-made drawing, then change the code to make it yours.';
const EXAMPLE_THUMBNAIL_WIDTH = 320;
const EXAMPLE_THUMBNAIL_HEIGHT = 240;
// Ready-made drawings shown on the intro page so visitors can start with one click.
const SHOWCASE_EXAMPLE_IDS = ['turtle', 'rocket', 'rainbow-rosette', 'cat-face'];

const skipLink = document.querySelector('#skip-link');
const introPage = document.querySelector('#intro-page');
const introShowcaseGrid = document.querySelector('#intro-showcase-grid');
const introStartButton = document.querySelector('#intro-start-button');
const studio = document.querySelector('#studio');
const canvasPanel = document.querySelector('.canvas-panel');
const promptModal = document.querySelector('#prompt-modal');
const tokenModal = document.querySelector('#token-modal');
const openTokenModalButton = document.querySelector('#open-token-modal-button');
const closeTokenModalButton = document.querySelector('#close-token-modal-button');
const tokenForm = document.querySelector('#token-form');
const tokenStepLabel = document.querySelector('#token-step-label');
const tokenStepTitle = document.querySelector('#token-step-title');
const tokenStepIndicator1 = document.querySelector('#token-step-indicator-1');
const tokenStepIndicator2 = document.querySelector('#token-step-indicator-2');
const tokenStep1 = document.querySelector('#token-step-1');
const tokenStep2 = document.querySelector('#token-step-2');
const tokenNextButton = document.querySelector('#token-next-button');
const tokenBackButton = document.querySelector('#token-back-button');
const tokenProvider = document.querySelector('#token-provider');
const tokenProviderNames = document.querySelectorAll('[data-provider-name]');
const keyLifetimeLabels = document.querySelectorAll('[data-key-lifetime]');
const tokenInput = document.querySelector('#token-input');
const tokenModelField = document.querySelector('#token-model-field');
const tokenModel = document.querySelector('#token-model');
const tokenBaseUrlField = document.querySelector('#token-base-url-field');
const tokenBaseUrl = document.querySelector('#token-base-url');
const getTokenLink = document.querySelector('#get-token-link');
const tokenStatus = document.querySelector('#token-status');
const skipSplashButton = document.querySelector('#skip-splash-button');
const aiConnectionBadge = document.querySelector('#ai-connection-badge');
const logoutButton = document.querySelector('#logout-button');
const openPromptButton = document.querySelector('#open-prompt-button');
const closePromptButton = document.querySelector('#close-prompt-button');
const promptForm = document.querySelector('#prompt-form');
const promptInput = document.querySelector('#prompt-input');
const generateButton = document.querySelector('#generate-button');
const loadingText = document.querySelector('#loading-text');
const chipList = document.querySelector('#chip-list');
const examplesGrid = document.querySelector('#examples-grid');
const examplesSetupAiButton = document.querySelector('#examples-setup-ai-button');

const canvas = document.querySelector('#turtle-canvas');
const replayButton = document.querySelector('#replay-button');
const clearButton = document.querySelector('#clear-button');
const animateToggle = document.querySelector('#animate-toggle');

const codeEditor = document.querySelector('#code-editor');
const codeHighlight = document.querySelector('#code-highlight');
const runButton = document.querySelector('#run-button');
const restoreButton = document.querySelector('#restore-button');
const copyButton = document.querySelector('#copy-button');
const saveProjectButton = document.querySelector('#save-project-button');
const shareButton = document.querySelector('#share-button');
const codeError = document.querySelector('#code-error');
const helpButton = document.querySelector('#help-button');
const helpModal = document.querySelector('#help-modal');
const closeHelpButton = document.querySelector('#close-help-button');

const transparencyNote = document.querySelector('#transparency-note');
const sessionNotice = document.querySelector('#session-notice');
const aiOverview = document.querySelector('#ai-overview');
const reviewHint = document.querySelector('#review-hint');
const warningsList = document.querySelector('#warnings-list');
const suggestionsList = document.querySelector('#suggestions-list');
const savedProjects = document.querySelector('#saved-projects');

const explainTabButton = document.querySelector('#explain-tab-button');
const savedTabButton = document.querySelector('#saved-tab-button');
const debugTabButton = document.querySelector('#debug-tab-button');
const communityTabButton = document.querySelector('#community-tab-button');
const explainTabContent = document.querySelector('#explain-tab-content');
const savedTabContent = document.querySelector('#saved-tab-content');
const debugTabContent = document.querySelector('#debug-tab-content');
const communityTabContent = document.querySelector('#community-tab-content');
const tabList = document.querySelector('[role="tablist"]');
const explainLoading = document.querySelector('#explain-loading');
const explainError = document.querySelector('#explain-error');
const explainErrorMessage = document.querySelector('#explain-error-message');
const explainRetryButton = document.querySelector('#explain-retry-button');
const explainResult = document.querySelector('#explain-result');
const explainTitleEl = document.querySelector('#explain-title');
const explainDescriptionEl = document.querySelector('#explain-description');
const suggestionsSection = document.querySelector('#suggestions-section');
const debugLog = document.querySelector('#debug-log');
const clearDebugButton = document.querySelector('#clear-debug-button');
const communitySubmitForm = document.querySelector('#community-submit-form');
const communityName = document.querySelector('#community-name');
const communityEmail = document.querySelector('#community-email');
const communitySubmitStatus = document.querySelector('#community-submit-status');
const communityGalleryList = document.querySelector('#community-gallery-list');
const communityRefreshButton = document.querySelector('#community-refresh-button');
const COMMUNITY_GALLERY_PAGE_SIZE = 9;
const TOAST_DURATION_MS = 2600;

const ctx = canvas.getContext('2d');
const mainSurface = { ctx, width: canvas.width, height: canvas.height };
const spriteCanvas = document.querySelector('#turtle-sprite-canvas');
const spCtx = spriteCanvas.getContext('2d');
const CLIENT_SESSION_ID = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
  ? crypto.randomUUID()
  : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const state = {
  aiCode: '',
  currentCode: '',
  currentProgram: null,
  currentPlan: [],
  animationTimer: null,
  animationRaf: null,
  isGenerating: false,
  typingAnimation: null,
  lintTimer: null,
  lintErrorLines: new Set(),
  activeExecutionLine: null,
  tokenModalStep: 1,
  aiAvailable: false,
  hasSeenSessionToken: false,
  lastSessionTokenProvider: null,
  sessionTokenTtlMs: 6 * 60 * 60 * 1000,
  serverFallbackAvailable: false,
  communityGalleryItems: [],
  communityGalleryPage: 0
};

let toastViewport = null;

function addDebugLogEntry(message, type = 'info', data = null) {
  if (debugLog.querySelector('.debug-empty')) {
    debugLog.innerHTML = '';
  }

  const entry = document.createElement('div');
  entry.className = `debug-log-entry ${type}`;

  const timestamp = document.createElement('span');
  timestamp.className = 'debug-timestamp';
  timestamp.textContent = new Date().toLocaleTimeString();
  entry.append(timestamp);

  const content = document.createElement('div');
  content.textContent = message;
  entry.append(content);

  if (data) {
    const dataDiv = document.createElement('pre');
    dataDiv.className = 'debug-data';
    dataDiv.textContent = JSON.stringify(data, null, 2);
    entry.append(dataDiv);
  }

  debugLog.append(entry);
  debugLog.scrollTop = debugLog.scrollHeight;
}

function ensureToastViewport() {
  if (toastViewport && document.body.contains(toastViewport)) {
    return toastViewport;
  }

  const existing = document.querySelector('#toast-viewport');
  if (existing instanceof HTMLElement) {
    toastViewport = existing;
    return toastViewport;
  }

  const viewport = document.createElement('div');
  viewport.id = 'toast-viewport';
  viewport.className = 'toast-viewport';
  viewport.setAttribute('aria-live', 'polite');
  viewport.setAttribute('aria-atomic', 'false');
  document.body.append(viewport);
  toastViewport = viewport;
  return toastViewport;
}

function showToast(message, { type = 'success', duration = TOAST_DURATION_MS } = {}) {
  if (!message) {
    return;
  }

  const viewport = ensureToastViewport();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  viewport.append(toast);

  requestAnimationFrame(() => {
    toast.classList.add('is-visible');
  });

  const removeToast = () => {
    toast.classList.remove('is-visible');
    toast.addEventListener('transitionend', () => {
      toast.remove();
    }, { once: true });
    setTimeout(() => {
      if (toast.isConnected) {
        toast.remove();
      }
    }, 220);
  };

  setTimeout(removeToast, duration);
}

function clearDebugLog() {
  debugLog.innerHTML = '<p class="debug-empty">AI debug log will appear here as requests are made.</p>';
}

function showExplainLoading() {
  explainLoading.hidden = false;
  explainError.hidden = true;
  explainResult.hidden = true;
}

async function showExplainResult({ title, description, explanation, note, reviewHintText, warnings, suggestions }) {
  explainLoading.hidden = true;
  explainError.hidden = true;
  explainResult.hidden = false;
  transparencyNote.textContent = note || '';
  reviewHint.textContent = reviewHintText || defaultReviewHint();
  setWarnings(warnings || []);
  setSuggestions(suggestions || []);

  // Animate text typing sequentially
  await animateTextTyping(explainTitleEl, title || '', 25);
  await animateTextTyping(explainDescriptionEl, description || '', 15);
  await animateTextTyping(aiOverview, explanation || '', 8);

    // Hide empty elements
    updateElementVisibility(transparencyNote);
    updateElementVisibility(explainTitleEl);
    updateElementVisibility(explainDescriptionEl);
    updateElementVisibility(aiOverview);
}

function showExplainError(message) {
  explainLoading.hidden = true;
  explainError.hidden = false;
  explainResult.hidden = true;
  explainErrorMessage.textContent = message;
}

function cancelTypingAnimation() {
  if (state.typingAnimation) {
    clearTimeout(state.typingAnimation);
    state.typingAnimation = null;
  }
}

function animateTextTyping(element, text, speed = 30) {
  return new Promise((resolve) => {
    element.textContent = '';
    let charIndex = 0;

    const type = () => {
      if (charIndex < text.length) {
        element.textContent += text[charIndex];
        charIndex += 1;
        state.typingAnimation = setTimeout(type, speed);
      } else {
        state.typingAnimation = null;
        resolve();
      }
    };

    type();
  });
}

  function updateElementVisibility(element) {
    const hasContent = element.textContent?.trim().length > 0;
    element.hidden = !hasContent;
  }

function switchToTab(tabName) {
  const allButtons = [explainTabButton, savedTabButton, debugTabButton, communityTabButton];
  const allContents = [explainTabContent, savedTabContent, debugTabContent, communityTabContent];

  for (const btn of allButtons) {
    btn.classList.remove('active');
    btn.setAttribute('aria-selected', 'false');
    btn.tabIndex = -1;
  }
  for (const content of allContents) {
    content.classList.remove('active');
  }

  const tabMap = {
    explain: { button: explainTabButton, content: explainTabContent },
    saved: { button: savedTabButton, content: savedTabContent },
    debug: { button: debugTabButton, content: debugTabContent },
    community: { button: communityTabButton, content: communityTabContent }
  };

  const tab = tabMap[tabName];
  if (tab) {
    tab.button.classList.add('active');
    tab.button.setAttribute('aria-selected', 'true');
    tab.button.tabIndex = 0;
    tab.content.classList.add('active');
  }
}

// Arrow/Home/End keys move between tabs (WAI-ARIA tabs pattern). The tab's own click handler does the switching.
function handleTabListKeydown(event) {
  const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!keys.includes(event.key)) {
    return;
  }

  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]')).filter((tab) => tab.offsetParent !== null);
  const currentIndex = tabs.indexOf(document.activeElement);
  if (currentIndex === -1) {
    return;
  }

  event.preventDefault();
  let nextIndex = currentIndex;
  if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
  if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
  if (event.key === 'Home') nextIndex = 0;
  if (event.key === 'End') nextIndex = tabs.length - 1;
  tabs[nextIndex].focus();
  tabs[nextIndex].click();
}

function createCorrelationId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeErrorMessage(error) {
  if (!error) {
    return 'Unknown error';
  }
  return String(error.message || error).slice(0, 200);
}

function emitClientTelemetry(eventName, properties = {}, measurements = {}) {
  const payload = {
    eventName,
    properties: {
      ...properties,
      clientSessionId: CLIENT_SESSION_ID,
      page: 'turtleflow'
    },
    measurements
  };

  fetch('/api/telemetry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true
  }).catch(() => {
    // Telemetry should never break user flows.
  });
}

async function apiFetch(path, options = {}, telemetryMeta = {}) {
  const startedAt = performance.now();
  const correlationId = createCorrelationId();
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    ...(options.headers || {}),
    'X-Correlation-Id': correlationId
  };

  // Log the request
  const requestInfo = {
    correlationId,
    path,
    method,
    headers: headers
  };
  
  if (options.body) {
    try {
      requestInfo.body = JSON.parse(options.body);
    } catch {
      requestInfo.body = options.body;
    }
  }

  addDebugLogEntry(`${method} ${path}`, 'request', requestInfo);

  try {
    const response = await fetch(path, {
      ...options,
      headers
    });

    const durationMs = performance.now() - startedAt;

    // Log the response
    const responseClone = response.clone();
    let responseBody = null;
    try {
      responseBody = await responseClone.json();
    } catch {
      responseBody = await responseClone.text();
    }

    const responseInfo = {
      status: response.status,
      statusText: response.statusText,
      correlationId,
      durationMs: durationMs.toFixed(2)
    };

    if (responseBody) {
      responseInfo.body = responseBody;
    }

    addDebugLogEntry(`Response: ${response.status} ${response.statusText}`, 
      response.ok ? 'response' : 'error', 
      responseInfo);

    emitClientTelemetry('client_api_call', {
      correlationId,
      path,
      method,
      ok: String(response.ok),
      statusCode: String(response.status),
      flow: telemetryMeta.flow || 'general'
    }, {
      durationMs: Number(durationMs.toFixed(2))
    });

    return response;
  } catch (error) {
    const durationMs = performance.now() - startedAt;
    addDebugLogEntry(`Error: ${normalizeErrorMessage(error)}`, 'error', {
      correlationId,
      message: error.message,
      durationMs: durationMs.toFixed(2)
    });

    emitClientTelemetry('client_api_exception', {
      correlationId,
      path,
      method,
      flow: telemetryMeta.flow || 'general',
      message: normalizeErrorMessage(error)
    }, {
      durationMs: Number(durationMs.toFixed(2))
    });
    throw error;
  }
}

function setGeneratingUi(isGenerating) {
  state.isGenerating = isGenerating;
  generateButton.disabled = isGenerating;
  generateButton.setAttribute('aria-disabled', String(isGenerating));
  generateButton.classList.toggle('is-busy', isGenerating);

  loadingText.classList.toggle('is-active', isGenerating);
  loadingText.textContent = isGenerating ? 'Generating turtle code...' : '';
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function syncHighlight() {
  const lines = codeEditor.value.split('\n');
  const activeLine = normalizeLineNumber(state.activeExecutionLine, lines.length);
  const html = lines.map((line, index) => {
    const lineNumber = index + 1;
    const escapedLine = escapeHtml(line);
    const isErrorLine = state.lintErrorLines.has(lineNumber);
    const isActiveLine = activeLine === lineNumber;

    const classes = ['code-line'];
    if (isActiveLine) {
      classes.push('code-active-line');
    } else if (isErrorLine) {
      classes.push('code-error-line');
    }

    const content = /^\s*#/.test(line)
      ? `<span class="code-comment">${escapedLine}</span>`
      : escapedLine;

    return `<span class="${classes.join(' ')}">${content || ' '}</span>`;
  }).join('');
  codeHighlight.innerHTML = html;
}

codeEditor.addEventListener('input', () => {
  clearLintErrors();
  syncHighlight();
  scheduleInlineLint();
});
codeEditor.addEventListener('scroll', () => {
  codeHighlight.scrollTop = codeEditor.scrollTop;
  codeHighlight.scrollLeft = codeEditor.scrollLeft;
});

function clearLintErrors() {
  state.lintErrorLines.clear();
  codeError.textContent = '';
}

function showLintError(error, { reveal = true } = {}) {
  const lines = codeEditor.value.split('\n');
  const normalizedLine = normalizeLineNumber(error.line, lines.length);
  state.lintErrorLines.clear();
  if (normalizedLine) {
    state.lintErrorLines.add(normalizedLine);
  }
  syncHighlight();

  const prefix = normalizedLine ? `Line ${normalizedLine}: ` : '';
  codeError.textContent = `🐢 Oops! ${prefix}${error.message}`;

  if (normalizedLine && reveal) {
    highlightLine(normalizedLine);
  }
}

function scheduleInlineLint() {
  if (state.lintTimer) {
    clearTimeout(state.lintTimer);
  }

  state.lintTimer = setTimeout(() => {
    state.lintTimer = null;

    if (!codeEditor.value.trim()) {
      clearLintErrors();
      syncHighlight();
      return;
    }

    const result = parseDisplayCode(codeEditor.value);
    if (!result.valid) {
      const firstError = result.errors?.[0] || { message: 'That code has a small mistake.' };
      showLintError(firstError, { reveal: false });
      return;
    }

    clearLintErrors();
    syncHighlight();
  }, 180);
}

function getSavedHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PROJECT_HISTORY_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setSavedHistory(projects) {
  localStorage.setItem(PROJECT_HISTORY_KEY, JSON.stringify(projects.slice(0, MAX_SAVED_PROJECTS)));
}

function saveDraftProject() {
  const project = {
    prompt: promptInput.value,
    code: codeEditor.value,
    aiCode: state.aiCode,
    explainTitle: explainTitleEl.textContent,
    explainDescription: explainDescriptionEl.textContent,
    aiOverview: aiOverview.textContent,
    transparencyNote: transparencyNote.textContent,
    reviewHint: reviewHint.textContent,
    warnings: Array.from(warningsList.children).map((item) => item.textContent),
    suggestions: Array.from(suggestionsList.children).map((item) => item.textContent)
  };

  localStorage.setItem(PROJECT_DRAFT_KEY, JSON.stringify(project));
}

function setWarnings(warnings) {
  warningsList.innerHTML = '';
  for (const warning of warnings || []) {
    const item = document.createElement('li');
    item.textContent = warning;
    warningsList.append(item);
  }

  updateElementVisibility(warningsList);
}

function setSuggestions(suggestions) {
  suggestionsList.innerHTML = '';
  suggestionsSection.hidden = !suggestions || suggestions.length === 0;
  for (const suggestion of suggestions || []) {
    const item = document.createElement('li');
    item.textContent = suggestion;
    suggestionsList.append(item);
  }
}

function applySavedProject(project) {
  cancelTypingAnimation();
  promptInput.value = project.prompt || '';
  codeEditor.value = project.code || '';
  state.aiCode = project.aiCode || project.code || '';
  explainTitleEl.textContent = project.explainTitle || '';
  explainDescriptionEl.textContent = project.explainDescription || '';
  aiOverview.textContent = project.aiOverview || '';
  transparencyNote.textContent = project.transparencyNote || '';
  reviewHint.textContent = project.reviewHint || defaultReviewHint();
  setWarnings(project.warnings || []);
  setSuggestions(project.suggestions || []);
  explainLoading.hidden = true;
  explainError.hidden = true;
  explainResult.hidden = false;
  syncHighlight();

  // Hide empty elements
  updateElementVisibility(transparencyNote);
  updateElementVisibility(explainTitleEl);
  updateElementVisibility(explainDescriptionEl);
  updateElementVisibility(aiOverview);
}

function loadDraftProject() {
  const raw = localStorage.getItem(PROJECT_DRAFT_KEY);
  if (!raw) {
    return;
  }

  try {
    applySavedProject(JSON.parse(raw));
  } catch {
    localStorage.removeItem(PROJECT_DRAFT_KEY);
  }
}

function renderSavedProjects() {
  savedProjects.innerHTML = '';
  const projects = getSavedHistory();

  if (projects.length === 0) {
    const empty = document.createElement('span');
    empty.className = 'panel-subtitle';
    empty.textContent = 'No saved drawings yet.';
    savedProjects.append(empty);
    return;
  }

  for (const project of projects) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'saved-project-button';
    const title = project.name || project.prompt || 'Saved drawing';
    button.textContent = title.length > 40 ? `${title.slice(0, 37)}...` : title;
    button.addEventListener('click', () => {
      applySavedProject(project);
      runEditedCode();
    });
    savedProjects.append(button);
  }
}

function saveToHistory() {
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const name = promptInput.value.trim() || `Drawing ${timestamp}`;
  const entryId = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const entry = {
    id: entryId,
    name,
    prompt: promptInput.value,
    code: codeEditor.value,
    aiCode: state.aiCode,
    explainTitle: explainTitleEl.textContent,
    explainDescription: explainDescriptionEl.textContent,
    aiOverview: aiOverview.textContent,
    transparencyNote: transparencyNote.textContent,
    reviewHint: reviewHint.textContent,
    warnings: Array.from(warningsList.children).map((item) => item.textContent),
    suggestions: Array.from(suggestionsList.children).map((item) => item.textContent)
  };

  const current = getSavedHistory().filter((project) => project.code !== entry.code && project.prompt !== entry.prompt);
  setSavedHistory([entry, ...current]);
  renderSavedProjects();
}

// Loads a drawing that came with its own code and explanation (ready-made or community) into the studio.
function applyLoadedDrawing({ prompt, code, title, description, explanation, note, hint, suggestions = [] }) {
  cancelTypingAnimation();
  promptInput.value = prompt || '';
  codeEditor.value = code || '';
  state.aiCode = code || '';
  explainTitleEl.textContent = title || '';
  explainDescriptionEl.textContent = description || '';
  aiOverview.textContent = explanation || '';
  transparencyNote.textContent = note || '';
  reviewHint.textContent = hint || defaultReviewHint();
  setWarnings([]);
  setSuggestions(suggestions);
  explainLoading.hidden = true;
  explainError.hidden = true;
  explainResult.hidden = false;
  syncHighlight();
  updateElementVisibility(transparencyNote);
  updateElementVisibility(explainTitleEl);
  updateElementVisibility(explainDescriptionEl);
  updateElementVisibility(aiOverview);
}

function applyCommunityGalleryItem(item) {
  animateToggle.checked = true;
  applyLoadedDrawing({
    prompt: item.prompt,
    code: item.code,
    title: item.title || 'Community drawing',
    description: item.description,
    explanation: item.explanation,
    note: 'Loaded from the community gallery.',
    hint: 'Edit it, then press Run again to make it your own.'
  });
}

function loadExample(example, { source = 'picker' } = {}) {
  if (source !== 'history') {
    recordDrawingNav({ exampleId: example.id, from: source });
  }
  closePromptModal();
  switchToTab('explain');
  applyLoadedDrawing({
    prompt: example.prompt,
    code: example.code,
    title: example.title,
    description: example.description,
    explanation: example.explanation,
    note: 'Ready-made drawing — no AI used.',
    suggestions: example.suggestions
  });
  runEditedCode({ updateExplanation: false });
  scrollCanvasIntoView();
  emitClientTelemetry('example_loaded', { exampleId: example.id, mode: document.body.dataset.mode, source });
}

const COARSE_POINTER = window.matchMedia('(pointer: coarse)');

// On a phone the canvas and the code are stacked, so bring the canvas back into view to watch the drawing.
function scrollCanvasIntoView() {
  // Wait a frame: closing the picker hands focus back to the button that opened it, which can scroll the page.
  window.requestAnimationFrame(() => {
    const top = canvasPanel.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight / 3) {
      window.scrollBy({ top, behavior: 'smooth' });
    }
  });
}

// Virtual history. The studio is one page, so without this the browser's Back button leaves the site
// instead of going back to the ready-made picker. Each drawing a visitor opens gets a history entry
// (the URL doesn't change), and Back returns to wherever it was opened from: the picker, the intro page
// or the community gallery.
let navState = { view: 'intro' };

function recordNav(next, { replace = false } = {}) {
  navState = next;
  window.history[replace ? 'replaceState' : 'pushState']({ turtlescript: next }, '');
}

function recordDrawingNav(drawing) {
  // Opening a second drawing straight after another replaces its entry, so Back always goes to the list.
  recordNav({ view: 'drawing', ...drawing }, { replace: navState.view === 'drawing' });
}

function showNavState(next, previous) {
  closeHelpModal();
  if (next.view === 'intro') {
    closePromptModal();
    enterIntroPage();
    return;
  }

  enterStudio();
  if (next.view === 'drawing') {
    // Forward onto a ready-made drawing plays it again; anything else just shows the studio as it is.
    const example = EXAMPLES.find((candidate) => candidate.id === next.exampleId);
    if (example) {
      loadExample(example, { source: 'history' });
    } else {
      closePromptModal();
    }
    return;
  }

  if (previous.view === 'drawing' && previous.from === 'community') {
    closePromptModal();
    switchToTab('community');
    communityGalleryList.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (next.picker || previous.view === 'drawing') {
    openPromptModal();
  } else {
    closePromptModal();
  }
}

window.addEventListener('popstate', (event) => {
  const next = event.state?.turtlescript;
  if (!next) {
    // Entries without our state come from share links, which the hashchange handler opens.
    return;
  }
  const previous = navState;
  navState = next;
  showNavState(next, previous);
});

// Share links carry the drawing in the part of the URL after the #, which browsers never send to the
// server, so shared drawings aren't stored anywhere. The code is deflated when the browser can, to keep
// links short: "z" marks deflated data and "p" plain JSON.
const SHARE_HASH_PREFIX = '#share=';
const MAX_SHARED_CODE_LENGTH = 20_000;

function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(text) {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function pipeBytes(bytes, transformStream) {
  const response = new Response(new Blob([bytes]).stream().pipeThrough(transformStream));
  return new Uint8Array(await response.arrayBuffer());
}

async function buildShareUrl(drawing) {
  const json = new TextEncoder().encode(JSON.stringify(drawing));
  const packed = typeof CompressionStream === 'function'
    ? `z${bytesToBase64Url(await pipeBytes(json, new CompressionStream('deflate-raw')))}`
    : `p${bytesToBase64Url(json)}`;
  return `${window.location.origin}/${SHARE_HASH_PREFIX}${packed}`;
}

async function readSharedDrawing(hash) {
  if (!hash.startsWith(SHARE_HASH_PREFIX)) {
    return null;
  }

  const packed = hash.slice(SHARE_HASH_PREFIX.length);
  const bytes = base64UrlToBytes(packed.slice(1));
  const json = packed[0] === 'z' ? await pipeBytes(bytes, new DecompressionStream('deflate-raw')) : bytes;
  const drawing = JSON.parse(new TextDecoder().decode(json));
  if (typeof drawing?.code !== 'string' || drawing.code.length > MAX_SHARED_CODE_LENGTH) {
    throw new Error('The share link has no drawing in it.');
  }
  return { code: drawing.code, title: typeof drawing.title === 'string' ? drawing.title.slice(0, 80) : '' };
}

async function openSharedDrawingFromUrl() {
  let drawing;
  try {
    drawing = await readSharedDrawing(window.location.hash);
  } catch {
    showToast('That share link looks broken. Ask for a fresh one.', { type: 'error', duration: 6000 });
    return;
  }
  if (!drawing) {
    return;
  }

  // Take the drawing out of the address bar, so a refresh keeps any changes made to it.
  navState = { view: 'studio' };
  window.history.replaceState({ turtlescript: navState }, '', `${window.location.pathname}${window.location.search}`);
  closePromptModal();
  enterStudio();
  switchToTab('explain');
  animateToggle.checked = true;
  applyLoadedDrawing({
    code: drawing.code,
    title: drawing.title || 'A shared drawing',
    note: 'Opened from a share link.',
    hint: 'Change the code, then press Run again to make it your own.'
  });
  runEditedCode();
  emitClientTelemetry('shared_drawing_opened', {}, { codeLength: drawing.code.length });
}

async function shareDrawing() {
  const code = codeEditor.value;
  if (!code.trim()) {
    showToast('Draw something first, then share it.', { type: 'error' });
    return;
  }
  if (!parseDisplayCode(code).valid) {
    showToast('Fix the mistake in the code first, then share it.', { type: 'error' });
    return;
  }

  const title = (explainTitleEl.textContent || promptInput.value).trim().slice(0, 80);
  const url = await buildShareUrl({ code, title });
  let method = 'clipboard';

  // Phones and tablets get their own share sheet; elsewhere a copied link is easiest to paste.
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: title || 'My Turtlescript drawing', text: 'Look what I drew with code!', url });
      emitClientTelemetry('drawing_shared', { method: 'share-sheet' }, { codeLength: code.length });
      return;
    } catch (error) {
      if (error.name === 'AbortError') {
        return;
      }
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    showToast('Link copied! Paste it anywhere to share your drawing.');
  } catch {
    method = 'prompt';
    window.prompt('Copy this link to share your drawing:', url);
  }
  emitClientTelemetry('drawing_shared', { method }, { codeLength: code.length });
}

function renderExampleThumbnail(thumbnailCanvas, code) {
  const thumbnailCtx = thumbnailCanvas.getContext('2d');
  const scale = thumbnailCanvas.width / canvas.width;
  thumbnailCtx.setTransform(scale, 0, 0, scale, 0, 0);
  // Keep lines at least one screen pixel wide so thin strokes survive the scale-down.
  const surface = { ctx: thumbnailCtx, width: canvas.width, height: canvas.height, minLineWidth: 1 / scale };
  clearSurface(surface);

  const result = parseDisplayCode(code);
  if (result.valid) {
    drawPlan(result.executionPlan, surface);
  }
}

function createExampleCard(example, onSelect) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'example-card';
  card.title = example.description;

  const thumbnail = document.createElement('canvas');
  thumbnail.width = EXAMPLE_THUMBNAIL_WIDTH;
  thumbnail.height = EXAMPLE_THUMBNAIL_HEIGHT;
  thumbnail.className = 'example-thumbnail';
  thumbnail.setAttribute('aria-hidden', 'true');
  renderExampleThumbnail(thumbnail, example.code);

  const label = document.createElement('span');
  label.className = 'example-title';
  label.textContent = example.title;

  card.append(thumbnail, label);
  card.addEventListener('click', () => onSelect(example));
  return card;
}

function renderExamplePicker() {
  examplesGrid.innerHTML = '';

  for (const example of EXAMPLES) {
    examplesGrid.append(createExampleCard(example, loadExample));
  }
}

function renderIntroShowcase() {
  introShowcaseGrid.innerHTML = '';

  for (const id of SHOWCASE_EXAMPLE_IDS) {
    const example = EXAMPLES.find((candidate) => candidate.id === id);
    if (!example) {
      continue;
    }
    introShowcaseGrid.append(createExampleCard(example, () => {
      enterStudio();
      loadExample(example, { source: 'intro-showcase' });
    }));
  }
}

function renderCommunityGallery(items = []) {
  communityGalleryList.innerHTML = '';
  state.communityGalleryItems = Array.isArray(items) ? items : [];

  if (state.communityGalleryItems.length === 0) {
    state.communityGalleryPage = 0;
    const empty = document.createElement('p');
    empty.className = 'panel-subtitle';
    empty.textContent = 'No approved community drawings yet.';
    communityGalleryList.append(empty);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(state.communityGalleryItems.length / COMMUNITY_GALLERY_PAGE_SIZE));
  state.communityGalleryPage = Math.min(state.communityGalleryPage, totalPages - 1);
  const startIndex = state.communityGalleryPage * COMMUNITY_GALLERY_PAGE_SIZE;
  const visibleItems = state.communityGalleryItems.slice(startIndex, startIndex + COMMUNITY_GALLERY_PAGE_SIZE);

  const header = document.createElement('div');
  header.className = 'community-gallery-header';
  const heading = document.createElement('p');
  heading.className = 'community-gallery-summary';
  heading.textContent = `Showing ${startIndex + 1}-${startIndex + visibleItems.length} of ${state.communityGalleryItems.length} drawings`;
  header.append(heading);

  const pager = document.createElement('div');
  pager.className = 'community-gallery-pager';

  const previousButton = document.createElement('button');
  previousButton.type = 'button';
  previousButton.className = 'secondary-button';
  previousButton.textContent = 'Previous';
  previousButton.disabled = state.communityGalleryPage === 0;
  previousButton.addEventListener('click', () => {
    if (state.communityGalleryPage === 0) {
      return;
    }
    state.communityGalleryPage -= 1;
    renderCommunityGallery(state.communityGalleryItems);
  });
  pager.append(previousButton);

  for (let pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
    const pageButton = document.createElement('button');
    pageButton.type = 'button';
    pageButton.className = pageIndex === state.communityGalleryPage ? 'page-button is-active' : 'page-button';
    pageButton.textContent = String(pageIndex + 1);
    pageButton.setAttribute('aria-label', `Go to page ${pageIndex + 1}`);
    pageButton.setAttribute('aria-current', pageIndex === state.communityGalleryPage ? 'page' : 'false');
    pageButton.addEventListener('click', () => {
      state.communityGalleryPage = pageIndex;
      renderCommunityGallery(state.communityGalleryItems);
    });
    pager.append(pageButton);
  }

  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.className = 'secondary-button';
  nextButton.textContent = 'Next';
  nextButton.disabled = state.communityGalleryPage >= totalPages - 1;
  nextButton.addEventListener('click', () => {
    if (state.communityGalleryPage >= totalPages - 1) {
      return;
    }
    state.communityGalleryPage += 1;
    renderCommunityGallery(state.communityGalleryItems);
  });
  pager.append(nextButton);

  header.append(pager);
  communityGalleryList.append(header);

  const grid = document.createElement('div');
  grid.className = 'community-gallery-grid';

  for (const item of visibleItems) {
    const card = document.createElement('article');
    card.className = 'community-card';
    const tags = Array.isArray(item.tags) && item.tags.length > 0
      ? `<p class="community-tags">${item.tags.map((tag) => `#${escapeHtml(tag)}`).join(' ')}</p>`
      : '';

    card.innerHTML = `
      <div class="community-card-body">
        <h3>${escapeHtml(item.title || 'Community drawing')}</h3>
        <p class="panel-subtitle community-description">${escapeHtml(item.description || '')}</p>
        <p class="community-explanation">${escapeHtml(item.explanation || '')}</p>
        <p class="community-meta"><strong>By:</strong> ${escapeHtml(item.name || 'Anonymous')}</p>
        <p class="community-meta"><strong>Prompt:</strong> ${escapeHtml(item.prompt || '')}</p>
      </div>
      <div class="community-card-actions">
        <button type="button" class="community-play-button">Play</button>
      </div>
      ${tags}
      <details>
        <summary>View code</summary>
        <pre>${escapeHtml(item.code || '')}</pre>
      </details>
    `;

    const playButton = card.querySelector('.community-play-button');
    playButton.addEventListener('click', () => {
      recordDrawingNav({ from: 'community' });
      applyCommunityGalleryItem(item);
      runEditedCode({ updateExplanation: false });
      codeEditor.scrollIntoView({ behavior: 'smooth', block: 'center' });
      codeEditor.focus();
    });

    grid.append(card);
  }

  communityGalleryList.append(grid);
}

async function refreshCommunityGallery() {
  const response = await apiFetch('/api/gallery', {}, { flow: 'community-gallery' });
  const payload = await readJsonSafe(response);
  if (!response.ok) {
    throw new Error(payload.error || 'Could not load community gallery.');
  }
  renderCommunityGallery(payload.items || []);
}

async function submitCommunityDrawing(event) {
  event.preventDefault();
  communitySubmitStatus.textContent = '';

  const metadata = {
    title: explainTitleEl.textContent || 'Community drawing',
    description: explainDescriptionEl.textContent || '',
    explanation: aiOverview.textContent || ''
  };
  const payload = {
    name: communityName.value,
    email: communityEmail.value,
    // The server needs a prompt; hand-written drawings in ready-made mode may not have one.
    prompt: promptInput.value.trim() || explainTitleEl.textContent.trim() || 'My own drawing',
    code: codeEditor.value,
    metadata
  };

  const response = await apiFetch('/api/gallery/submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }, { flow: 'community-submit' });
  const body = await readJsonSafe(response);
  if (!response.ok) {
    throw new Error(body.error || 'Could not submit drawing.');
  }

  // Clear and hide the form after success to prevent duplicate submissions in the same session.
  communitySubmitForm.reset();
  communityName.value = '';
  communityEmail.value = '';
  communitySubmitForm.hidden = true;
  const notice = `Thanks for your submission. Your drawing is now in review, and we will email you with the outcome.${body.id ? ` Reference ID: ${body.id}.` : ''}`;
  communitySubmitStatus.textContent = notice;
  try {
    await refreshCommunityGallery();
  } catch {
    // Keep success state visible even if gallery refresh fails.
  }
}

function openPromptModal() {
  if (typeof promptModal.showModal === 'function') {
    if (!promptModal.open) {
      promptModal.showModal();
    }
  } else {
    promptModal.setAttribute('open', 'open');
  }
  const focusTarget = state.aiAvailable ? promptInput : examplesGrid.querySelector('button');
  focusTarget?.focus();
}

function closePromptModal() {
  if (typeof promptModal.close === 'function') {
    if (promptModal.open) {
      promptModal.close();
    }
  } else {
    promptModal.removeAttribute('open');
  }
}

function openHelpModal() {
  if (typeof helpModal.showModal === 'function') {
    if (!helpModal.open) {
      helpModal.showModal();
    }
  } else {
    helpModal.setAttribute('open', 'open');
  }
}

function closeHelpModal() {
  if (typeof helpModal.close === 'function') {
    if (helpModal.open) {
      helpModal.close();
    }
  } else {
    helpModal.removeAttribute('open');
  }
}

function openTokenModal(step = 1) {
  setTokenModalStep(step);
  if (typeof tokenModal.showModal === 'function') {
    if (!tokenModal.open) {
      tokenModal.showModal();
    }
  } else {
    tokenModal.setAttribute('open', 'open');
  }

  window.requestAnimationFrame(() => {
    if (state.tokenModalStep === 1) {
      tokenProvider.focus();
      return;
    }
    tokenInput.focus();
  });
}

function closeTokenModal() {
  if (typeof tokenModal.close === 'function') {
    if (tokenModal.open) {
      tokenModal.close();
    }
  } else {
    tokenModal.removeAttribute('open');
  }
}

function enterIntroPage() {
  studio.hidden = true;
  introPage.hidden = false;
  skipLink.href = '#intro-page';
  window.scrollTo(0, 0);
}

function enterStudio({ openPrompt = false } = {}) {
  introPage.hidden = true;
  studio.hidden = false;
  skipLink.href = '#main-content';
  window.scrollTo(0, 0);

  if (openPrompt) {
    window.requestAnimationFrame(() => {
      openPromptModal();
    });
  }
}

function setAiConnectionBadge(status) {
  aiConnectionBadge.dataset.state = status.hasToken || status.serverFallbackAvailable ? 'on' : 'off';
  if (status.hasToken) {
    aiConnectionBadge.textContent = `AI: ${status.provider}`;
    aiConnectionBadge.title = 'Change AI settings';
    return;
  }
  aiConnectionBadge.textContent = status.serverFallbackAvailable ? 'AI: Server key' : 'AI: Off';
  aiConnectionBadge.title = status.serverFallbackAvailable ? 'Change AI settings' : 'Add an API key to draw with AI';
}

function selectedProviderTokenUrl(provider) {
  return PROVIDER_TOKEN_URLS[provider] || '';
}

function providerDisplayName(provider) {
  const names = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    gemini: 'Gemini',
    custom: 'your custom provider'
  };
  return names[provider] || 'your provider';
}

// "6 hours", "1 hour" or "90 minutes": how long the server keeps a session API key.
function formatKeyLifetime(ms) {
  const minutes = Math.max(1, Math.round(ms / 60000));
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} hour${hours === 1 ? '' : 's'}`;
  }
  return `${minutes} minute${minutes === 1 ? '' : 's'}`;
}

function setKeyLifetime(ms) {
  if (!Number.isFinite(ms) || ms <= 0) {
    return;
  }
  state.sessionTokenTtlMs = ms;
  keyLifetimeLabels.forEach((label) => {
    label.textContent = formatKeyLifetime(ms);
  });
}

function setProviderHelpLink(provider) {
  const tokenUrl = selectedProviderTokenUrl(provider);
  if (tokenUrl) {
    getTokenLink.href = tokenUrl;
    getTokenLink.hidden = false;
  } else {
    getTokenLink.hidden = true;
  }
}

function setSessionNotice(message = '', link = '') {
  sessionNotice.innerHTML = '';
  if (!message) {
    updateElementVisibility(sessionNotice);
    return;
  }

  sessionNotice.append(document.createTextNode(message));
  if (link) {
    sessionNotice.append(document.createTextNode(' '));
    const anchor = document.createElement('a');
    anchor.href = link;
    anchor.target = '_blank';
    anchor.rel = 'noreferrer';
    anchor.textContent = 'Manage provider keys';
    sessionNotice.append(anchor);
  }

  updateElementVisibility(sessionNotice);
}

function defaultReviewHint() {
  return state.aiAvailable ? AI_REVIEW_HINT : EXAMPLES_REVIEW_HINT;
}

// Switches the whole UI between "with AI" and ready-made-only mode.
// CSS hides .ai-only / .examples-only elements based on body[data-mode].
function applyAiMode(aiAvailable) {
  const hintWasDefault = [AI_REVIEW_HINT, EXAMPLES_REVIEW_HINT].includes(reviewHint.textContent);
  state.aiAvailable = aiAvailable;
  document.body.dataset.mode = aiAvailable ? 'ai' : 'examples';

  generateButton.disabled = !aiAvailable || state.isGenerating;
  generateButton.setAttribute('aria-disabled', String(generateButton.disabled));

  if (hintWasDefault) {
    reviewHint.textContent = defaultReviewHint();
  }

  if (!aiAvailable && debugTabButton.classList.contains('active')) {
    switchToTab('explain');
  }
}

function setTokenStatusUi(status) {
  logoutButton.hidden = !Boolean(status.hasToken);
  logoutButton.disabled = !Boolean(status.hasToken);
  setAiConnectionBadge(status);
  setProviderHelpLink(status.provider || tokenProvider.value || 'openai');
  setKeyLifetime(Number(status.tokenTtlMs));
  state.serverFallbackAvailable = Boolean(status.serverFallbackAvailable);

  if (status.hasToken) {
    state.hasSeenSessionToken = true;
    state.lastSessionTokenProvider = status.provider || state.lastSessionTokenProvider || tokenProvider.value || 'openai';
  }

  if (status.hasToken) {
    const modelText = status.model ? ` using model ${status.model}.` : ' with the app default model.';
    tokenStatus.textContent = `Using ${status.provider} API key in this session${modelText}`;
  } else if (status.serverFallbackAvailable) {
    tokenStatus.textContent = '';
  } else {
    tokenStatus.textContent = '';
  }

  applyAiMode(Boolean(status.hasToken) || Boolean(status.serverFallbackAvailable));
}

async function ensureAiAccessForInteraction() {
  const hadSessionTokenBefore = state.hasSeenSessionToken;

  await refreshTokenStatus();

  if (state.aiAvailable) {
    return { ok: true, message: '' };
  }

  const provider = state.lastSessionTokenProvider || tokenProvider.value || 'openai';
  const tokenUrl = selectedProviderTokenUrl(provider);

  if (hadSessionTokenBefore) {
    const message = `Your session API key expired after ${formatKeyLifetime(state.sessionTokenTtlMs)}. Add your API key again to keep drawing with AI, or pick a ready-made drawing.`;
    setSessionNotice(message, tokenUrl);
    return { ok: false, message };
  }

  return {
    ok: false,
    message: 'AI is not set up for this session. Add an API key to draw with AI, or pick a ready-made drawing.'
  };
}

function isCustomProvider(provider = tokenProvider.value) {
  return String(provider || '').toLowerCase() === 'custom';
}

function syncProviderSpecificFields(provider = tokenProvider.value) {
  const customProvider = isCustomProvider(provider);
  tokenModelField.hidden = !customProvider;
  tokenBaseUrlField.hidden = !customProvider;
  tokenModel.disabled = !customProvider;
  tokenBaseUrl.disabled = !customProvider;
  tokenProviderNames.forEach((name) => {
    name.textContent = providerDisplayName(provider);
  });

  if (!customProvider) {
    tokenModel.value = '';
    tokenBaseUrl.value = '';
  }
}

function setTokenModalStep(step) {
  const normalizedStep = step === 2 ? 2 : 1;
  state.tokenModalStep = normalizedStep;
  tokenStep1.hidden = normalizedStep !== 1;
  tokenStep2.hidden = normalizedStep !== 2;
  tokenStepIndicator1.classList.toggle('active', normalizedStep === 1);
  tokenStepIndicator2.classList.toggle('active', normalizedStep === 2);
  tokenStepLabel.textContent = `Step ${normalizedStep} of 2`;
  tokenStepTitle.textContent = normalizedStep === 1 ? 'Choose a provider' : 'Get your API key';
}

function syncProviderDefaults() {
  const provider = tokenProvider.value || 'openai';
  if (isCustomProvider(provider) && !tokenBaseUrl.value) {
    tokenBaseUrl.value = PROVIDER_BASE_URLS[provider] || '';
  }
  syncProviderSpecificFields(provider);
  setProviderHelpLink(provider);
}

async function readJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function refreshTokenStatus({ bypassIntroOnToken = false } = {}) {
  const response = await apiFetch('/api/session/token-status', {}, { flow: 'token-status' });
  const payload = await readJsonSafe(response);
  if (!response.ok) {
    emitClientTelemetry('token_status_failed', {
      statusCode: String(response.status),
      message: payload.error || 'Could not load token status.'
    });
    throw new Error(payload.error || 'Could not load token status.');
  }
  emitClientTelemetry('token_status_loaded', {
    hasToken: String(Boolean(payload.hasToken)),
    provider: payload.provider || 'none',
    serverFallbackAvailable: String(Boolean(payload.serverFallbackAvailable))
  });
  setTokenStatusUi(payload);

  if (bypassIntroOnToken && payload.hasToken) {
    closeTokenModal();
    enterStudio();
    if (navState.view === 'intro') {
      recordNav({ view: 'studio' }, { replace: true });
    }
  }
}

async function saveSessionToken(event) {
  event.preventDefault();

  emitClientTelemetry('token_save_attempt', {
    provider: tokenProvider.value || 'openai'
  });

  const response = await apiFetch('/api/session/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: tokenProvider.value,
      token: tokenInput.value,
      baseUrl: isCustomProvider() ? tokenBaseUrl.value : '',
      model: isCustomProvider() ? tokenModel.value : ''
    })
  }, { flow: 'token-save' });
  const payload = await readJsonSafe(response);

  if (!response.ok) {
    emitClientTelemetry('token_save_failed', {
      provider: tokenProvider.value || 'openai',
      statusCode: String(response.status),
      message: payload.error || 'Could not save token.'
    });
    throw new Error(payload.error || 'Could not save token.');
  }

  emitClientTelemetry('token_save_succeeded', {
    provider: tokenProvider.value || 'openai'
  });

  tokenInput.value = '';
  tokenModel.value = '';
  tokenBaseUrl.value = '';
  setSessionNotice('');
  closeTokenModal();
  setTokenModalStep(1);
  await refreshTokenStatus();
  enterStudio({ openPrompt: true });
}

async function removeSessionToken() {
  const statusResponse = await apiFetch('/api/session/token-status', {}, { flow: 'token-logout' });
  const statusPayload = await readJsonSafe(statusResponse);
  const provider = statusPayload.provider || tokenProvider.value || 'openai';
  const response = await apiFetch('/api/session/token/logout', { method: 'POST' }, { flow: 'token-logout' });
  const payload = await readJsonSafe(response);
  if (!response.ok) {
    emitClientTelemetry('token_logout_failed', {
      provider,
      statusCode: String(response.status),
      message: payload.error || 'Could not remove token.'
    });
    throw new Error(payload.error || 'Could not remove token.');
  }
  emitClientTelemetry('token_logout_succeeded', { provider });
  state.hasSeenSessionToken = false;
  state.lastSessionTokenProvider = provider;
  const tokenUrl = selectedProviderTokenUrl(provider);
  setSessionNotice(
    'Logged out. Your session API key was removed from the server. For safety, also remove/revoke this key at your provider.',
    tokenUrl
  );
  await refreshTokenStatus();
}

function clearCanvas() {
  stopAnimation();
  clearSurface(mainSurface);
  spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
}

function toCanvasX(x) {
  return canvas.width / 2 + x;
}

function toCanvasY(y) {
  return canvas.height / 2 - y;
}

// While the turtle draws, the overlay already marks the running line, so `select: false` only scrolls the
// editor. Focusing it on every step would drag a phone's page down to the code and open its keyboard.
function highlightLine(lineNumber, { select = true } = {}) {
  const lines = codeEditor.value.split('\n');
  const normalizedLine = normalizeLineNumber(lineNumber, lines.length);
  if (!normalizedLine) {
    return;
  }

  const computed = getComputedStyle(codeEditor);
  const parsedLineHeight = parseFloat(computed.lineHeight);
  const lineHeight = Number.isFinite(parsedLineHeight) ? parsedLineHeight : 20;
  const lineIndex = normalizedLine - 1;
  const lineTop = lineIndex * lineHeight;
  const lineBottom = lineTop + lineHeight;

  const visibleTop = codeEditor.scrollTop;
  const visibleBottom = visibleTop + codeEditor.clientHeight;
  const edgeBuffer = lineHeight * 2;
  const pageSize = Math.max(lineHeight * 4, codeEditor.clientHeight - edgeBuffer);

  if (lineBottom > visibleBottom - edgeBuffer) {
    const maxScrollTop = Math.max(0, codeEditor.scrollHeight - codeEditor.clientHeight);
    const targetTop = Math.min(maxScrollTop, visibleTop + pageSize);
    codeEditor.scrollTo({ top: targetTop, behavior: 'smooth' });
  } else if (lineTop < visibleTop + lineHeight) {
    const targetTop = Math.max(0, visibleTop - pageSize);
    codeEditor.scrollTo({ top: targetTop, behavior: 'smooth' });
  }

  if (!select) {
    return;
  }

  let start = 0;
  for (let i = 0; i < normalizedLine - 1 && i < lines.length; i += 1) {
    start += lines[i].length + 1;
  }
  const end = start + (lines[normalizedLine - 1] || '').length;
  codeEditor.focus({ preventScroll: true });
  codeEditor.setSelectionRange(start, end);
}

function normalizeLineNumber(lineNumber, totalLines) {
  // Number(null) is 0, which the 0-based fallback below would turn into line 1.
  if (lineNumber === null || lineNumber === undefined || lineNumber === '') {
    return null;
  }

  const parsed = Number(lineNumber);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  const line = Math.trunc(parsed);
  if (line >= 1 && line <= totalLines) {
    return line;
  }

  // Some sources may report 0-based line numbers.
  if (line >= 0 && (line + 1) <= totalLines) {
    return line + 1;
  }

  if (line < 1 || totalLines < 1) {
    return null;
  }

  return Math.min(line, totalLines);
}

function drawTurtleSprite(tCtx, cx, cy, heading) {
  tCtx.save();
  tCtx.translate(cx, cy);
  // Canvas Y axis is inverted relative to math, so negate heading for rotation
  tCtx.rotate(-heading * Math.PI / 180);

  // Legs (drawn behind the shell)
  tCtx.fillStyle = '#3cb371';
  tCtx.strokeStyle = '#1a6b3c';
  tCtx.lineWidth = 1;

  tCtx.beginPath();
  tCtx.ellipse(8, -13, 4.5, 6.5, -0.35, 0, Math.PI * 2);
  tCtx.fill();
  tCtx.stroke();

  tCtx.beginPath();
  tCtx.ellipse(8, 13, 4.5, 6.5, 0.35, 0, Math.PI * 2);
  tCtx.fill();
  tCtx.stroke();

  tCtx.beginPath();
  tCtx.ellipse(-8, -13, 4.5, 6.5, 0.35, 0, Math.PI * 2);
  tCtx.fill();
  tCtx.stroke();

  tCtx.beginPath();
  tCtx.ellipse(-8, 13, 4.5, 6.5, -0.35, 0, Math.PI * 2);
  tCtx.fill();
  tCtx.stroke();

  // Tail
  tCtx.beginPath();
  tCtx.ellipse(-17, 0, 4, 3, 0, 0, Math.PI * 2);
  tCtx.fillStyle = '#3cb371';
  tCtx.fill();
  tCtx.stroke();

  // Shell body
  tCtx.beginPath();
  tCtx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
  tCtx.fillStyle = '#2e8b57';
  tCtx.fill();
  tCtx.strokeStyle = '#1a5c35';
  tCtx.lineWidth = 1.5;
  tCtx.stroke();

  // Shell pattern — central oval
  tCtx.beginPath();
  tCtx.ellipse(0, 0, 6, 5, 0, 0, Math.PI * 2);
  tCtx.strokeStyle = '#1a5c35';
  tCtx.lineWidth = 1;
  tCtx.stroke();

  // Shell pattern — radial lines
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    tCtx.beginPath();
    tCtx.moveTo(Math.cos(angle) * 6, Math.sin(angle) * 5);
    tCtx.lineTo(Math.cos(angle) * 12.5, Math.sin(angle) * 9.5);
    tCtx.stroke();
  }

  // Head
  tCtx.beginPath();
  tCtx.ellipse(18, 0, 7, 5.5, 0, 0, Math.PI * 2);
  tCtx.fillStyle = '#3cb371';
  tCtx.fill();
  tCtx.strokeStyle = '#1a5c35';
  tCtx.lineWidth = 1.5;
  tCtx.stroke();

  // Eye white
  tCtx.beginPath();
  tCtx.arc(20, -2.5, 2.2, 0, Math.PI * 2);
  tCtx.fillStyle = '#ffffff';
  tCtx.fill();

  // Eye pupil
  tCtx.beginPath();
  tCtx.arc(20.6, -2.5, 1.2, 0, Math.PI * 2);
  tCtx.fillStyle = '#111111';
  tCtx.fill();

  tCtx.restore();
}

function animateTurtleTo(fromCx, fromCy, toCx, toCy, heading, duration, onDone) {
  const startTime = performance.now();

  const frame = (now) => {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / Math.max(1, duration));
    // Ease in-out cubic
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const cx = fromCx + (toCx - fromCx) * eased;
    const cy = fromCy + (toCy - fromCy) * eased;

    spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
    drawTurtleSprite(spCtx, cx, cy, heading);

    if (t < 1) {
      state.animationRaf = requestAnimationFrame(frame);
    } else {
      state.animationRaf = null;
      onDone();
    }
  };

  state.animationRaf = requestAnimationFrame(frame);
}

function animateTurtleTurn(cx, cy, fromHeading, toHeading, duration, onDone) {
  const startTime = performance.now();

  let delta = toHeading - fromHeading;
  while (delta > 180) delta -= 360;
  while (delta < -180) delta += 360;

  const frame = (now) => {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / Math.max(1, duration));
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const currentHeading = fromHeading + delta * eased;

    spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
    drawTurtleSprite(spCtx, cx, cy, currentHeading);

    if (t < 1) {
      state.animationRaf = requestAnimationFrame(frame);
    } else {
      state.animationRaf = null;
      onDone();
    }
  };

  state.animationRaf = requestAnimationFrame(frame);
}

function smokePuffAndTeleport(fromCx, fromCy, toCx, toCy, heading, onDone) {
  const SMOKE_DURATION = 350;
  const startTime = performance.now();

  const particles = Array.from({ length: 8 }, () => ({
    x: fromCx + (Math.random() - 0.5) * 10,
    y: fromCy + (Math.random() - 0.5) * 10,
    vx: (Math.random() - 0.5) * 80,
    vy: -(Math.random() * 40 + 20),
    r: Math.random() * 9 + 6
  }));

  let prevTime = startTime;

  const frame = (now) => {
    const elapsed = now - startTime;
    const dt = (now - prevTime) / 1000;
    prevTime = now;
    const t = Math.min(1, elapsed / SMOKE_DURATION);

    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
    const alpha = (1 - t) * 0.85;
    for (const p of particles) {
      spCtx.beginPath();
      spCtx.arc(p.x, p.y, Math.max(0.1, p.r * (1 - t * 0.6)), 0, Math.PI * 2);
      spCtx.fillStyle = `rgba(190, 190, 210, ${alpha})`;
      spCtx.fill();
    }

    if (t < 1) {
      state.animationRaf = requestAnimationFrame(frame);
    } else {
      spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
      drawTurtleSprite(spCtx, toCx, toCy, heading);
      state.animationRaf = null;
      onDone();
    }
  };

  state.animationRaf = requestAnimationFrame(frame);
}

function smokePuffAndVanish(cx, cy, onDone) {
  const SMOKE_DURATION = 350;
  const startTime = performance.now();

  const particles = Array.from({ length: 8 }, () => ({
    x: cx + (Math.random() - 0.5) * 10,
    y: cy + (Math.random() - 0.5) * 10,
    vx: (Math.random() - 0.5) * 80,
    vy: -(Math.random() * 40 + 20),
    r: Math.random() * 9 + 6
  }));

  let prevTime = startTime;

  const frame = (now) => {
    const elapsed = now - startTime;
    const dt = (now - prevTime) / 1000;
    prevTime = now;
    const t = Math.min(1, elapsed / SMOKE_DURATION);

    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
    const alpha = (1 - t) * 0.85;
    for (const p of particles) {
      spCtx.beginPath();
      spCtx.arc(p.x, p.y, Math.max(0.1, p.r * (1 - t * 0.6)), 0, Math.PI * 2);
      spCtx.fillStyle = `rgba(190, 190, 210, ${alpha})`;
      spCtx.fill();
    }

    if (t < 1) {
      state.animationRaf = requestAnimationFrame(frame);
    } else {
      spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
      state.animationRaf = null;
      onDone();
    }
  };

  state.animationRaf = requestAnimationFrame(frame);
}

function stopAnimation() {
  if (state.animationTimer) {
    clearTimeout(state.animationTimer);
    state.animationTimer = null;
  }
  if (state.animationRaf) {
    cancelAnimationFrame(state.animationRaf);
    state.animationRaf = null;
  }
  if (state.activeExecutionLine !== null) {
    state.activeExecutionLine = null;
    syncHighlight();
  }
}

function renderProgram(program, executionPlan = [], animate = true) {
  stopAnimation();
  clearCanvas();
  canvas.style.background = program.settings?.background || '#ffffff';

  if (!Array.isArray(executionPlan) || executionPlan.length === 0) {
    return;
  }

  if (!animate) {
    const finalTurtle = drawPlan(executionPlan, mainSurface);
    spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
    drawTurtleSprite(spCtx, toCanvasX(finalTurtle.x), toCanvasY(finalTurtle.y), finalTurtle.heading);
    return;
  }

  const turtle = createTurtle();

  let index = 0;
  const speed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, Number(program.settings?.speed) || DEFAULT_SPEED));
  const delay = Math.max(20, 220 - speed * 20);

  const step = () => {
    const command = executionPlan[index];
    if (!command) {
      // Drawing is complete — clear the active-line highlight
      state.activeExecutionLine = null;
      syncHighlight();
      // Make the turtle disappear in a puff of smoke
      if (index > 0) {
        smokePuffAndVanish(toCanvasX(turtle.x), toCanvasY(turtle.y), () => {
          // Animation complete, nothing more to do
        });
      }
      return;
    }

    const prevX = turtle.x;
    const prevY = turtle.y;
    const prevHeading = turtle.heading;

    runTurtleCommand(command, turtle, mainSurface);
    // Update the overlay to show which line is currently executing
    if (command.line !== null) {
      state.activeExecutionLine = command.line;
      syncHighlight();
    }
    highlightLine(command.line, { select: !COARSE_POINTER.matches });
    index += 1;

    const fromCx = toCanvasX(prevX);
    const fromCy = toCanvasY(prevY);
    const toCx = toCanvasX(turtle.x);
    const toCy = toCanvasY(turtle.y);

    if (command.cmd === 'goto') {
      smokePuffAndTeleport(fromCx, fromCy, toCx, toCy, turtle.heading, () => {
        state.animationTimer = setTimeout(step, delay);
      });
    } else if (command.cmd === 'forward' || command.cmd === 'backward' || command.cmd === 'home') {
      animateTurtleTo(fromCx, fromCy, toCx, toCy, turtle.heading, delay, () => {
        state.animationTimer = setTimeout(step, 0);
      });
    } else if (command.cmd === 'left' || command.cmd === 'right' || command.cmd === 'setheading') {
      const turnDuration = Math.min(delay, MAX_TURN_DURATION_MS);
      animateTurtleTurn(toCx, toCy, prevHeading, turtle.heading, turnDuration, () => {
        state.animationTimer = setTimeout(step, Math.max(0, delay - turnDuration));
      });
    } else {
      spCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
      drawTurtleSprite(spCtx, toCx, toCy, turtle.heading);
      state.animationTimer = setTimeout(step, delay);
    }
  };

  // Draw the turtle at the starting position before the first step
  drawTurtleSprite(spCtx, toCanvasX(turtle.x), toCanvasY(turtle.y), turtle.heading);
  step();
}

function flattenCommands(commands) {
  const result = [];

  const walk = (items) => {
    for (const item of items) {
      if (item.cmd === 'repeat') {
        for (let i = 0; i < item.count; i += 1) {
          walk(item.body || []);
        }
      } else if (item.cmd !== 'comment') {
        result.push(item);
      }
    }
  };

  walk(commands || []);
  return result;
}

async function doGenerate() {
  if (state.isGenerating) {
    return;
  }

  const accessCheck = await ensureAiAccessForInteraction();
  if (!accessCheck.ok) {
    // refreshTokenStatus has already switched the studio to ready-made mode, so the picker is what's left to show.
    showToast(accessCheck.message, { type: 'error', duration: 6000 });
    openPromptModal();
    return;
  }

  clearLintErrors();
  cancelTypingAnimation();
  closePromptModal();
  switchToTab('explain');
  showExplainLoading();
  setGeneratingUi(true);
  clearDebugLog();

  try {
    const response = await apiFetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: promptInput.value,
        ageMode: 'kids',
        difficulty: 'easy'
      })
    }, { flow: 'generate' });

    const payload = await response.json();

    if (!response.ok) {
      emitClientTelemetry('generate_failed', {
        statusCode: String(response.status),
        message: payload.error || 'The AI got a bit muddled. Try a simpler prompt.'
      });
      throw new Error(payload.error || 'The AI got a bit muddled. Try a simpler prompt.');
    }

    emitClientTelemetry('generate_succeeded', {
      aiUsed: String(Boolean(payload.aiUsed)),
      aiProvider: payload.aiProvider || 'none',
      aiSource: payload.aiSource || 'none'
    });

    state.currentProgram = payload.program;
    state.currentPlan = payload.executionPlan || flattenCommands(payload.program.commands);
    state.aiCode = payload.displayCode;
    codeEditor.value = payload.displayCode;
    syncHighlight();

    showExplainResult({
      title: payload.program.title || '',
      description: payload.program.description || '',
      explanation: payload.aiOverview || payload.program.explanation || '',
      note: payload.transparencyNote || '',
      reviewHintText: payload.workflowHint || AI_REVIEW_HINT,
      warnings: payload.warnings || [],
      suggestions: payload.suggestions || []
    });

    renderProgram(payload.program, state.currentPlan, animateToggle.checked);
    saveDraftProject();
  } catch (error) {
    emitClientTelemetry('generate_exception', {
      message: normalizeErrorMessage(error)
    });
    showExplainError(error.message);
  } finally {
    setGeneratingUi(false);
  }
}

async function generateFromPrompt(event) {
  event.preventDefault();
  // Dismiss mobile keyboards: they stay open while the textarea retains focus.
  // Defer one tick for iOS Safari reliability.
  setTimeout(() => {
    promptInput.blur();
    document.activeElement?.blur?.();
  }, 0);

  await doGenerate();
}

function runEditedCode({ updateExplanation = true } = {}) {
  clearLintErrors();

  const result = parseDisplayCode(codeEditor.value);

  if (!result.valid) {
    const firstError = result.errors?.[0] || { message: 'That code has a small mistake.' };
    emitClientTelemetry('validate_lint_error', {
      message: normalizeErrorMessage({ message: firstError.message })
    });
    // Stop any drawing still in progress: it belongs to the old code and would keep highlighting lines in the new code.
    stopAnimation();
    showLintError(firstError);
    return;
  }

  const program = {
    ...result.program,
    explanation: explainProgram(result.program)
  };

  state.currentProgram = program;
  state.currentPlan = result.executionPlan || flattenCommands(program.commands);
  state.currentCode = codeEditor.value;
  if (updateExplanation) {
    aiOverview.textContent = program.explanation;
  }

  renderProgram(program, state.currentPlan, animateToggle.checked);
  saveDraftProject();

  updateElementVisibility(aiOverview);
}

function restoreAiCode() {
  if (!state.aiCode) {
    return;
  }

  codeEditor.value = state.aiCode;
  syncHighlight();
  runEditedCode();
}

function copyCode() {
  navigator.clipboard.writeText(codeEditor.value);
}

function setupPromptChips() {
  for (const prompt of AI_IDEA_PROMPTS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.textContent = prompt;
    button.addEventListener('click', () => {
      promptInput.value = prompt;
      promptInput.focus();
    });
    chipList.append(button);
  }
}

tokenProvider.addEventListener('change', () => {
  syncProviderDefaults();
});
tokenNextButton.addEventListener('click', () => {
  setTokenModalStep(2);
  tokenInput.focus();
});
tokenBackButton.addEventListener('click', () => {
  setTokenModalStep(1);
  tokenProvider.focus();
});
tokenForm.addEventListener('submit', async (event) => {
  try {
    await saveSessionToken(event);
  } catch (error) {
    tokenStatus.textContent = error.message;
  }
});
aiConnectionBadge.addEventListener('click', () => {
  openTokenModal(1);
});
openTokenModalButton.addEventListener('click', () => {
  openTokenModal(1);
});
closeTokenModalButton.addEventListener('click', closeTokenModal);
logoutButton.addEventListener('click', async () => {
  try {
    await removeSessionToken();
    enterIntroPage();
    recordNav({ view: 'intro' });
    tokenStatus.textContent = 'Logged out. Your session API key was removed from the server.';
  } catch (error) {
    setSessionNotice(error.message);
  }
});
if (introStartButton) {
  introStartButton.addEventListener('click', () => {
    enterStudio({ openPrompt: true });
    recordNav({ view: 'studio', picker: true });
  });
}
skipSplashButton.addEventListener('click', () => {
  enterStudio({ openPrompt: true });
  recordNav({ view: 'studio', picker: true });
});
openPromptButton.addEventListener('click', openPromptModal);
closePromptButton.addEventListener('click', closePromptModal);
examplesSetupAiButton.addEventListener('click', () => {
  closePromptModal();
  openTokenModal(1);
});
promptForm.addEventListener('submit', generateFromPrompt);
runButton.addEventListener('click', () => runEditedCode());
restoreButton.addEventListener('click', restoreAiCode);
if (copyButton) {
  copyButton.addEventListener('click', copyCode);
}
saveProjectButton.addEventListener('click', () => {
  try {
    saveToHistory();
    saveDraftProject();
    showToast('Drawing saved successfully.');
  } catch {
    showToast('Could not save drawing. Please try again.', { type: 'error' });
  }
});
shareButton.addEventListener('click', () => {
  shareDrawing().catch(() => {
    showToast('Could not make a share link. Please try again.', { type: 'error' });
  });
});
window.addEventListener('hashchange', () => {
  openSharedDrawingFromUrl();
});
replayButton.addEventListener('click', () => {
  if (state.currentProgram) {
    renderProgram(state.currentProgram, state.currentPlan, animateToggle.checked);
  }
});
clearButton.addEventListener('click', clearCanvas);

tabList.addEventListener('keydown', handleTabListKeydown);
explainTabButton.addEventListener('click', () => switchToTab('explain'));
savedTabButton.addEventListener('click', () => switchToTab('saved'));
debugTabButton.addEventListener('click', () => switchToTab('debug'));
communityTabButton.addEventListener('click', () => {
  switchToTab('community');
  refreshCommunityGallery().catch((error) => {
    communitySubmitStatus.textContent = error.message;
  });
});
if (clearDebugButton) {
  clearDebugButton.addEventListener('click', clearDebugLog);
}
explainRetryButton.addEventListener('click', doGenerate);
communitySubmitForm.addEventListener('submit', async (event) => {
  try {
    await submitCommunityDrawing(event);
  } catch (error) {
    communitySubmitStatus.textContent = error.message;
  }
});
communityRefreshButton.addEventListener('click', () => {
  refreshCommunityGallery().catch((error) => {
    communitySubmitStatus.textContent = error.message;
  });
});

if (helpButton) {
  helpButton.addEventListener('click', openHelpModal);
}
if (closeHelpButton) {
  closeHelpButton.addEventListener('click', closeHelpModal);
}
if (helpModal) {
  helpModal.addEventListener('click', (event) => {
    // Close when clicking the backdrop (outside the inner content)
    if (event.target === helpModal) {
      closeHelpModal();
    }
  });
}

window.history.replaceState({ turtlescript: navState }, '');
syncProviderDefaults();
setTokenModalStep(1);
applyAiMode(false); // Start in ready-made mode until the token status has loaded
refreshTokenStatus({ bypassIntroOnToken: true }).catch(() => {
  setTokenStatusUi({ hasToken: false, serverFallbackAvailable: false, provider: null });
});
emitClientTelemetry('client_app_loaded');
setupPromptChips();
renderExamplePicker();
renderIntroShowcase();
loadDraftProject();
renderSavedProjects();
refreshCommunityGallery().catch(() => {
  renderCommunityGallery([]);
});
syncHighlight();
clearCanvas();
openSharedDrawingFromUrl();
