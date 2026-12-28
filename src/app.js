// 화면. 상태를 바꾸는 일은 core/state.js에 맡기고, 여기서는 그리기와 입력 받기만 합니다.
import { DOMAINS, DOMAIN_IDS, VIRTUES, dateKey, lastNDays, uid, levelFromXp } from './core/model.js';
import * as S from './core/state.js';
import { computeStats, questXpTotal, isCrossDomain, reflectionStreak } from './core/growth.js';
import { dailyStreak, bestStreak, weeklyStreak, countInWeek, habitStrength, isChecked } from './core/habits.js';
import { evaluateAchievements } from './core/achievements.js';
import { coachTips, weeklyCoachPrompt, studyBuddyPrompt } from './core/coach.js';
import { weeklyReport } from './core/report.js';
import { QUEST_LIBRARY, libraryEntry, questFromTemplate } from './data/library.js';
import { ACADEMY, pathwayProgress, academyPrompt } from './data/pathway.js';
import { demoState } from './data/demo.js';
import { LANGUAGES, makeT, pickLanguage } from './i18n/index.js';
import * as store from './store.js';

const TABS = ['today', 'quests', 'habits', 'reflect', 'growth', 'coach', 'settings'];
const TAB_ICONS = { today: '☀️', quests: '🗺️', habits: '🔁', reflect: '📓', growth: '🌳', coach: '🤖', settings: '⚙️' };

let state = store.load() || S.createState();
if (!store.load()) state = S.setProfile(state, { lang: pickLanguage(null, navigator.languages || [navigator.language]) });
let t = makeT(state.profile.lang);
// Match the portfolio theme on the same origin, without touching learning records.
function applyTheme() {
  try {
    const saved = localStorage.getItem('ohg-theme');
    if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
  } catch { /* storage may be disabled */ }
}
applyTheme();
function toggleTheme() {
  const current = document.documentElement.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('ohg-theme', next); } catch { /* session-only theme */ }
}
let tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
let completing = null; // 마치기 폼을 연 퀘스트 id
let lastAchievements = new Set(evaluateAchievements(state, computeStats(state)).filter((a) => a.earned).map((a) => a.id));

const today = () => dateKey();
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const domainColor = (id) => DOMAINS.find((d) => d.id === id)?.color || '#888';
const domainChip = (id) => `<span class="chip" style="--c:${domainColor(id)}">${esc(t(`domain.${id}`))}</span>`;

// ---------- 상태 바꾸기와 알림 ----------

function commit(next, { message } = {}) {
  const before = computeStats(state);
  state = next;
  store.save(state);
  const after = computeStats(state);
  const gained = after.totalXp - before.totalXp;
  const notes = [];
  if (message) notes.push(message);
  if (gained > 0) notes.push(t('toast.xp', { n: gained }));
  if (after.overall.level > before.overall.level) notes.push(t('toast.levelUp', { level: after.overall.level }));
  const earned = evaluateAchievements(state, after).filter((a) => a.earned);
  for (const a of earned) {
    if (!lastAchievements.has(a.id)) notes.push(`${a.icon} ${t('toast.achievement', { name: t(`ach.${a.id}.name`) })}`);
  }
  lastAchievements = new Set(earned.map((a) => a.id));
  render();
  if (notes.length) toast(notes.join(' · '));
}

// 브라우저 기본 confirm은 휴대폰·앱 안 화면에서 막히기도 해서, 화면 안 대화상자로 묻는다.
function ask(message) {
  return new Promise((resolve) => {
    const dlg = $('#ask');
    if (!dlg || typeof dlg.showModal !== 'function') { resolve(window.confirm(message)); return; }
    $('#ask-text').textContent = message;
    $('#ask-yes').textContent = t('common.yes');
    $('#ask-no').textContent = t('common.no');
    const done = (value) => () => { dlg.close(); resolve(value); };
    $('#ask-yes').onclick = done(true);
    $('#ask-no').onclick = done(false);
    dlg.oncancel = () => resolve(false);
    dlg.showModal();
    $('#ask-no').focus();
  });
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('coach.copied'));
  } catch {
    toast(t('coach.copyFail'));
  }
}

// ---------- 그리기 ----------

