/* RCL site — renders everything from window.RCL (data.js, exported from the Clipwarden bot) */
(() => {
const D = window.RCL;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const club = (id) => D.clubs[id] || { name: '?', crest: null };
const initials = (n) => n.split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
const crest = (id, cls = '') => {
  const c = club(id);
  return c.crest ? `<img class="crest ${cls}" src="${c.crest}" alt="${esc(c.name)}" loading="lazy">`
    : `<span class="crest crest-fallback ${cls}" style="background:${c.color || '#222'}">${initials(c.name)}</span>`;
};
const fmtTime = (t) => new Date(t * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const fmtDate = (t) => new Date(t * 1000).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
document.querySelectorAll('.discord-link').forEach((a) => (a.href = D.invite));
$('#updated').textContent = `Data updated ${new Date(D.updated).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}`;

// League fixtures (week > 0), cup games (week 0) are kept apart
const league = D.fixtures.filter((f) => f.week > 0);
const weeks = [...new Set(league.map((f) => f.week))].sort((a, b) => a - b);
const now = Date.now() / 1000;

/* ---------- pieces ---------- */
function matchRow(f, wk) {
  let mid;
  if (f.played) {
    mid = `<div class="score">${f.hg} - ${f.ag}</div><span class="tag ${f.forfeit ? 'ff' : 'ft'}">${f.forfeit ? 'Forfeit' : f.pens ? 'FT · pens' : 'Full time'}</span>`;
  } else if (f.time && f.time > now - 3 * 3600) {
    mid = `<div class="time">${fmtTime(f.time)}</div><span class="tag up">${fmtDate(f.time)}</span>`;
  } else {
    mid = `<div class="score muted">vs</div><span class="tag np">${f.time && f.time < now ? 'Awaiting result' : 'TBC'}</span>`;
  }
  return `<div class="match rv">
    <a class="t h" href="#/club/${f.home}">${esc(club(f.home).name)} ${crest(f.home)}</a>
    <div class="mid">${wk ? `<span class="wk">MD ${f.week}</span>` : ''}${mid}</div>
    <a class="t" href="#/club/${f.away}">${crest(f.away)} ${esc(club(f.away).name)}</a></div>`;
}
function tableHTML(rows, compact) {
  return `<div class="tbl-wrap rv"><table><thead><tr><th>#</th><th class="club">Club</th><th>P</th>${compact ? '' : '<th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th>'}<th>GD</th><th>Pts</th>${compact ? '' : '<th>Form</th>'}</tr></thead><tbody>${
    rows.map((r, i) => {
      const gd = r.gf - r.ga;
      return `<tr class="${i === 0 ? 'champ' : i < 4 ? 'ucl' : ''}${r.p ? '' : ' idle'}"><td class="pos">${i + 1}</td>
      <td class="club"><a href="#/club/${r.id}">${crest(r.id)} ${esc(club(r.id).name)}</a></td><td>${r.p}</td>
      ${compact ? '' : `<td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td>`}
      <td>${gd > 0 ? '+' : ''}${gd}</td><td class="pts">${r.pts}</td>
      ${compact ? '' : `<td><div class="form">${r.form.map((x) => `<i class="${x}">${x}</i>`).join('')}</div></td>`}</tr>`;
    }).join('')}</tbody></table></div>`;
}
const divOf = (id) => +(Object.keys(D.divisions || {}).find((d) => D.divisions[d].some((r) => r.id === id)) || 0);
const divName = (d) => `<div class="divbar d${d}"><b>Division ${d}</b><span>${d === '1' ? 'Top flight' : d === '2' ? 'Second tier' : 'Third tier'}</span></div>`;
const divCards = () => Object.entries(D.divisions).map(([d, rows]) => `<div class="rv">${divName(d)}<div class="divlist">${rows.map((r) => `<a href="#/club/${r.id}">${crest(r.id)}<span>${esc(club(r.id).name)}</span><em>${r.p ? r.pts + ' pts' : ''}</em></a>`).join('')}</div></div>`).join('');
const pageHead = (eyebrow, title, sub = '') => `<div class="ph"><div class="wrap"><span class="eyebrow">${eyebrow}</span><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div></div>`;

/* ---------- pages ---------- */
const pages = {
  home() {
    const upcoming = [...league, ...(D.fixtures2 || [])].filter((f) => !f.played && f.time && f.time > now - 2 * 3600).sort((a, b) => a.time - b.time);
    const next = upcoming[0];
    const recent = league.filter((f) => f.played && !f.forfeit).sort((a, b) => b.week - a.week).slice(0, 5);
    const crestIds = Object.keys(D.clubs).filter((id) => D.clubs[id].crest);
    const strip = crestIds.map((id) => `<a href="#/club/${id}">${crest(id)}</a>`).join('');
    return `
    <section class="hero"><div class="wrap hero-grid">
      <div class="hero-in">
        <span class="eyebrow">Season 2 · 2026</span>
        <h1>Ragdoll<br><em>Champions</em><br>League</h1>
        <p>The competitive Ragdoll football league on Roblox. Real clubs, real matchdays, real rivalries.</p>
        <div class="ctas"><a class="btn gold" href="${D.invite}" target="_blank" rel="noopener">Join the Discord</a><a class="btn" href="#/table">Standings</a></div>
        <div class="notice">${D.champion ? `<b>Season over:</b> ${esc(club(D.champion).name)} are the Season 1 champions.` : `<b>Final day:</b> the season ends on Matchday ${D.finalMatchday}. Every club must play its remaining games.`}</div>
      </div>
      <div class="board"><div class="board-h"><span>${D.champion ? 'Final table' : 'Title race'}</span><span>Pts</span></div>
        ${D.table.slice(0, 4).map((r, i) => `<a class="board-row" href="#/club/${r.id}"><span class="n">${i + 1}</span><span style="display:flex;gap:10px;align-items:center">${crest(r.id)}${esc(club(r.id).name)}</span><span class="p">${r.p} P</span><span class="pts">${r.pts}</span></a>`).join('')}
        ${next ? `<div class="board-foot">Next: <b>${esc(club(next.home).name)} v ${esc(club(next.away).name)}</b> · ${fmtDate(next.time)} ${fmtTime(next.time)}</div>` : ''}
      </div>
    </div></section>
    <div class="stats">
      <div class="stat"><b data-count="${D.members}">0</b><span>Members</span></div>
      <div class="stat"><b data-count="${Object.keys(D.clubs).length}">0</b><span>Clubs</span></div>
      <div class="stat"><b data-count="${D.posted}">0</b><span>Matchdays</span></div>
      <div class="stat"><b data-count="${league.filter((f) => f.played).length}">0</b><span>Matches played</span></div>
    </div>
    ${decider()}
    <div class="marquee"><div class="marquee-track">${strip}${strip}</div></div>
    ${D.divisions ? `<section style="padding-bottom:0"><div class="wrap"><h2 class="sec-title bebas">Season 2 <em>Divisions</em></h2><div class="grid g3">${divCards()}</div></div></section>` : ''}
    <section><div class="wrap grid g2">
      ${next ? `<div class="card rv"><h3>Next match <a href="#/fixtures">All fixtures ›</a></h3>
        <div class="next"><a class="side" href="#/club/${next.home}">${crest(next.home, 'lg')}${esc(club(next.home).name)}</a>
        <div><div class="muted small">Matchday ${next.week}</div><div class="bebas" style="font-size:2rem">VS</div><div class="muted small">${fmtDate(next.time)} · ${fmtTime(next.time)}</div></div>
        <a class="side" href="#/club/${next.away}">${crest(next.away, 'lg')}${esc(club(next.away).name)}</a></div>
        <div class="countdown" data-t="${next.time}" style="margin-top:18px"></div></div>`
        : `<div class="card rv"><h3>Next match</h3><p class="muted">${D.champion ? 'Season 2 fixtures are on the Fixtures page.' : 'No upcoming matches yet. Watch the Discord for the next matchday.'}</p></div>`}
      <div class="card rv"><h3>${D.champion ? 'Season 1 final table' : 'Top of the table'} <a href="#/table/season1">Full table ›</a></h3>${tableHTML(D.table.slice(0, 5), true)}</div>
    </div></section>
    <section style="padding-top:0"><div class="wrap grid g2">
      <div class="card rv"><h3>Upcoming <a href="#/fixtures">Fixtures ›</a></h3><div class="matches">${upcoming.slice(0, 6).map(matchRow).join('') || '<p class="muted">Nothing scheduled.</p>'}</div></div>
      <div class="card rv"><h3>Latest results <a href="#/fixtures/results">Results ›</a></h3><div class="matches">${recent.map(matchRow).join('')}</div></div>
    </div></section>
    <section style="padding-top:0"><div class="wrap"><div class="trophy rv"><span class="eyebrow">Champions League winners</span><h2>${crest(LIV, 'lg')} Liverpool</h2><p class="muted">Beat Chelsea 15-12 in the final.</p><br><a class="btn" href="#/ucl">See the bracket</a></div></div></section>`;
  },

  table(arg) {
    if (D.divisions && arg !== 'season1') {
      const up = (D.fixtures2 || []).filter((f) => !f.played && f.time).sort((a, b) => a.time - b.time);
      return pageHead('Season 2', 'The <em>Divisions</em>', 'Three divisions. Division 1 is the highest.') +
        `<div class="wrap" style="padding-bottom:60px"><div class="tabs"><button class="on">Season 2</button><button onclick="location.hash='#/table/season1'">Season 1 final table</button></div>${Object.entries(D.divisions).map(([d, rows]) => `<div style="margin-bottom:36px">${divName(d)}${tableHTML(rows).replace('<tr class="champ', '<tr class="').replace(/class="ucl/g, 'class="')}</div>`).join('')}${up.length ? `<div class="matches">${up.slice(0, 12).map((f) => matchRow(f, true)).join('')}</div>` : '<p class="muted">Season 2 start date coming soon.</p>'}</div>`;
    }
    return pageHead('Season 1', 'League <em>Table</em>', 'Updates from the official RCL bot after every match.') +
      `<div class="wrap" style="padding-bottom:60px">${D.divisions ? `<div class="tabs"><button onclick="location.hash='#/table'">Season 2</button><button class="on">Season 1 final table</button></div>` : ''}${tableHTML(D.table)}<div class="legend"><span class="lg1">${D.champion ? 'Champions' : 'League leader'}</span><span class="lg2">Top 4</span><span>Forfeits count as 3-0.</span></div></div>`;
  },

  fixtures(arg) {
    const F2 = D.fixtures2 || [], w2 = [...new Set(F2.map((f) => f.week))].sort((a, b) => a - b);
    if (w2.length && (!arg || /^s2-/.test(arg))) {
      const next = F2.filter((f) => !f.played).map((f) => f.week).sort((a, b) => a - b)[0] || w2.at(-1);
      const c = w2.includes(+(arg || '').slice(3)) ? +arg.slice(3) : next;
      return pageHead('Season 2', 'Fixtures &amp; <em>Results</em>', F2.some((f) => f.time) ? 'Kick-off times are shown in your local time.' : 'Match dates and kick-off times are coming soon.') +
        `<div class="wrap" style="padding-bottom:60px"><div class="tabs" id="tabs">${w2.map((w) => `<button data-w="s2-${w}" class="${w === c ? 'on' : ''}">MD ${w}</button>`).join('')}<button data-w="results">Season 1</button></div>
        <h2 class="bebas" style="font-size:2rem;margin-bottom:12px">Matchday ${c}</h2>${[1, 2, 3].map((d) => {
          const l = F2.filter((f) => f.week === c && f.div === d); if (!l.length) return '';
          const off = D.divisions[d].map((r) => r.id).filter((id) => !l.some((f) => f.home === id || f.away === id));
          return `<div style="margin-bottom:28px">${divName(String(d))}<div class="matches" style="margin-top:10px">${l.map((f) => matchRow(f)).join('')}</div>${off.length ? `<p class="muted small" style="margin-top:8px">No game this matchday: ${off.map((id) => esc(club(id).name)).join(', ')}</p>` : ''}</div>`;
        }).join('')}</div>`;
    }
    const def = Math.max(0, ...weeks.filter((w) => w <= (D.finalMatchday || 99)));
    const cur = arg === 'results' ? 'results' : (weeks.includes(+arg) ? +arg : def);
    const tabs = `${w2.length ? '<button data-w="">Season 2</button>' : ''}<button data-w="results" class="${cur === 'results' ? 'on' : ''}">All results</button>` +
      weeks.map((w) => `<button data-w="${w}" class="${w === cur ? 'on' : ''}">MD ${w}</button>`).join('');
    let list;
    if (cur === 'results') list = league.filter((f) => f.played).sort((a, b) => b.week - a.week || (b.time || 0) - (a.time || 0));
    else list = league.filter((f) => f.week === cur).sort((a, b) => (a.time || 0) - (b.time || 0));
    const day = cur !== 'results' && list.find((f) => f.time);
    return pageHead('Matchdays', 'Fixtures &amp; <em>Results</em>', 'Kick-off times are shown in your local time.') +
      `<div class="wrap" style="padding-bottom:60px"><div class="tabs" id="tabs">${tabs}</div>
      <h2 class="bebas" style="font-size:2rem;margin-bottom:12px">${cur === 'results' ? 'All results' : `Matchday ${cur}`}${day ? ` <span class="muted small" style="font-family:Archivo;font-stretch:100%;text-transform:none;font-weight:500">· ${fmtDate(day.time)}</span>` : ''}</h2>
      <div class="matches">${list.map(matchRow).join('') || '<p class="muted">No games.</p>'}</div></div>`;
  },

  clubs() {
    const order = D.divisions ? Object.values(D.divisions).flat().map((r) => r.id) : D.table.map((r) => r.id);
    return pageHead('The league', 'The <em>Clubs</em>', `${Object.keys(D.clubs).length} clubs competing in Season ${D.divisions ? 2 : 1}.`) +
      `<div class="wrap" style="padding-bottom:60px"><div class="clubs">${order.map((id) => {
        const c = club(id), pos = order.indexOf(id) + 1;
        return `<a class="card club-card rv" href="#/club/${id}">${crest(id)}<h4>${esc(c.name)}</h4>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center"><span class="chip gold">${D.divisions ? 'Division ' + divOf(id) : '#' + pos}</span><span class="chip">${c.players} players</span></div>
        <span class="muted small">${c.managers.length ? 'Manager: ' + esc(c.managers.join(', ')) : 'Manager wanted'}</span></a>`;
      }).join('')}</div></div>`;
  },

  club(id) {
    const c = D.clubs[id]; if (!c) return pages.clubs();
    const r = D.table.find((x) => x.id === id) || { pts: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }, pos = D.table.indexOf(r) + 1 || '–';
    const games = league.filter((f) => f.home === id || f.away === id).sort((a, b) => a.week - b.week);
    return `<section><div class="wrap">
      <a href="#/clubs" class="muted small">‹ All clubs</a>
      <div class="club-hero rv" style="margin-top:20px">${crest(id, 'xl')}<div><span class="eyebrow">${D.divisions && divOf(id) ? `Division ${divOf(id)} · Season 2` : `#${pos} in the league`}</span><h1>${esc(c.name)}</h1>
      <p class="muted">${c.managers.length ? 'Manager: ' + esc(c.managers.join(', ')) : 'No manager yet'} · ${c.players} registered players</p></div></div>
      <div class="kv rv"><div><b>${r.pts}</b><span>Points</span></div><div><b>${r.w}-${r.d}-${r.l}</b><span>W-D-L</span></div><div><b>${r.gf}</b><span>Goals for</span></div><div><b>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</b><span>Goal diff</span></div></div>
      ${(D.fixtures2 || []).some((f) => f.home === id || f.away === id) ? `<h2 class="bebas" style="font-size:2.2rem;margin:40px 0 14px">Season 2 fixtures</h2><div class="matches">${D.fixtures2.filter((f) => f.home === id || f.away === id).sort((a, b) => a.week - b.week).map((f) => matchRow(f, true)).join('')}</div>` : ''}
      <h2 class="bebas" style="font-size:2.2rem;margin:40px 0 14px">${D.champion ? 'Season 1 matches' : 'Matches'}</h2>${games.length ? '' : '<p class="muted">No Season 1 games.</p>'}
      <div class="matches">${games.map((f) => matchRow(f, true)).join('')}</div>
    </div></section>`;
  },

  ucl() {
    const t = (a, as, b, bs) => `<div class="tie rv"><div class="${as > bs ? 'win' : ''}">${crest(a)} ${esc(club(a).name)}<b>${as}</b></div><div class="${bs > as ? 'win' : ''}">${crest(b)} ${esc(club(b).name)}<b>${bs}</b></div></div>`;
    return pageHead('Cup', 'Champions <em>League</em>', 'The RCL knockout cup.') +
      `<div class="wrap" style="padding-bottom:60px"><div class="bracket">
        <div class="round"><h4>Quarter-final · 2 legs</h4>${t(LIV, 8, PSG, 5)}${t(LIV, 16, PSG, 6)}</div>
        <div class="round"><h4>Semi-final</h4>${t(LIV, 19, VIL, 7)}</div>
        <div class="round"><h4>Final</h4>${t(LIV, 15, CHE, 12)}</div>
      </div><br><div class="trophy rv"><span class="eyebrow">Champions</span><h2>${crest(LIV, 'lg')} Liverpool</h2><p class="muted">Unbeaten through the knockouts.</p></div></div>`;
  },

  rules() {
    const sec = (title, list, open) => `<details class="acc rv"${open ? ' open' : ''}><summary>${title}</summary><ol>${list.map(([n, h, p]) => `<li><span class="n">${n}</span><div><b>${h}</b><p>${p}</p></div></li>`).join('')}</ol></details>`;
    return pageHead('Read before playing', 'Server <em>Rules</em>', 'By being in the server you agree to these rules. Not knowing them is not an excuse.') +
      `<div class="wrap" style="padding-bottom:60px;max-width:860px">
      ${sec('General', [
        [1, 'Be respectful', 'No bullying, harassment, threats or targeted insults. Banter is fine, being toxic isn’t.'],
        [2, 'No hate or discrimination', 'No racism, slurs, homophobia or bigotry of any kind. Instant timeout.'],
        [3, 'No NSFW', 'No sexual, gory or illegal content, including names, avatars and statuses.'],
        [4, 'Respect privacy', 'Never share anyone’s personal info, photos or DMs without consent.'],
        [5, 'No spam', 'No flooding, copy-paste walls, mass pings or repeated messages.'],
        [6, 'No GIFs', 'GIFs are disabled server-wide and get auto-deleted.'],
        [7, 'Soundboards', 'Spamming the soundboard = 10 minute timeout.'],
        [8, 'No disruptive trolling', 'Don’t derail chats, bait arguments or start drama.'],
        [9, 'Right channel, right topic', 'Keep things in the correct channels. English in public chats.'],
        [10, 'No advertising', 'No server invites or self-promo without staff permission (DMs included).'],
      ], true)}
      ${sec('Safety &amp; Staff', [
        [11, 'No malicious content', 'No malware, IP grabbers, scam or phishing links.'],
        [12, 'Respect staff', 'Follow mod and admin instructions. Disagree? Open a ticket, don’t argue in chat.'],
        [13, 'No ban or punishment evasion', 'Using alt accounts to dodge a timeout or ban = permanent ban.'],
        [14, 'Report, don’t retaliate', 'Report rule breaks in support tickets.'],
        [15, 'Follow Discord ToS', 'Discord’s Terms of Service apply everywhere in the server.'],
      ])}
      ${sec('League', [
        [16, 'Registered players only', 'Only players on a club’s roster can play its official matches. Playing unregistered = match replayed or forfeited + sanction.'],
        [17, 'Be on time', '15 minutes late = forfeit loss (0-3).'],
        [18, 'Report results', 'Send the full-time screenshot in results right after the match.'],
      ])}
      <div class="card rv"><h3>Punishments</h3><p class="muted small" style="margin-bottom:14px">Depending on how serious and how often:</p>
      <div class="ladder">${['Warning', 'Temporary timeout', 'Permanent timeout', 'Kick', 'Temporary ban', 'Permanent ban'].map((p, i, a) => `<span style="background:hsla(${45 - i * 9},90%,50%,.${12 + i * 3});color:hsl(${45 - i * 9},95%,70%)">${p}</span>${i < a.length - 1 ? '<i>›</i>' : ''}`).join('')}</div></div></div>`;
  },

  join() {
    const faq = [
      ['How do matches work?', 'Matches are played in Roblox Ragdoll football. Each matchday gets set kick-off times, a match channel for both clubs, and results are posted by staff.'],
      ['What is a forfeit?', 'If a club doesn’t show up, or is 15+ minutes late, it loses 0-3. If neither club shows, the game is left unplayed.'],
      ['How do I join a club?', 'Join the Discord and talk to a club manager, or ask in the server. Managers send offers through the bot.'],
      ['Can I become a manager?', 'Some clubs are looking for managers. Open a ticket in the Discord and staff will help you.'],
      ['How are results reported?', 'Post the full-time screenshot in the results channel right after the match.'],
    ];
    return pageHead('Get involved', 'How to <em>Join</em>') +
      `<div class="wrap" style="padding-bottom:60px">
      <div class="steps">${[['Join the Discord', 'Everything in RCL happens in our server.'], ['Read the rules', 'Know them before your first match.'], ['Sign with a club', 'Get signed by a manager, or apply to manage one.'], ['Play your matchdays', 'Show up on time and post your results.']].map(([h, p]) => `<div class="card step rv"><h4>${h}</h4><p>${p}</p></div>`).join('')}</div>
      <div style="text-align:center;margin:40px 0"><a class="btn gold" href="${D.invite}" target="_blank" rel="noopener">Join the RCL Discord</a></div>
      <div style="max-width:860px;margin:0 auto">${faq.map(([q, a]) => `<details class="acc rv"><summary style="font-size:1.4rem">${q}</summary><p style="padding:0 22px 20px;color:#a9a9b6">${a}</p></details>`).join('')}</div></div>`;
  },
};
const idByName = (n) => Object.keys(D.clubs).find((id) => D.clubs[id].name === n);
const LIV = idByName('Liverpool'), CHE = idByName('Chelsea'), VIL = idByName('Aston Villa'), PSG = '1573864275183673439';

/* ---------- router ---------- */
function route() {
  const [, page = '', arg] = location.hash.split('/');
  const fn = pages[page || 'home'] || pages.home;
  $('#app').innerHTML = fn(arg);
  document.querySelectorAll('#links a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#/${page}` || (!page && a.getAttribute('href') === '#/')));
  $('#links').classList.remove('open');
  window.scrollTo(0, 0);
  const tabs = $('#tabs');
  if (tabs) { tabs.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); tabs.onclick = (e) => { const w = e.target.dataset.w; if (w !== undefined) location.hash = w ? `#/fixtures/${w}` : '#/fixtures'; }; }
  reveal(); counters(); countdown();
}
window.addEventListener('hashchange', route);
$('#burger').onclick = () => $('#links').classList.toggle('open');

/* ---------- effects ---------- */
let io;
function reveal() {
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll('.rv').forEach((el) => io.observe(el));
}
function counters() {
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = +el.dataset.count, t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 1600); el.innerHTML = Math.round(end * (1 - Math.pow(1 - k, 3))) + (k === 1 && el.parentNode.textContent.includes('Members') ? '<i>+</i>' : ''); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function decider() {
  if (D.champion) {
    const r = D.table.find((x) => x.id === D.champion);
    return `<section class="decider rv"><div class="wrap" style="text-align:center"><span class="eyebrow">Season 1 · 2026</span><h2>League <em>Champions</em></h2>
      <a href="#/club/${r.id}" style="display:inline-grid;justify-items:center;gap:12px;margin:22px 0 10px">${crest(r.id, 'xl')}<b class="bebas" style="font-size:2.4rem">${esc(club(r.id).name)}</b></a>
      <p class="muted">${r.pts} points · ${r.w} wins from ${r.p} games · Division 1 next season</p></div></section>`;
  }
  const [a1, b1] = D.table, fin = D.finalMatchday;
  const f = a1 && b1 && league.find((x) => x.week === fin && !x.played && [x.home, x.away].includes(a1.id) && [x.home, x.away].includes(b1.id));
  if (!f) return '';
  const pts = (id) => D.table.find((r) => r.id === id);
  const side = (id) => { const r = pts(id); return `<a class="dside" href="#/club/${id}">${crest(id, 'xl')}<div><b>${esc(club(id).name)}</b><span>${D.table.indexOf(r) + 1 === 1 ? '1st' : '2nd'} · ${r.pts} pts</span></div></a>`; };
  return `<section class="decider rv"><div class="wrap"><span class="eyebrow">Matchday ${fin} · Final day</span><h2>Title <em>Decider</em></h2>
    <p class="muted">1st vs 2nd on the last day of the season.</p>
    <div class="dgrid">${side(f.home)}<div class="dmid"><div class="bebas dvs">VS</div><div class="muted small">${fmtDate(f.time)} · ${fmtTime(f.time)}</div></div>${side(f.away)}</div>
    <div class="countdown" data-t="${f.time}"></div></div></section>`;
}
let cdTimer;
function countdown() {
  clearInterval(cdTimer);
  const els = [...document.querySelectorAll('.countdown')]; if (!els.length) return;
  const tick = () => els.forEach((el) => {
    let s = Math.max(0, el.dataset.t - Date.now() / 1000);
    if (s === 0) { const late = Date.now() / 1000 - el.dataset.t; el.innerHTML = late < 3 * 3600 ? '<div style="padding:10px 18px"><b>LIVE</b><small>Kicked off</small></div>' : '<div style="padding:10px 18px"><b>FT</b><small>Awaiting result</small></div>'; return; }
    const u = [['Days', 86400], ['Hrs', 3600], ['Min', 60], ['Sec', 1]].map(([l, n]) => { const v = Math.floor(s / n); s -= v * n; return `<div><b>${String(v).padStart(2, '0')}</b><small>${l}</small></div>`; });
    el.innerHTML = u.join('');
  });
  tick(); cdTimer = setInterval(tick, 1000);
}

/* ---------- intro ---------- */
function intro() {
  const box = $('#intro');
  if (sessionStorage.getItem('rcl-intro')) { box.classList.add('gone'); return; }
  document.body.classList.add('locked');
  requestAnimationFrame(() => box.classList.add('on'));
  setTimeout(() => $('#enterBtn').classList.add('show'), 1900);
  let left = false;
  const leave = () => {
    if (left) return; left = true;
    sessionStorage.setItem('rcl-intro', '1');
    try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .6, ac.sampleRate), d = b.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 2) * .35;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, 0); f.frequency.exponentialRampToValueAtTime(3000, ac.currentTime + .5);
      n.buffer = b; n.connect(f).connect(ac.destination); n.start(); } catch {}
    box.classList.add('leave'); document.body.classList.remove('locked');
    setTimeout(() => box.classList.add('gone'), 950);
  };
  $('#enterBtn').onclick = leave; $('#skipBtn').onclick = leave;
  addEventListener('keydown', (e) => { if (!box.classList.contains('gone') && (e.key === 'Enter' || e.key === 'Escape')) leave(); });
}

route(); intro();
})();
