import { clearSurface, drawPlan } from './turtle-renderer.js';

const loginForm = document.querySelector('#admin-login-form');
const passwordInput = document.querySelector('#admin-password');
const statusEl = document.querySelector('#admin-status');
const entryList = document.querySelector('#admin-entry-list');
const refreshButton = document.querySelector('#admin-refresh-button');
const previewModal = document.querySelector('#admin-preview-modal');
const previewMeta = document.querySelector('#admin-preview-meta');
const previewStatus = document.querySelector('#admin-preview-status');
const previewCanvas = document.querySelector('#admin-preview-canvas');
const previewCtx = previewCanvas?.getContext('2d');

const state = {
  password: '',
  entriesById: new Map()
};

const previewSurface = previewCtx
  ? { ctx: previewCtx, width: previewCanvas.width, height: previewCanvas.height }
  : null;

function clearPreviewCanvas(background = '#ffffff') {
  if (!previewSurface) {
    return;
  }
  previewSurface.background = background;
  clearSurface(previewSurface);
}

function renderPreview(program, executionPlan) {
  if (!previewSurface) {
    return;
  }
  clearPreviewCanvas(program?.settings?.background || '#ffffff');
  drawPlan(executionPlan, previewSurface);
}

async function showPreviewForEntry(entry) {
  if (!entry || !entry.code) {
    statusEl.textContent = 'This submission has no code to preview.';
    return;
  }

  previewMeta.textContent = `${entry.title || 'Submission'} · ${entry.id || ''}`;
  previewStatus.textContent = 'Rendering final preview...';
  clearPreviewCanvas('#ffffff');
  previewModal.showModal();

  try {
    const payload = await fetch('/api/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: entry.code })
    }).then(async (response) => {
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.error || 'Could not validate code for preview.');
      }
      return body;
    });

    if (!payload.valid) {
      const firstError = Array.isArray(payload.errors) && payload.errors.length
        ? payload.errors[0]
        : { message: 'Could not render this submission.' };
      throw new Error(firstError.message || 'Could not render this submission.');
    }

    renderPreview(payload.program, payload.executionPlan || []);
    previewStatus.textContent = 'Showing final drawing state (no animation).';
  } catch (error) {
    previewStatus.textContent = error.message || 'Could not render this submission.';
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function adminFetch(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.headers || {}),
      'X-Admin-Password': state.password
    }
  });
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  if (!response.ok) {
    throw new Error(payload.error || 'Request failed.');
  }
  return payload;
}

function renderEntries(items = []) {
  entryList.innerHTML = '';
  state.entriesById.clear();
  if (!items.length) {
    entryList.innerHTML = '<p class="panel-subtitle">No submissions yet.</p>';
    return;
  }

  for (const item of items) {
    state.entriesById.set(String(item.id || ''), item);
    const card = document.createElement('article');
    card.className = 'admin-entry';
    const tags = Array.isArray(item.tags) && item.tags.length ? item.tags.join(', ') : 'none';
    card.innerHTML = `
      <h3>${escapeHtml(item.title || 'Submission')}</h3>
      <p><strong>Status:</strong> ${escapeHtml(item.status || 'pending')}</p>
      <p><strong>ID:</strong> ${escapeHtml(item.id || '')}</p>
      <p><strong>Name:</strong> ${escapeHtml(item.name || '')}</p>
      <p><strong>Email:</strong> ${escapeHtml(item.email || '')}</p>
      <p><strong>Prompt:</strong> ${escapeHtml(item.prompt || '')}</p>
      <p><strong>Description:</strong> ${escapeHtml(item.description || '')}</p>
      <p><strong>Tags:</strong> ${escapeHtml(tags)}</p>
      <details>
        <summary>Code</summary>
        <pre>${escapeHtml(item.code || '')}</pre>
      </details>
      <div class="button-row">
        <button type="button" data-action="play" data-id="${escapeHtml(item.id || '')}" class="secondary-button">Play</button>
        <button type="button" data-action="accept" data-id="${escapeHtml(item.id || '')}">Accept</button>
        <button type="button" data-action="reject" data-id="${escapeHtml(item.id || '')}" class="danger-button">Reject</button>
      </div>
    `;
    entryList.append(card);
  }
}

async function refreshEntries() {
  const payload = await adminFetch('/api/admin/submissions');
  renderEntries(payload.items || []);
}

async function setDecision(id, decision) {
  await adminFetch(`/api/admin/submissions/${encodeURIComponent(id)}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision })
  });
  await refreshEntries();
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  state.password = passwordInput.value;
  try {
    await refreshEntries();
    statusEl.textContent = 'Loaded submissions.';
  } catch (error) {
    statusEl.textContent = error.message;
  }
});

refreshButton.addEventListener('click', async () => {
  try {
    await refreshEntries();
    statusEl.textContent = 'Refreshed.';
  } catch (error) {
    statusEl.textContent = error.message;
  }
});

entryList.addEventListener('click', async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }
  const id = target.getAttribute('data-id');
  const action = target.getAttribute('data-action');
  if (!id || !action) {
    return;
  }
  if (action === 'play') {
    const entry = state.entriesById.get(id);
    await showPreviewForEntry(entry);
    return;
  }
  try {
    await setDecision(id, action);
    statusEl.textContent = action === 'reject'
      ? `Submission ${id} deleted.`
      : `Submission ${id} accepted.`;
  } catch (error) {
    statusEl.textContent = error.message;
  }
});