function render() {
  document.documentElement.lang = state.profile.lang;
  document.title = `${t('app.name')} · ${t('app.tagline')}`;
  const stats = computeStats(state);
  $('#shell').innerHTML = `<div class="site-shell-inner"><a class="site-home" href="https://ohhyeongeun.github.io/"><strong>${esc(t('app.portfolio'))}</strong><span> / Agent Academy</span></a><button type="button" class="theme-btn" data-action="theme" aria-label="${esc(t('app.theme'))}" title="${esc(t('app.theme'))}">◐</button></div>`;
  $('.skip').textContent = t('app.skip');
  $('#header').innerHTML = renderHeader(stats);
  $('#nav').innerHTML = TABS.map((id) => `
    <button type="button" class="tab${id === tab ? ' active' : ''}" data-action="tab" data-tab="${id}" ${id === tab ? 'aria-current="page"' : ''}>
      <span aria-hidden="true">${TAB_ICONS[id]}</span><span>${esc(t(`tab.${id}`))}</span>
    </button>`).join('');
  const views = { today: viewToday, quests: viewQuests, habits: viewHabits, reflect: viewReflect, growth: viewGrowth, coach: viewCoach, settings: viewSettings };
  $('#main').innerHTML = views[tab](stats);
}

function renderHeader(stats) {
  const o = stats.overall;
  const name = state.profile.name.trim();
  const mission = state.profile.mission.trim();
  return `
    <div class="brand">
      <h1>${esc(t('app.name'))}</h1>
      <p class="tagline">${esc(name ? t('app.hello', { name }) : t('app.helloAnon'))}</p>
    </div>
    <div class="level" aria-label="${esc(t('app.level', { level: o.level }))}, ${esc(t('app.xpToNext', { n: o.next - o.xp }))}">
      <strong>${esc(t('app.level', { level: o.level }))}</strong>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(o.progress * 100)}"><span style="width:${(o.progress * 100).toFixed(1)}%"></span></div>
      <small>${esc(t('app.xpToNext', { n: o.next - o.xp }))}</small>
    </div>
    <p class="mission">${mission ? `🕯️ ${esc(mission)}` : `<button type="button" class="link" data-action="tab" data-tab="settings">${esc(t('app.missionPrompt'))}</button>`}</p>`;
}

function tipText(tip) {
  if (tip.id === 'reflect' && tip.vars.never) return t('coach.reflectNever');
  const vars = { ...tip.vars };
  if (vars.domain) vars.domain = t(`domain.${vars.domain}`);
  return t(`coach.${tip.id}`, vars);
}

function renderTips() {
  const tips = coachTips(state, today());
  if (!tips.length) return '';
  return `<ul class="tips">${tips.map((tip) => {
    const entry = tip.questTemplate && libraryEntry(tip.questTemplate);
    const text = entry && (entry[state.profile.lang] || entry.ko);
    return `<li><p>${esc(tipText(tip))}</p>${entry ? `<p class="suggest">→ ${esc(text.title)} <button type="button" class="small" data-action="add-template" data-id="${entry.id}">${esc(t('coach.addQuest'))}</button></p>` : ''}</li>`;
  }).join('')}</ul>`;
}

function habitToggle(h, day, label = '') {
  const on = isChecked(h, day);
  return `<button type="button" class="check${on ? ' on' : ''}" data-action="toggle-habit" data-id="${h.id}" data-day="${day}" aria-pressed="${on}" aria-label="${esc(t('habit.check', { date: day, title: h.title }))}" title="${day}">${on ? '✓' : ''}${label}</button>`;
}

function viewToday() {
  const d = today();
  const active = state.quests.filter((q) => !q.completedAt);
  const reflected = !!S.reflectionFor(state, d);
  return `
    <section aria-labelledby="h-habits">
      <h2 id="h-habits">${esc(t('today.habits'))} <small>${d}</small></h2>
      ${state.habits.length ? `<ul class="list">${state.habits.map((h) => `
        <li class="row">${habitToggle(h, d)}<span class="grow">${esc(h.title)}${h.cue ? `<small class="muted"> · ${esc(h.cue)}</small>` : ''}</span>
        <small>${esc(t('habit.streak', { n: dailyStreak(h.checks, d) }))}</small></li>`).join('')}</ul>`
        : `<p class="empty">${esc(t('today.noHabits'))}</p>`}
    </section>
    <section aria-labelledby="h-q">
      <h2 id="h-q">${esc(t('today.quests'))}</h2>
      ${active.length ? `<ul class="cards">${active.slice(0, 3).map(questCard).join('')}</ul>` : `<p class="empty">${esc(t('today.noQuests'))}</p>`}
    </section>
    <section aria-labelledby="h-tips">
      <h2 id="h-tips">${esc(t('today.tips'))}</h2>
      ${renderTips()}
      <p>${reflected ? `✓ ${esc(t('today.reflected'))}` : `<button type="button" class="primary" data-action="tab" data-tab="reflect">📓 ${esc(t('today.reflect'))}</button>`}</p>
    </section>`;
}

