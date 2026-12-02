// The improver's one screen: the stat check, the status window with the 3D figure, the tests, the history,
// and how the stats work. Views return HTML strings; data-action buttons and forms call commands in app.js.

import { dayText, esc } from './format.js';
import { figureView } from './figure.js';
import { checkLine, lastResults, statRows, wellbeingNote } from './stats.js';

const table = (label, head, rows) => `
  <div class="health-table" tabindex="0" role="region" aria-label="${esc(label)}">
    <table><thead><tr>${head.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody></table>
  </div>`;
const field = (label, name, attrs = '') => `<div class="field"><label>${esc(label)} <input name="${name}" autocomplete="off" ${attrs}></label></div>`;
const fold = (key, summary, body) => `<details class="fold" data-key="${esc(key)}"><summary>${esc(summary)}</summary><div class="fold-body">${body}</div></details>`;

const statRow = (r) => `
  <li class="sw-row ${r.measured ? '' : 'unmeasured'}">
    <span class="sw-abbr">${esc(r.id)}</span>
    <span class="sw-name">${esc(r.name)}</span>
    <span class="sw-value">${r.rating ?? '?'}${r.change ? ` <small class="sw-gain">${r.change > 0 ? '+' : ''}${r.change}</small>` : ''}</span>
    <span class="sw-note">${esc(r.note)}</span>
    ${r.aim ? `<span class="sw-aim">${esc(r.aim)}</span>` : ''}
  </li>`;

function checkBanner(f) {
  const c = checkLine(f);
  return `<section class="banner check-banner ${c.tone}">
    <div><p class="label">Stat check</p><h2>${esc(c.title)}</h2><p>${esc(c.text)}</p></div>
  </section>`;
}

// When the tracker cannot be reached, say what that means for the stats.
const trackerNote = (t) => (t.ok ? '' : `<section class="banner warn"><p class="label">Tracker not reached</p>
  <p>The stats use your tests only. Food, sleep, training, study, spending and grades come from the tracker at <code>${esc(t.url)}</code>. Start it, then reload.</p></section>`);

