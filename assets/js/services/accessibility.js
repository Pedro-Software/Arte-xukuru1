const focusable = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
let activeDialog = null;
let returnFocus = null;
let background = [];
let previousOverflow = '';

export function announce(message) {
  const status = document.getElementById('accessibility-status');
  if (status) status.textContent = message;
}

export function openAccessibleDialog(dialog) {
  if (activeDialog) closeAccessibleDialog(activeDialog);
  returnFocus = document.activeElement;
  activeDialog = dialog;
  previousOverflow = document.body.style.overflow;
  dialog.hidden = false;
  dialog.classList.add('open');
  dialog.tabIndex = -1;
  background = [...document.body.children]
    .filter(node => node !== dialog && !['SCRIPT', 'STYLE', 'LINK'].includes(node.tagName) && !node.matches('[role="status"]'))
    .map(node => ({ node, inert: node.inert }));
  background.forEach(({ node }) => { node.inert = true; });
  document.body.style.overflow = 'hidden';
  (dialog.querySelector(focusable) || dialog).focus({ preventScroll: true });
}

export function closeAccessibleDialog(dialog) {
  if (!dialog || activeDialog !== dialog) return;
  dialog.classList.remove('open');
  dialog.hidden = true;
  background.forEach(({ node, inert }) => { node.inert = inert; });
  background = [];
  document.body.style.overflow = previousOverflow;
  activeDialog = null;
  if (returnFocus?.isConnected && !returnFocus.closest('[hidden],[inert]')) returnFocus.focus({ preventScroll: true });
  returnFocus = null;
}

document.addEventListener('keydown', event => {
  if (!activeDialog || event.key !== 'Tab') return;
  const targets = [...activeDialog.querySelectorAll(focusable)].filter(node => node.getClientRects().length && !node.closest('[hidden],[inert]'));
  const first = targets[0], last = targets.at(-1);
  if (!first) { event.preventDefault(); activeDialog.focus(); return; }
  if (event.shiftKey && (document.activeElement === first || document.activeElement === activeDialog)) {
    event.preventDefault(); last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === activeDialog)) {
    event.preventDefault(); first.focus();
  }
});
document.addEventListener('focusin', event => {
  if (activeDialog && !activeDialog.contains(event.target)) (activeDialog.querySelector(focusable) || activeDialog).focus();
});

export function retainCartFocus(button, update) {
  const container = document.getElementById('cart-page-items-list');
  const buttons = [...container.querySelectorAll('button')];
  const index = buttons.indexOf(button);
  const key = ['data-cart-incr', 'data-cart-decr', 'data-cart-remove'].find(key => button.hasAttribute(key));
  const id = key && button.getAttribute(key);
  update();
  const remaining = [...container.querySelectorAll('button')];
  const same = remaining.find(node => key && node.getAttribute(key) === id);
  (same || remaining[Math.min(index, remaining.length - 1)] || document.querySelector('#page-cart h1'))?.focus({ preventScroll: true });
}

const preferenceKey = 'xukuru_reading_preferences';
const textSizes = [100, 112.5, 125, 137.5, 150];
const options = { contrast: 'highContrast', motion: 'reduceMotion', spacing: 'readingSpacing', links: 'highlightLinks' };
let saved = {};
try { saved = JSON.parse(localStorage.getItem(preferenceKey) || '{}'); } catch { /* Use defaults. */ }
if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
const preferences = {
  textSize: textSizes.includes(saved.textSize) ? saved.textSize : saved.text === true ? 125 : 100,
  ...Object.fromEntries(Object.keys(options).map(name => [name, saved[name] === true]))
};
const widget = document.getElementById('accessibility-widget');
const panel = document.getElementById('accessibility-panel');
const toggle = document.getElementById('accessibility-toggle');
const decrease = document.getElementById('accessibility-text-decrease');
const increase = document.getElementById('accessibility-text-increase');