function questCard(q) {
  const xp = questXpTotal(q);
  const tags = [
    ...q.domains.map(domainChip),
    isCrossDomain(q) ? `<span class="tag">🔗 ${esc(t('quest.cross'))}</span>` : '',
    q.forOthers ? `<span class="tag">🤝 ${esc(t('quest.others'))}</span>` : '',
    ...q.virtues.map((v) => `<span class="tag">${esc(t(`virtue.${v}`))}</span>`),
  ].join('');
  const steps = q.steps.length ? `<ul class="steps">${q.steps.map((s, i) => `
    <li><label><input type="checkbox" data-action="toggle-step" data-id="${q.id}" data-index="${i}" ${s.done ? 'checked' : ''} ${q.completedAt ? 'disabled' : ''}> ${esc(s.text)}</label></li>`).join('')}</ul>` : '';
  const body = q.completedAt
    ? `<p class="muted">✓ ${q.completedAt}${q.learned ? ` · ${esc(t('quest.learned'))}: ${esc(q.learned)}` : ''}</p>
       <div class="actions"><button type="button" class="small" data-action="reopen" data-id="${q.id}">${esc(t('quest.reopen'))}</button>
       <button type="button" class="small danger" data-action="delete-quest" data-id="${q.id}">${esc(t('quest.delete'))}</button></div>`
    : completing === q.id ? completeForm(q) : `
      <details class="buddy"><summary>🤖 ${esc(t('quest.buddy'))}</summary>
        ${['tutor', 'quiz', 'connect'].map((r) => `<button type="button" class="small" data-action="copy-buddy" data-id="${q.id}" data-role="${r}">${esc(t(`quest.buddy.${r}`))}</button>`).join(' ')}
      </details>
      <div class="actions"><button type="button" class="primary" data-action="start-complete" data-id="${q.id}">${esc(t('quest.complete'))}</button>
      <button type="button" class="small danger" data-action="delete-quest" data-id="${q.id}">${esc(t('quest.delete'))}</button></div>`;
  return `<li class="card"><div class="card-head"><h3>${esc(q.title)}</h3><span class="xp">${esc(t('quest.xp', { n: xp }))}</span></div>
    <div class="tags">${tags}</div>${steps}${body}</li>`;
}

function completeForm(q) {
  return `<form class="complete" data-form="complete" data-id="${q.id}">
    <h4>${esc(t('quest.completeTitle'))}</h4>
    <label>${esc(t('quest.learned'))}<textarea name="learned" rows="3" maxlength="2000" placeholder="${esc(t('quest.learnedPh'))}">${esc(q.learned)}</textarea></label>
    <fieldset><legend>${esc(t('quest.aiRole'))}</legend>
      ${['none', 'tutor', 'answer'].map((r) => `<label class="inline"><input type="radio" name="aiRole" value="${r}" ${q.aiRole === r ? 'checked' : ''}> ${esc(t(`quest.ai.${r}`))}</label>`).join('')}
    </fieldset>
    <div class="actions"><button type="submit" class="primary">${esc(t('quest.confirm'))}</button>
    <button type="button" data-action="cancel-complete">${esc(t('quest.cancel'))}</button></div>
  </form>`;
}

function domainCheckboxes(name, max = 3) {
  return DOMAIN_IDS.map((d) => `<label class="inline chipbox" style="--c:${domainColor(d)}"><input type="checkbox" name="${name}" value="${d}" data-max="${max}"> ${esc(t(`domain.${d}`))}<small class="muted"> ${esc(t(`domainDesc.${d}`))}</small></label>`).join('');
}
function virtueCheckboxes(name) {
  return VIRTUES.map((v) => `<label class="inline"><input type="checkbox" name="${name}" value="${v}"> ${esc(t(`virtue.${v}`))}</label>`).join('');
}

