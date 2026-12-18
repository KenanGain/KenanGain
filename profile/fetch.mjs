// Reads public numbers and saves them to profile/data/.
//   github.json  from the GitHub GraphQL API (ignored by Git, fetched fresh each time)
//   social.json  from the other public profiles (committed, so a site being down keeps the last good numbers)
// Uses GITHUB_TOKEN, or your `gh` login when run on your own computer.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { longest } from './lib.mjs';

const dir = new URL('./', import.meta.url);
const config = JSON.parse(fs.readFileSync(new URL('config.json', dir)));
fs.mkdirSync(new URL('data/', dir), { recursive: true });

const token = process.env.GITHUB_TOKEN;
let hasGh = false;
if (!token) try { execFileSync('gh', ['auth', 'status'], { stdio: 'ignore' }); hasGh = true; } catch {}

async function gql(query, variables = {}) {
  const body = JSON.stringify({ query, variables });
  let json;
  if (token) {
    const res = await fetch('https://api.github.com/graphql', { method: 'POST', body, headers: { authorization: `Bearer ${token}` } });
    json = await res.json();
    if (!res.ok) throw new Error(`GitHub answered ${res.status}: ${json.message}`);
  } else {
    json = JSON.parse(execFileSync('gh', ['api', 'graphql', '--input', '-'], { input: body, maxBuffer: 64e6 }));
  }
  if (json.errors) throw new Error(json.errors.map(e => e.message).join('; '));
  return json.data;
}

// Every issue and pull request on the profile repo: when it was opened and closed.
async function issuesAndPrs(owner, name) {
  const out = { issues: [], prs: [] };
  for (const [key, field] of [['issues', 'issues'], ['prs', 'pullRequests']]) {
    for (let after = null, more = true; more;) {
      const { repository: r } = await gql(`query($owner:String!,$name:String!,$after:String){repository(owner:$owner,name:$name){
        ${field}(first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{createdAt closedAt}}}}`, { owner, name, after });
      out[key].push(...r[field].nodes.map(n => ({ opened: n.createdAt.slice(0, 10), closed: n.closedAt?.slice(0, 10) ?? null })));
      ({ hasNextPage: more, endCursor: after } = r[field].pageInfo);
    }
  }
  return out;
}