export function pageView(data, state) {
  const f = data.status, g = data.guide;
  const rows = statRows(f);
  const scene = state.scene === 'mind' ? 'mind' : 'body';
  const usable = (t) => !t.needs || t.needs.some((n) => data.gear.includes(n));
  const last = lastResults(f);
  const care = wellbeingNote(f);
  const sceneButton = (id, label) => `<button type="button" class="sw-scene" data-action="setScene" data-scene="${id}" aria-pressed="${scene === id}">${label}</button>`;
  const testRow = (t) => {
    const l = last[t.id];
    return `<li class="check-test">
      <span class="ct-name"><b>${esc(t.stat)}</b> ${esc(t.name)}</span>
      <span class="ct-last">${l ? `${l.value} ${esc(t.unit)} · ${esc(dayText(l.date))}` : 'Not done yet'}</span>
      ${t.kind === 'number'
        ? `<form class="ct-form" data-action="logTest"><input type="hidden" name="test" value="${esc(t.id)}">
            <input name="value" inputmode="decimal" required aria-label="${esc(`${t.name}, in ${t.unit}`)}" placeholder="${esc(t.unit)}">
            <button class="btn primary" type="submit">Save</button></form>`
        : `<button type="button" class="btn primary" data-action="startTest" data-test="${esc(t.id)}">Start${t.minutes ? ` · ${t.minutes} min` : ''}</button>`}
      ${t.about && t.kind === 'number' ? `<span class="ct-about note">${esc(t.about)}</span>` : ''}
    </li>`;
  };
  const group = (area) => g.tests.filter((t) => usable(t) && g.stats.find((s) => s.id === t.stat)?.area === area);
  const later = g.tests.filter((t) => !usable(t));
  return `
    ${trackerNote(data.tracker)}
    ${checkBanner(f)}
    <section class="status-window ${scene === 'mind' ? 'mind' : ''}" aria-labelledby="sw-title">
      <header class="sw-head">
        <p class="sw-tag">Status</p>
        <h2 id="sw-title"><span class="sw-level">Lv. ${f.level}</span> <span class="sw-title">${esc(f.title)}</span></h2>
        <p class="sw-sub">${f.check.provisional ? 'Provisional' : `Check ${f.check.number}`} · ${f.rated} of ${f.stats.length} stats rated${f.nextTitle ? ` · ${f.nextTitle.away} levels to ${esc(f.nextTitle.title)}` : ''}</p>
      </header>
      <div class="sw-scenes" role="group" aria-label="Show the stats of">${sceneButton('body', 'Body')}${sceneButton('mind', 'Mind')}</div>
      ${figureView(f.stats)}
      <ul class="sw-stats" data-area="body">${rows.filter((r) => r.area === 'body').map(statRow).join('')}</ul>
      <ul class="sw-stats" data-area="mind">${rows.filter((r) => r.area === 'mind').map(statRow).join('')}</ul>
      <footer class="sw-foot">
        ${f.plan ? `<span>Streak <b>${f.plan.streak}</b></span><span>Plan <b>${f.plan.done}/${f.plan.of}</b></span>` : ''}
        <span>Next check <b>${f.check.next ? esc(dayText(f.check.next)) : 'not set'}</b></span>
      </footer>
    </section>
    ${care ? `<section class="banner care"><p>${esc(care)}</p></section>` : ''}

    <section class="card">
      <h2>The tests</h2>
      <p class="note">Do them on a stat check day (Day 1, then every ${g.checkEvery} days). Your best result in the ${g.checkEvery} days up to the check sets the rating; a test you skip keeps its last result. Mind tests run here, in a few minutes each.</p>
      <h3>Body</h3><ul class="check-tests">${group('body').map(testRow).join('')}</ul>
      <h3>Mind</h3><ul class="check-tests">${group('mind').map(testRow).join('')}</ul>
      ${later.length ? `<p class="note">With a gym or a pull-up bar (tick it in the tracker, Health, Physical, Equipment): ${later.map((t) => esc(t.name.toLowerCase())).join('; ')}. Each joins its stat when you record it.</p>` : ''}
    </section>

    <section class="card">
      <h2>Test history</h2>
      ${f.tests.length === 0 ? '<p class="note">No tests yet.</p>' : `<ul class="list">${f.tests.map((t) => {
        const test = g.tests.find((x) => x.id === t.test);
        return `<li><span>${esc(test?.name ?? t.test)} <span class="dim">· ${esc(dayText(t.date))}</span></span>
          <span class="end">${t.value} ${esc(test?.unit ?? '')} <button type="button" class="link danger" data-action="deleteTest" data-id="${t.id}" aria-label="Remove this test">Remove</button></span></li>`;
      }).join('')}</ul>`}
    </section>

    <section class="card">
      <h2>How the stats work</h2>
      <p class="note">Each stat is a rating from 1 to ${g.ratingMax}: 1 is the very start, ${g.ratingMax} is the best in the world. A stat is rated once you do one of its tests. Then daily life from the tracker moves it: food, sleep, training, study, spending and grades each count as one part, and a test counts 3 parts. It changes only at a stat check, so it can go down too. Your level is the average of your rated stats. Titles: ${g.titles.map(([lv, name]) => `${esc(name)} (${lv})`).join(', ')}.</p>
      ${table('What each stat is made of', ['Stat', 'Made of', 'What it means'], rows.map((r) => `<tr><th scope="row">${esc(r.id)} · ${esc(r.name)}</th><td>${esc(r.how)}</td><td>${esc(r.why)}</td></tr>`))}
      ${table('What a body rating can do', ['Test', ...g.scale.ratings.map(String)], g.scale.rows.map((t) => `<tr><th scope="row">${esc(t.name)} (${esc(t.unit)})${t.gym ? ' <span class="dim">· gym</span>' : ''}</th>${t.values.map((v) => `<td>${v}</td>`).join('')}</tr>`))}
      ${fold('past-best', 'Your old records', `
        <p class="note">Your best from before, if you remember it. It shows next to each stat as the rating it would give, so you can see what you are working back to.</p>
        <form class="form" data-action="savePastBest">
          ${g.tests.filter((t) => t.kind === 'number' && t.can).map((t) => field(`${t.name} (${t.unit})`, `past:${t.id}`, `inputmode="decimal" value="${data.pastBest[t.id] ?? ''}"`)).join('')}
          <button class="btn primary" type="submit">Save old records</button>
        </form>`)}
    </section>`;
}