function viewQuests() {
  const active = state.quests.filter((q) => !q.completedAt);
  const done = state.quests.filter((q) => q.completedAt).sort((a, b) => (a.completedAt < b.completedAt ? 1 : -1));
  const lang = state.profile.lang;
  const pathway = pathwayProgress(state.quests);
  const next = pathway.find(p => !p.done);
  const finished = pathway.filter(p => p.done).length;
  return `
    <section aria-labelledby="h-academy" class="academy-panel">
      <p class="academy-kicker">Agent Academy</p>
      <h2 id="h-academy">${esc(t('academy.title'))}</h2>
      <p class="academy-intro">${esc(t('academy.intro'))}</p>
      <div class="academy-progress"><p>${esc(t('academy.progress', {n:finished}))}</p>
      <div class="bar" role="progressbar" aria-label="${esc(t('academy.progress',{n:finished}))}" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${finished}"><span style="width:${finished/6*100}%"></span></div></div>
      <div class="actions wrap">${next && !next.started ? `<button type="button" class="primary" data-action="add-template" data-id="${next.id}">${esc(t('academy.next'))}</button>` : ''}
      <button type="button" data-action="academy-prompt">${esc(t('academy.prompt'))}</button></div>
      <p class="muted">${esc(t('academy.rubric'))}</p>
      <ol class="academy-stages">${ACADEMY.map((e,i)=>{const p=pathway.find(v=>v.id===e.id), tx=e[lang]||e.ko, status=p.done?'done':p.started?'started':'pending';return `<li class="academy-stage" data-state="${status}"><span class="stage-index">${String(i+1).padStart(2,'0')}</span><strong>${esc(tx.title.replace(/^\d+\s*·\s*/, ''))}</strong><span class="stage-status">${esc(t('academy.'+status))}</span></li>`;}).join('')}</ol>
      <details><summary>${esc(t('academy.sources'))}</summary><p><a href="https://www.snufixers.com/#Activities" rel="noopener noreferrer">SNU FIXERS</a> · <a href="https://www.mcsa.or.kr/" rel="noopener noreferrer">MCSA</a> · <a href="https://cba.snu.ac.kr/campus/activities/club" rel="noopener noreferrer">SNU clubs</a> · <a href="https://cba.snu.ac.kr/academics/undergraduate/curriculum/03" rel="noopener noreferrer">SNU curriculum</a> · <a href="https://taejae.ac.kr/academics/how-learn" rel="noopener noreferrer">Taejae</a> · <a href="https://www.minerva.edu/four-year-curriculum/" rel="noopener noreferrer">Minerva</a></p></details>
    </section>
    <section aria-labelledby="h-new-q">
      <details ${state.quests.length ? '' : 'open'}><summary><h2 id="h-new-q">➕ ${esc(t('quest.new'))}</h2></summary>
      <form data-form="quest" class="stack">
        <label>${esc(t('quest.name'))}<input name="title" required maxlength="200" placeholder="${esc(t('quest.namePh'))}"></label>
        <fieldset><legend>${esc(t('quest.domains'))}</legend>${domainCheckboxes('domains')}</fieldset>
        <fieldset><legend>${esc(t('quest.virtues'))}</legend>${virtueCheckboxes('virtues')}</fieldset>
        <label>${esc(t('quest.difficulty'))}<select name="difficulty">${[1, 2, 3].map((n) => `<option value="${n}">${esc(t(`quest.diff${n}`))}</option>`).join('')}</select></label>
        <label class="inline"><input type="checkbox" name="forOthers"> ${esc(t('quest.forOthers'))}</label>
        <label>${esc(t('quest.steps'))}<textarea name="steps" rows="3"></textarea></label>
        <p class="error" role="alert" hidden></p>
        <button type="submit" class="primary">${esc(t('quest.add'))}</button>
      </form></details>
    </section>
    <section aria-labelledby="h-active"><h2 id="h-active">${esc(t('quest.active'))}</h2>
      ${active.length ? `<ul class="cards">${active.map(questCard).join('')}</ul>` : `<p class="empty">${esc(t('quest.none'))}</p>`}</section>
    <section aria-labelledby="h-lib"><h2 id="h-lib">📚 ${esc(t('quest.library'))}</h2>
      <p class="muted">${esc(t('quest.libraryHint'))}</p>
      <ul class="list">${QUEST_LIBRARY.map((e) => {
        const tx = e[lang] || e.ko;
        return `<li class="row"><span class="grow">${esc(tx.title)}<br>${e.domains.map(domainChip).join('')}${e.forOthers ? ` <span class="tag">🤝 ${esc(t('quest.others'))}</span>` : ''}</span>
          <button type="button" class="small" data-action="add-template" data-id="${e.id}">${esc(t('quest.addFromLibrary'))}</button></li>`;
      }).join('')}</ul></section>
    <section aria-labelledby="h-done"><details><summary><h2 id="h-done">${esc(t('quest.done'))} (${done.length})</h2></summary>
      ${done.length ? `<ul class="cards">${done.map(questCard).join('')}</ul>` : `<p class="empty">${esc(t('quest.none'))}</p>`}</details></section>`;
}