async function github() {
  const login = config.username;
  const [owner, name] = config.repo.split('/');
  const { user } = await gql(`query($login:String!){user(login:$login){
    createdAt followers{totalCount} pullRequests{totalCount} issues{totalCount}
    contributionsCollection{contributionYears}}}`, { login });

  // Public, non-fork repos only.
  const repos = [];
  for (let after = null, more = true; more;) {
    const { user: u } = await gql(`query($login:String!,$after:String){user(login:$login){
      repositories(first:100,after:$after,privacy:PUBLIC,ownerAffiliations:OWNER,isFork:false){
        pageInfo{hasNextPage endCursor}
        nodes{name stargazerCount forkCount primaryLanguage{name} languages(first:20){edges{size node{name}}}}}}}`, { login, after });
    repos.push(...u.repositories.nodes);
    ({ hasNextPage: more, endCursor: after } = u.repositories.pageInfo);
  }

  const languages = {};
  for (const r of repos) for (const { size, node } of r.languages.edges) languages[node.name] = (languages[node.name] ?? 0) + size;

  // One calendar per year for the totals and the all-time streak, plus the rolling last year for the graph.
  const CAL = 'totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}';
  const days = c => c.contributionCalendar.weeks.flatMap(w => w.contributionDays);
  const years = [], all = new Map(), commitLangs = {};
  let commits = 0;
  for (const year of [...user.contributionsCollection.contributionYears].sort()) {
    const { user: u } = await gql(`query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){${CAL}
      commitContributionsByRepository(maxRepositories:100){repository{primaryLanguage{name}} contributions{totalCount}}}}}`,
      { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` });
    const c = u.contributionsCollection;
    years.push({ year, total: c.contributionCalendar.totalContributions });
    commits += c.totalCommitContributions;
    for (const r of c.commitContributionsByRepository) {
      const lang = r.repository.primaryLanguage?.name ?? 'Other';
      commitLangs[lang] = (commitLangs[lang] ?? 0) + r.contributions.totalCount;
    }
    for (const d of days(c)) if (d.date.startsWith(String(year))) all.set(d.date, d.contributionCount);
  }
  const { user: last } = await gql(`query($login:String!){user(login:$login){contributionsCollection{${CAL} totalPullRequestContributions totalIssueContributions totalRepositoriesWithContributedCommits}}}`, { login });
  const lc = last.contributionsCollection;
  const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  const calendar = days(last.contributionsCollection).map(d => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] }));
  const today = calendar.at(-1).date;

  // This profile repo: when it was starred, and its commits per month.
  const stars = [], readme = {}, commitDates = [], authors = {};
  for (let after = null, more = true; more;) {
    const { repository: r } = await gql(`query($owner:String!,$name:String!,$after:String){repository(owner:$owner,name:$name){
      stargazers(first:100,after:$after,orderBy:{field:STARRED_AT,direction:ASC}){pageInfo{hasNextPage endCursor} edges{starredAt}}}}`, { owner, name, after });
    stars.push(...r.stargazers.edges.map(e => e.starredAt.slice(0, 10)));
    ({ hasNextPage: more, endCursor: after } = r.stargazers.pageInfo);
  }
  for (let after = null, more = true; more;) {
    const { repository: r } = await gql(`query($owner:String!,$name:String!,$after:String){repository(owner:$owner,name:$name){
      defaultBranchRef{target{... on Commit{history(first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{committedDate author{name user{login}}}}}}}}}`, { owner, name, after });
    const h = r.defaultBranchRef.target.history;
    // Leave out the daily card updates made by the workflow.
    for (const c of h.nodes) if (c.author?.name !== 'github-actions[bot]') {
      commitDates.push(c.committedDate.slice(0, 10));
      const who = c.author?.user?.login ?? c.author?.name ?? 'unknown';
      authors[who] = (authors[who] ?? 0) + 1;
      const m = c.committedDate.slice(0, 7);
      readme[m] = (readme[m] ?? 0) + 1;
    }
    ({ hasNextPage: more, endCursor: after } = h.pageInfo);
  }

  return {
    today, createdAt: user.createdAt.slice(0, 10), followers: user.followers.totalCount,
    commits, prs: user.pullRequests.totalCount, issues: user.issues.totalCount,
    stars: repos.reduce((n, r) => n + r.stargazerCount, 0), repoCount: repos.length,
    languages, years, calendar, commitLangs,
    lastYear: { commits: lc.totalCommitContributions, prs: lc.totalPullRequestContributions, issues: lc.totalIssueContributions, repos: lc.totalRepositoriesWithContributedCommits },
    longestEver: longest([...all].filter(([d]) => d <= today).map(([date, count]) => ({ date, count }))),
    repos: Object.fromEntries(repos.map(r => [r.name, { stars: r.stargazerCount, forks: r.forkCount, language: r.primaryLanguage?.name ?? null }])),
    starDates: stars, readme,
    repoActivity: { commits: commitDates, authors, ...(await issuesAndPrs(owner, name)) },
  };
}



const get = async (url, init = {}) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000), ...init });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
};
const need = (v, what) => { if (v == null || Number.isNaN(v)) throw new Error(`no ${what}`); return v; };
const s = config.socials;

const SOCIAL = {
  async discord() {
    const j = await (await get(`https://discord.com/api/v10/invites/${s.discord.invite}?with_counts=true`)).json();
    return { members: need(j.approximate_member_count, 'members'), online: need(j.approximate_presence_count, 'online') };
  },
  async youtube() {
    const t = (await (await get(`https://youtube-stats-card.vercel.app/api?channelid=${s.youtube.channel}`)).text())
      .replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const pick = re => need(t.match(re)?.[1]?.replace(' ', ''), 'number');
    return { subscribers: pick(/Subscribers: ([\d.]+ ?[KMB]?)/), views: pick(/Views: ([\d.]+ ?[KMB]?)/), videos: pick(/Videos: ([\d.]+ ?[KMB]?)/) };
  },
  async leetcode() {
    const query = `{matchedUser(username:"${s.leetcode.user}"){submitStatsGlobal{acSubmissionNum{difficulty count}}}}`;
    const j = await (await get('https://leetcode.com/graphql', { method: 'POST', body: JSON.stringify({ query }), headers: { 'content-type': 'application/json', referer: 'https://leetcode.com' } })).json();
    const n = Object.fromEntries(j.data.matchedUser.submitStatsGlobal.acSubmissionNum.map(x => [x.difficulty.toLowerCase(), x.count]));
    return { all: need(n.all, 'total'), easy: n.easy, medium: n.medium, hard: n.hard };
  },
  async steam() {
    const t = await (await get(`https://steamcommunity.com/profiles/${s.steam.id}/`)).text();
    const x = await (await get(`https://steamcommunity.com/profiles/${s.steam.id}/?xml=1`)).text();
    return { level: Number(need(t.match(/friendPlayerLevelNum">(\d+)/)?.[1], 'level')), since: need(x.match(/<memberSince>.*?(\d{4})</)?.[1], 'year') };
  },
  async devto() {
    const j = await (await get(`https://dev.to/api/articles?username=${s.devto.user}&per_page=100`)).json();
    return { posts: need(j.length, 'posts'), latest: j[0]?.title.normalize('NFKC') ?? null, reactions: j.reduce((n, a) => n + a.public_reactions_count, 0) };
  },
  async stackoverflow() {
    const u = (await (await get(`https://api.stackexchange.com/2.3/users/${s.stackoverflow.id}?site=stackoverflow`)).json()).items[0];
    return { reputation: u.reputation, badges: u.badge_counts.gold + u.badge_counts.silver + u.badge_counts.bronze };
  },
  async spotify() {
    const t = (await (await get(`https://card.elwan.ch/?username=${config.spotify.user}`)).text()).replace(/<style[\s\S]*?<\/style>/g, '');
    const words = [...t.matchAll(/>([^<>]+)</g)].map(m => m[1].trim()).filter(Boolean);
    const artists = [];
    for (let i = 1; i < words.length; i++) if (/^\d+ h$/.test(words[i])) artists.push({ name: words[i - 1], hours: parseInt(words[i]) });
    if (!artists.length) throw new Error('no artists');
    // The card also carries each artist's picture, in the same order. Keep a small copy of each in assets/artists/.
    const pics = [...t.matchAll(/<image\b[^>]*href="data:image\/[a-z]+;base64,([^"]+)"/g)].map(m => Buffer.from(m[1], 'base64'));
    const out = new URL('assets/artists/', dir);
    fs.mkdirSync(out, { recursive: true });
    for (const [i, a] of artists.entries()) if (pics[i]) {
      a.image = `assets/artists/${a.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.jpg`;
      await sharp(pics[i]).resize(200, 200, { fit: 'cover' }).jpeg({ quality: 82 }).toFile(new URL(a.image, dir).pathname.replace(/^\/([A-Z]:)/, '$1'));
    }
    return { artists };
  },
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const socialFile = new URL('data/social.json', dir);
  const social = fs.existsSync(socialFile) ? JSON.parse(fs.readFileSync(socialFile)) : {};
  await Promise.all(Object.entries(SOCIAL).map(async ([k, fn]) => {
    try { social[k] = await fn(); }
    catch (e) { console.log(`${k}: ${e.message}. ${social[k] ? 'Keeping the last numbers.' : 'The card will show no numbers.'}`); }
  }));
  fs.writeFileSync(socialFile, JSON.stringify(Object.fromEntries(Object.entries(social).sort()), null, 2) + '\n');

  if (!token && !hasGh) console.log('No GITHUB_TOKEN, so GitHub numbers were not fetched. The cards will say "Sample data".');
  else {
    const data = await github();
    fs.writeFileSync(new URL('data/github.json', dir), JSON.stringify(data));
    console.log(`GitHub: ${data.commits} commits, ${data.prs} PRs, ${data.issues} issues, ${data.stars} stars, ${data.repoCount} repos, ${data.starDates.length} stars on this repo`);
  }
}
