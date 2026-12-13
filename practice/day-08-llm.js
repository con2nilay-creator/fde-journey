// Day 8 – first LLM API call from a Node script: key in .env, try a system prompt and temperature
//
// Setup (once):
//   1. Get a free Gemini API key: https://aistudio.google.com/apikey
//   2. In the fde-journey folder, create a file named .env with this one line:
//        GEMINI_API_KEY=paste-your-key-here
//      (.env is in .gitignore, so the key never goes to GitHub)
//
// Run it:  node practice/day-08-llm.js

const path = require("path");

// Gemini accepts the same request format as OpenAI's Chat Completions API.
// To switch to OpenAI later, only API_URL, the key and the model change.
const API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

// ---- Change these and run again to see what happens ----
const TICKET = `Hi team,
Our production deployment has failed three times since yesterday.
The payment-service container keeps restarting and customers are getting 502 errors.
We restarted the deployment manually, but the issue came back after about 20 minutes.
Can someone investigate urgently?`;

const SYSTEM_PROMPTS = {
  "Support engineer": "You are a senior support engineer. Summarise the ticket in exactly 2 lines for the engineering team: line 1 = the problem, line 2 = the impact.",
  "Customer reply": "You are a friendly support agent. Write a 2-line reply to the customer: acknowledge the problem and say what happens next. Don't promise a timeframe."
};

const NAME_PROMPT = "Suggest one name for a new chai cafe in Navi Mumbai. Reply with the name only.";
const TEMPERATURES = [0, 1.5]; // 0 = (almost) the same answer every time, higher = more variety
const RUNS = 3;
// ---------------------------------------------------------

// Read .env from the fde-journey folder (works from any folder you run it in)
try {
  process.loadEnvFile(path.join(__dirname, "..", ".env"));
} catch {
  // no .env yet – handled just below
}
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.LLM_MODEL || "gemini-3.8-flash";

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

// One LLM call. Retries on 429 (rate limit) and 503 (busy), waiting longer each time.
async function askLLM({ system, user, temperature }) {
  const messages = [];
  if (system) messages.push({ role: "system", content: system }); // the rules for every reply
  messages.push({ role: "user", content: user });                  // the actual question

  for (let attempt = 1; attempt <= 3; attempt++) {
    let res;
    try {
      res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
        // reasoning_effort "low" = less thinking before answering, so replies come much faster
        body: JSON.stringify({ model: MODEL, messages, temperature, reasoning_effort: "low" }),
        signal: AbortSignal.timeout(60000) // give up after 60 seconds
      });
    } catch (err) {
      if (err.name === "TimeoutError") throw new Error("The model took more than 60 seconds to answer. Run the script again.");
      throw new Error(`Network error: ${err.message}`);
    }

    if ((res.status === 429 || res.status === 503) && attempt < 3) {
      const wait = attempt * 10; // 10s, then 20s
      console.log(`   ⏳ HTTP ${res.status} – waiting ${wait}s, then trying again (attempt ${attempt + 1} of 3)`);
      await sleep(wait);
      continue;
    }

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const err = Array.isArray(data) ? data[0]?.error : data?.error; // Gemini sometimes wraps errors in [ ]
      const message = err?.message || res.statusText;
      if ([400, 401, 403].includes(res.status) && /api.?key/i.test(message)) {
        throw new Error("Your API key was rejected. Check the GEMINI_API_KEY line in .env (no spaces or quotes).");
      }
      throw new Error(`HTTP ${res.status}: ${message}`);
    }

    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("The model returned an empty answer");
    return { text, inTokens: data.usage?.prompt_tokens, outTokens: data.usage?.completion_tokens };
  }
}

async function main() {
  if (!API_KEY) {
    console.error("❌ No API key found.");
    console.error("   Create a file named .env in the fde-journey folder with this line:");
    console.error("   GEMINI_API_KEY=paste-your-key-here");
    process.exitCode = 1;
    return;
  }

  console.log(`🤖 Model: ${MODEL}\n`);

  // 1) Same ticket, different system prompts → different style of answer
  console.log("1) SYSTEM PROMPT – same ticket, two different roles");
  for (const [role, system] of Object.entries(SYSTEM_PROMPTS)) {
    const answer = await askLLM({ system, user: TICKET, temperature: 0.2 });
    console.log(`\n[${role}]  (tokens: ${answer.inTokens} in / ${answer.outTokens} out)`);
    console.log(answer.text);
  }

  // 2) Same prompt, different temperatures → how much the answers vary
  console.log(`\n2) TEMPERATURE – same prompt, ${RUNS} runs each`);
  console.log(`Prompt: "${NAME_PROMPT}"`);
  for (const temperature of TEMPERATURES) {
    const names = [];
    for (let i = 0; i < RUNS; i++) {
      const answer = await askLLM({ user: NAME_PROMPT, temperature });
      names.push(answer.text.replace(/\s+/g, " "));
    }
    console.log(`temperature ${String(temperature).padEnd(3)} → ${names.join("  |  ")}`);
  }
}

main().catch((err) => {
  console.error(`\n❌ ${err.message}`);
  process.exitCode = 1;
});