function viewHabits() {
  const d = today();
  const days = lastNDays(d, 14);
  return `
    <section aria-labelledby="h-new-h">
      <details ${state.habits.length ? '' : 'open'}><summary><h2 id="h-new-h">➕ ${esc(t('habit.new'))}</h2></summary>
      <p class="muted">${esc(t('habit.hint'))}</p>
      <form data-form="habit" class="stack">
        <label>${esc(t('habit.name'))}<input name="title" required maxlength="200" placeholder="${esc(t('habit.namePh'))}"></label>
        <label>${esc(t('habit.domain'))}<select name="domain">${DOMAIN_IDS.map((x) => `<option value="${x}">${esc(t(`domain.${x}`))}</option>`).join('')}</select></label>
        <label>${esc(t('habit.virtue'))}<select name="virtue"><option value="">${esc(t('habit.noVirtue'))}</option>${VIRTUES.map((v) => `<option value="${v}">${esc(t(`virtue.${v}`))}</option>`).join('')}</select></label>
        <label>${esc(t('habit.target'))}<select name="target">${[7, 6, 5, 4, 3, 2, 1].map((n) => `<option value="${n}">${esc(n === 7 ? t('habit.daily') : t('habit.perWeek', { n }))}</option>`).join('')}</select></label>
        <label>${esc(t('habit.cue'))}<input name="cue" maxlength="200" placeholder="${esc(t('habit.cuePh'))}"></label>
        <p class="error" role="alert" hidden></p>
        <button type="submit" class="primary">${esc(t('habit.add'))}</button>
      </form></details>
    </section>
    <section aria-labelledby="h-hl"><h2 id="h-hl">${esc(t('habit.title'))}</h2>
      ${state.habits.length ? `<ul class="cards">${state.habits.map((h) => {
        const daily = h.targetPerWeek === 7;
        const streak = daily ? t('habit.streak', { n: dailyStreak(h.checks, d) }) : t('habit.weekStreak', { n: weeklyStreak(h.checks, h.targetPerWeek, d) });
        return `<li class="card">
          <div class="card-head"><h3>${esc(h.title)}</h3>${habitToggle(h, d)}</div>
          <div class="tags">${domainChip(h.domain)}${h.virtue ? `<span class="tag">${esc(t(`virtue.${h.virtue}`))}</span>` : ''}<span class="tag">${esc(daily ? t('habit.daily') : t('habit.perWeek', { n: h.targetPerWeek }))}</span></div>
          ${h.cue ? `<p class="muted">⏰ ${esc(h.cue)}</p>` : ''}
          <p class="meters">🔥 ${esc(streak)} · ${esc(t('habit.best', { n: bestStreak(h.checks) }))} · ${esc(t('habit.thisWeek', { n: countInWeek(h.checks, d), target: h.targetPerWeek }))} · 💪 ${esc(t('habit.strength', { n: Math.round(habitStrength(h, d) * 100) }))}</p>
          <div class="grid14" role="group" aria-label="${esc(t('habit.last14'))}">${days.map((day) => habitToggle(h, day)).join('')}</div>
          <div class="actions"><button type="button" class="small danger" data-action="delete-habit" data-id="${h.id}">${esc(t('habit.delete'))}</button></div>
        </li>`;
      }).join('')}</ul>` : `<p class="empty">${esc(t('today.noHabits'))}</p>`}
    </section>`;
}

let reflectDate = null;
function viewReflect() {
  const d = reflectDate || today();
  const r = S.reflectionFor(state, d) || {};
  const streak = reflectionStreak(state, today());
  const past = [...state.reflections].reverse().slice(0, 30);
  const field = (k) => `<label>${esc(t(`reflect.${k}`))}<textarea name="${k}" rows="2" maxlength="2000">${esc(r[k] || '')}</textarea></label>`;
  return `
    <section aria-labelledby="h-r"><h2 id="h-r">${esc(t('reflect.title'))}</h2>
      <p class="muted">${esc(t('reflect.hint'))}${streak ? ` ${esc(t('reflect.streak', { n: streak }))}` : ''}</p>
      <form data-form="reflect" class="stack">
        <label>${esc(t('reflect.date'))}<input type="date" name="date" value="${d}" max="${today()}" data-action="reflect-date"></label>
        ${['gratitude', 'learned', 'kindness', 'tomorrow'].map(field).join('')}
        <fieldset><legend>${esc(t('reflect.virtues'))}</legend>${VIRTUES.map((v) => `<label class="inline"><input type="checkbox" name="virtues" value="${v}" ${(r.virtues || []).includes(v) ? 'checked' : ''}> ${esc(t(`virtue.${v}`))}</label>`).join('')}</fieldset>
        <button type="submit" class="primary">${esc(t('reflect.save'))}</button>
      </form>
    </section>
    <section aria-labelledby="h-rp"><details><summary><h2 id="h-rp">${esc(t('reflect.past'))} (${state.reflections.length})</h2></summary>
      <ul class="list">${past.map((x) => `<li><button type="button" class="link" data-action="open-reflection" data-day="${x.date}">${x.date}</button> ${esc(x.learned || x.gratitude || '')}</li>`).join('')}</ul>
    </details></section>`;
}

