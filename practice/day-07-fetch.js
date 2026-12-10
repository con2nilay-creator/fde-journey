// Day 7 – call a public API with fetch + async/await, handle errors, print a clean summary
// Run it:  node practice/day-07-fetch.js              (your GitHub profile)
//          node practice/day-07-fetch.js torvalds     (any GitHub username)
//          node practice/day-07-fetch.js no-such-user-xyz123   (see the error handling)

const username = process.argv[2] || "con2nilay-creator";
const API = "https://api.github.com";

// One helper for every request: timeout, network errors and bad HTTP status codes
async function getJSON(url) {
  let res;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "fde-journey-practice" },
      signal: AbortSignal.timeout(10000) // give up after 10 seconds
    });
  } catch (err) {
    // fetch only throws when the request never got a response
    if (err.name === "TimeoutError") throw new Error("Request timed out after 10 seconds");
    throw new Error(`Network error: ${err.message}`);
  }

  // A 404 or 500 does NOT throw, so the status must be checked
  if (res.status === 404) throw new Error(`GitHub user "${username}" not found`);
  if (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") {
    const reset = new Date(Number(res.headers.get("x-ratelimit-reset")) * 1000);
    throw new Error(`GitHub rate limit reached. Try again after ${reset.toLocaleTimeString("en-IN")}`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText} from ${url}`);

  return res.json();
}

const fmtDate = iso =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

async function main() {
  console.log(`Fetching GitHub data for "${username}"...\n`);
  try {
    // Promise.all runs both requests at the same time
    const [user, repos] = await Promise.all([
      getJSON(`${API}/users/${username}`),
      getJSON(`${API}/users/${username}/repos?per_page=100&sort=pushed`)
    ]);

    // map → keep only the fields we need
    const summary = repos.map(r => ({
      name: r.name,
      language: r.language || "—",
      stars: r.stargazers_count,
      pushed: r.pushed_at
    }));

    // reduce → count repos per language
    const languages = summary.reduce((acc, r) => {
      if (r.language !== "—") acc[r.language] = (acc[r.language] || 0) + 1;
      return acc;
    }, {});

    console.log(`👤 ${user.name || user.login} (@${user.login})`);
    console.log(`   Public repos: ${user.public_repos} · Followers: ${user.followers} · Joined: ${fmtDate(user.created_at)}\n`);

    console.log("📦 Latest 5 repos (by last push)");
    summary.slice(0, 5).forEach(r =>
      console.log(`   ${r.name.padEnd(28)} ${r.language.padEnd(12)} ★${String(r.stars).padEnd(4)} pushed ${fmtDate(r.pushed)}`)
    );

    const langText = Object.entries(languages)
      .sort((a, b) => b[1] - a[1])
      .map(([lang, count]) => `${lang} (${count})`)
      .join(", ");
    console.log(`\n🗂  Languages: ${langText || "none"}`);
  } catch (err) {
    console.error(`❌ ${err.message}`);
    process.exitCode = 1;
  }
}

main();
