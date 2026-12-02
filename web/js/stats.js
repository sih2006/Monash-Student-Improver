// The text for the status window, the stat check and the wellbeing note. Pure functions, tested without a browser.

const short = (name) => name.split(',')[0].split(' (')[0];
const join = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

// Each stat is a rating from 1 to 99, set at the last stat check, made from its tests and from daily life in the
// tracker. The note lists every part; body stats also say what you should manage at your best (set a little high).
export function statRows(f) {
  return f.stats.map((s) => {
    const parts = s.parts.map((p) => (p.test ? `${short(p.label)}: ${p.value} ${p.unit} = ${p.rating}` : `${p.label}: ${p.detail} = ${p.rating}`));
    if (!s.measured) parts.unshift('Not rated yet: do one of its tests');
    for (const t of s.tests) if (t.pastRating !== null) parts.push(`old record ${t.pastBest} ${t.unit} = ${t.pastRating}`);
    if (s.now !== null && s.now !== s.rating) parts.push(`a check today would give ${s.now}`);
    const texts = s.aims.map((a) => a.text);
    const aim = !texts.length ? ''
      : s.measured ? `At your current stats you should be able to ${join(texts)} if you give it everything.`
        : `At your level, your first test should reach: ${join(texts)}.`;
    return { id: s.id, name: s.name, area: s.area, rating: s.rating, change: s.change, now: s.now, note: parts.join(' · '), aim,
      how: s.how, why: s.why, percent: s.rating ?? 0, measured: s.measured };
  });
}

// The last result of each test (tests come newest first).
export function lastResults(f) {
  const last = {};
  for (const t of f.tests) if (!last[t.test]) last[t.test] = t;
  return last;
}

// A gentle word when the last wellbeing check was low. Never a diagnosis.
export function wellbeingNote(f) {
  const who5 = lastResults(f).who5;
  return who5 && who5.value < 50
    ? 'Your last wellbeing check was under 50. That can mean a hard stretch. Talking to someone helps, and it is not only for a crisis: Monash University Malaysia has a free, private counselling service for students.'
    : '';
}

// One line about the stat checks: when the next one is, or that it is today.
export function checkLine(f) {
  const c = f.check;
  if (!c.next) return { title: 'No stat checks yet', text: 'Set your start day in the tracker (Health, Physical, Plan). The first stat check is Day 1, then every 2 weeks.', tone: '' };
  if (c.today) return { title: 'Stat check today', text: `Do the tests below. Results from the next ${c.grace} days still count for this check.`, tone: 'warn' };
  const when = c.inDays === 1 ? 'tomorrow' : `in ${c.inDays} days`;
  if (c.provisional) return { title: `First stat check ${when}`, text: 'Until then your stats are provisional: they show what today’s tests would give.', tone: '' };
  return { title: `Next stat check ${when}`, text: `Your stats are from check ${c.number}. Tests you do before the next one count towards it.`, tone: '' };
}