// Keep chart geometry in SVG, but text in normal HTML so translated labels
// wrap at narrow widths and browser zoom instead of being clipped by viewBox.
function radarSvg(stats) {
  const size = 220;
  const c = size / 2;
  const R = 94;
  const val = Object.fromEntries(DOMAIN_IDS.map((d) => { const l = levelFromXp(stats.domainXp[d]); return [d, stats.domainXp[d] > 0 ? l.level - 1 + l.progress + 0.15 : 0]; }));
  const maxLv = Math.max(3, ...Object.values(val));
  const pt = (i, r) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / DOMAIN_IDS.length;
    return [c + r * Math.cos(a), c + r * Math.sin(a)];
  };
  const rings = [0.25, 0.5, 0.75, 1].map((f) => `<polygon points="${DOMAIN_IDS.map((_, i) => pt(i, R * f).join(',')).join(' ')}" class="ring"/>`).join('');
  const shape = DOMAIN_IDS.map((d, i) => pt(i, (R * val[d]) / maxLv).join(',')).join(' ');
  const marks = DOMAIN_IDS.map((d,i) => {
    const [x,y] = pt(i,R);
    return `<circle cx="${x}" cy="${y}" r="3" fill="${domainColor(d)}"/>`;
  }).join('');
  const labels = DOMAIN_IDS.map((d,i) =>
    `<div class="radar-label radar-label-${i}" data-domain="${d}" aria-hidden="true"><span>${esc(t(`domain.${d}`))}</span><small>Lv ${stats.domainLevels[d]}</small></div>`).join('');
  const description = `${t('growth.radar')}: ${DOMAIN_IDS.map((d) => `${t(`domain.${d}`)} ${stats.domainLevels[d]}`).join(', ')}`;
  return `<div class="radar-layout" role="img" aria-label="${esc(description)}">
    <svg viewBox="0 0 ${size} ${size}" class="radar" aria-hidden="true">
      ${rings}<polygon points="${shape}" class="shape"/>${marks}</svg>${labels}</div>`;
}

function viewGrowth(stats) {
  const ach = evaluateAchievements(state, stats);
  const maxV = Math.max(1, ...Object.values(stats.virtues));
  return `
    <section aria-labelledby="h-g"><h2 id="h-g">${esc(t('growth.title'))}</h2>
      <div class="growth-top">
        ${radarSvg(stats)}
        <div>
          <p class="big">${Math.round(stats.balance * 100)}<small>/100</small></p>
          <p><strong>${esc(t('growth.balance'))}</strong><br><small class="muted">${esc(t('growth.balanceHelp'))}</small></p>
          <p class="muted">${esc(t('growth.stats', { q: stats.questsDone, c: stats.crossQuests, o: stats.forOthers, h: stats.habitChecks, r: stats.reflections, d: stats.activeDays }))}</p>
        </div>
      </div>
    </section>
    <section aria-labelledby="h-gd"><h2 id="h-gd">${esc(t('growth.domains'))}</h2>
      <ul class="bars">${DOMAIN_IDS.map((d) => {
        const lv = levelFromXp(stats.domainXp[d]);
        return `<li><span class="label">${esc(t(`domain.${d}`))}</span><span class="bar"><span style="width:${(lv.progress * 100).toFixed(1)}%;background:${domainColor(d)}"></span></span><span>Lv ${lv.level} · ${stats.domainXp[d]} XP</span></li>`;
      }).join('')}</ul>
    </section>
    <section aria-labelledby="h-gv"><h2 id="h-gv">${esc(t('growth.virtues'))}</h2>
      <p class="muted">${esc(t('growth.virtuesHelp'))}</p>
      <ul class="bars">${VIRTUES.map((v) => `<li><span class="label">${esc(t(`virtue.${v}`))}</span><span class="bar"><span style="width:${((stats.virtues[v] / maxV) * 100).toFixed(1)}%"></span></span><span>${stats.virtues[v]}</span></li>`).join('')}</ul>
    </section>
    <section aria-labelledby="h-ga"><h2 id="h-ga">${esc(t('growth.achievements'))}</h2>
      <ul class="badges">${ach.map((a) => `<li class="${a.earned ? 'earned' : 'locked'}"><span class="icon" aria-hidden="true">${a.earned ? a.icon : '🔒'}</span><strong>${esc(t(`ach.${a.id}.name`))}</strong><small>${esc(t(`ach.${a.id}.desc`))}</small><span class="sr-only">${a.earned ? '✓' : '—'}</span></li>`).join('')}</ul>
    </section>`;
}