function applyReadingPreferences() {
  const root = document.documentElement;
  if (preferences.textSize === 100) root.style.removeProperty('--reading-font-size');
  else root.style.setProperty('--reading-font-size', `${preferences.textSize}%`);
  for (const [name, attribute] of Object.entries(options)) {
    root.dataset[attribute] = String(preferences[name]);
    const button = widget?.querySelector(`[data-reading-option="${name}"]`);
    button?.setAttribute('aria-pressed', String(preferences[name]));
    const state = button?.querySelector('.accessibility-option-state');
    if (state) state.textContent = preferences[name] ? 'Ativado' : 'Desativado';
  }
  const value = document.getElementById('accessibility-text-value');
  if (value) value.textContent = `${preferences.textSize.toLocaleString('pt-BR')}%`;
  if (decrease) decrease.disabled = preferences.textSize === textSizes[0];
  if (increase) increase.disabled = preferences.textSize === textSizes.at(-1);
  const customized = preferences.textSize !== 100 || Object.keys(options).some(name => preferences[name]);
  const dot = document.getElementById('accessibility-active-dot');
  if (dot) dot.hidden = !customized;
}

function saveReadingPreferences(message) {
  applyReadingPreferences();
  try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch { /* Session preference still works. */ }
  announce(message);
}

applyReadingPreferences();

widget?.querySelectorAll('[data-reading-option]').forEach(button => {
  const name = button.dataset.readingOption;
  button.addEventListener('click', () => {
    preferences[name] = !preferences[name];
    saveReadingPreferences(`${button.querySelector('span').textContent}: ${preferences[name] ? 'ativado' : 'desativado'}.`);
  });
});

function changeTextSize(direction) {
  const index = Math.max(0, Math.min(textSizes.length - 1, textSizes.indexOf(preferences.textSize) + direction));
  preferences.textSize = textSizes[index];
  saveReadingPreferences(`Tamanho do texto: ${preferences.textSize.toLocaleString('pt-BR')}%.`);
  // Keep keyboard focus in the control when a limit disables the pressed button.
  if (document.activeElement === decrease && decrease.disabled) increase?.focus({ preventScroll: true });
  if (document.activeElement === increase && increase.disabled) decrease?.focus({ preventScroll: true });
}
decrease?.addEventListener('click', () => changeTextSize(-1));
increase?.addEventListener('click', () => changeTextSize(1));
document.getElementById('accessibility-reset')?.addEventListener('click', () => {
  preferences.textSize = 100;
  Object.keys(options).forEach(name => { preferences[name] = false; });
  saveReadingPreferences('Preferências de acessibilidade restauradas para o padrão.');
});

function closeReadingPanel(restoreFocus = false) {
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.setAttribute('aria-label', 'Abrir opções de acessibilidade');
  if (restoreFocus) toggle?.focus({ preventScroll: true });
}
toggle?.addEventListener('click', () => {
  if (!panel) return;
  if (!panel.hidden) { closeReadingPanel(true); return; }
  panel.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-label', 'Fechar opções de acessibilidade');
  document.getElementById('accessibility-close')?.focus({ preventScroll: true });
});
document.getElementById('accessibility-close')?.addEventListener('click', () => closeReadingPanel(true));
widget?.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || panel?.hidden) return;
  event.preventDefault();
  event.stopPropagation();
  closeReadingPanel(true);
});
widget?.addEventListener('focusout', event => {
  if (event.relatedTarget && !widget.contains(event.relatedTarget)) closeReadingPanel();
});
document.addEventListener('click', event => {
  if (widget && !widget.contains(event.target)) closeReadingPanel();
});
document.getElementById('skip-content')?.addEventListener('click', event => {
  const main = [...document.querySelectorAll('main.page-section')].find(node => !node.hidden && getComputedStyle(node).display !== 'none');
  if (!main) return;
  event.preventDefault();
  const target = main.querySelector('h1') || main;
  target.tabIndex = -1;
  target.focus();
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
});