let includeNotes = false;
function viewCoach() {
  const prompt = weeklyCoachPrompt(state, today(), t, { includeNotes });
  return `
    <section aria-labelledby="h-c1"><h2 id="h-c1">${esc(t('coach.offline'))}</h2>
      <p class="muted">${esc(t('coach.offlineHint'))}</p>${renderTips()}</section>
    <section aria-labelledby="h-c2"><h2 id="h-c2">${esc(t('coach.weekly'))}</h2>
      <p class="muted">${esc(t('coach.weeklyHint'))}</p>
      <label class="inline"><input type="checkbox" data-action="include-notes" ${includeNotes ? 'checked' : ''}> ${esc(t('coach.includeNotes'))}</label>
      <textarea id="coach-prompt" rows="12" readonly>${esc(prompt)}</textarea>
      <button type="button" class="primary" data-action="copy-prompt">📋 ${esc(t('coach.copy'))}</button>
    </section>
    <section aria-labelledby="h-c3"><h2 id="h-c3">${esc(t('coach.principles'))}</h2>
      <ol>${[1, 2, 3, 4, 5].map((n) => `<li>${esc(t(`coach.p${n}`))}</li>`).join('')}</ol>
    </section>`;
}

function viewSettings() {
  const p = state.profile;
  return `
    <section aria-labelledby="h-s"><h2 id="h-s">${esc(t('settings.title'))}</h2>
      <form data-form="settings" class="stack">
        <label>${esc(t('settings.name'))}<input name="name" maxlength="60" value="${esc(p.name)}" autocomplete="nickname"></label>
        <label>${esc(t('settings.mission'))}<textarea name="mission" rows="2" maxlength="500" placeholder="${esc(t('settings.missionPh'))}">${esc(p.mission)}</textarea></label>
        <label>${esc(t('settings.lang'))}<select name="lang">${LANGUAGES.map((l) => `<option value="${l.id}" ${l.id === p.lang ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}</select></label>
        <button type="submit" class="primary">${esc(t('settings.save'))}</button>
      </form>
    </section>
    <section aria-labelledby="h-sd"><h2 id="h-sd">${esc(t('settings.data'))}</h2>
      <p class="muted">🔒 ${esc(t('settings.privacy'))}</p>
      <div class="actions wrap">
        <button type="button" data-action="export">${esc(t('settings.export'))}</button>
        <label class="button">${esc(t('settings.import'))}<input type="file" accept="application/json,.json" data-action="import" class="sr-only"></label>
        <button type="button" data-action="report">${esc(t('settings.report'))}</button>
        <button type="button" data-action="demo">${esc(t('settings.demo'))}</button>
        <button type="button" class="danger" data-action="reset">${esc(t('settings.reset'))}</button>
      </div>
    </section>
    <section aria-labelledby="h-ph"><h2 id="h-ph">${esc(t('phil.title'))}</h2>
      <p class="muted">${esc(t('phil.intro'))}</p>
      <ul>${['dewey', 'aristotle', 'consilience', 'whole', 'hongik', 'sdt', 'scaffold'].map((k) => `<li>${esc(t(`phil.${k}`))}</li>`).join('')}</ul>
      <p class="muted">${esc(t('settings.about'))}</p>
    </section>`;
}

// ---------- 입력 ----------

function formValues(form) {
  const fd = new FormData(form);
  return { get: (k) => (fd.get(k) ?? '').toString().trim(), all: (k) => fd.getAll(k).map(String), has: (k) => fd.has(k) };
}

function showError(form, msg) {
  const el = form.querySelector('.error');
  if (el) { el.textContent = msg; el.hidden = false; }
}

document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.matches('input[type=checkbox], input[type=file], input[type=date]')) return;
  const { action, id } = el.dataset;
  const d = today();
  switch (action) {
    case 'theme': toggleTheme(); break;
    case 'tab':
      tab = el.dataset.tab;
      history.replaceState(null, '', `#${tab}`);
      completing = null;
      render();
      $('#main').focus();
      window.scrollTo(0, 0);
      break;
    case 'toggle-habit': commit(S.toggleHabit(state, id, el.dataset.day)); break;
    case 'add-template': {
      const entry = libraryEntry(id);
      if (entry) commit(S.addQuest(state, questFromTemplate(entry, state.profile.lang, uid), d));
      break;
    }
    case 'start-complete': completing = id; render(); $('textarea[name=learned]')?.focus(); break;
    case 'cancel-complete': completing = null; render(); break;
    case 'reopen': commit(S.reopenQuest(state, id)); break;
    case 'delete-quest': if (await ask(t('quest.confirmDelete'))) commit(S.deleteQuest(state, id)); break;
    case 'delete-habit': if (await ask(t('habit.confirmDelete'))) commit(S.deleteHabit(state, id)); break;
    case 'copy-buddy': {
      const q = state.quests.find((x) => x.id === id);
      if (q) copyText(studyBuddyPrompt(q, el.dataset.role, t));
      break;
    }
    case 'academy-prompt': copyText(academyPrompt(state.profile.lang)); break;
    case 'copy-prompt': copyText($('#coach-prompt').value); break;
    case 'open-reflection': reflectDate = el.dataset.day; render(); break;
    case 'export': download(`jeonin-quest-backup-${d}.json`, store.makeBackup(state), 'application/json'); break;
    case 'report': download(`jeonin-quest-report-${d}.md`, weeklyReport(state, d, t), 'text/markdown'); break;
    case 'demo':
      if (await ask(t('settings.demoConfirm'))) { commit(S.sanitizeState(demoState(d, state.profile.lang))); }
      break;
    case 'reset':
      if (await ask(t('settings.resetConfirm'))) { const lang = state.profile.lang; commit(S.setProfile(store.clear(), { lang })); }
      break;
    default: break;
  }
});

document.addEventListener('change', async (ev) => {
  const el = ev.target;
  const action = el.dataset?.action;
  if (action === 'toggle-step') commit(S.toggleStep(state, el.dataset.id, Number(el.dataset.index)));
  else if (action === 'include-notes') { includeNotes = el.checked; render(); }
  else if (action === 'reflect-date') { reflectDate = el.value || null; render(); }
  else if (action === 'import' && el.files?.[0]) {
    try {
      const next = store.parseBackup(await el.files[0].text());
      if (await ask(t('settings.importConfirm'))) {
        t = makeT(next.profile.lang);
        commit(next, { message: t('settings.importDone') });
      }
    } catch {
      toast(t('settings.importFail'));
    }
    el.value = '';
  } else if (el.name === 'domains' && el.checked) {
    // 영역은 최대 3개
    const boxes = [...el.form.querySelectorAll('input[name=domains]:checked')];
    if (boxes.length > Number(el.dataset.max || 3)) el.checked = false;
  }
});

document.addEventListener('submit', (ev) => {
  const form = ev.target;
  ev.preventDefault();
  const v = formValues(form);
  const d = today();
  switch (form.dataset.form) {
    case 'quest': {
      const title = v.get('title');
      const domains = v.all('domains');
      if (!title) return showError(form, t('quest.errTitle'));
      if (!domains.length) return showError(form, t('quest.errDomain'));
      const steps = v.get('steps').split('\n').map((s) => s.trim()).filter(Boolean).map((text) => ({ text, done: false }));
      commit(S.addQuest(state, {
        id: uid('q'), title, domains, virtues: v.all('virtues'), difficulty: Number(v.get('difficulty')) || 1,
        forOthers: v.has('forOthers'), steps,
      }, d));
      break;
    }
    case 'complete': {
      const id = form.dataset.id;
      completing = null;
      commit(S.completeQuest(state, id, d, { learned: v.get('learned'), aiRole: v.get('aiRole') || 'none' }));
      break;
    }
    case 'habit': {
      const title = v.get('title');
      if (!title) return showError(form, t('habit.errTitle'));
      commit(S.addHabit(state, {
        id: uid('h'), title, domain: v.get('domain'), virtue: v.get('virtue') || null,
        targetPerWeek: Number(v.get('target')) || 7, cue: v.get('cue'),
      }, d));
      break;
    }
    case 'reflect': {
      const date = v.get('date') || d;
      commit(S.saveReflection(state, {
        date, gratitude: v.get('gratitude'), learned: v.get('learned'), kindness: v.get('kindness'),
        tomorrow: v.get('tomorrow'), virtues: v.all('virtues'),
      }), { message: t('reflect.saved') });
      break;
    }
    case 'settings': {
      const lang = v.get('lang') || 'ko';
      t = makeT(lang);
      commit(S.setProfile(state, { name: v.get('name'), mission: v.get('mission'), lang }), { message: t('settings.saved') });
      break;
    }
    default: break;
  }
  return undefined;
});

window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (TABS.includes(h) && h !== tab) { tab = h; render(); }
});

render();
