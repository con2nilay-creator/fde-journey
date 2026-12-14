// Day 9 – CLI chatbot in Node with conversation memory and history trimming
//
// Uses the same .env as Day 8 (GEMINI_API_KEY=...).
// Run it:  node practice/day-09-chatbot.js
// Commands while chatting:  /history  /clear  /exit

const path = require("path");
const readline = require("readline/promises");

const API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

// ---- Change these and run again to see what happens ----
// System prompt = ROLE + TASK + BEHAVIOUR + CONSTRAINTS (made-up app, made-up data)
const SYSTEM_PROMPT = `ROLE: You are the customer-support assistant for ChaiCart, a food delivery app in Mumbai.
TASK: Find the customer's main problem and how urgent it is, then help them.
BEHAVIOUR: Be polite and short (max 3 sentences). If the customer is upset, acknowledge it first.
CONSTRAINTS: Only answer questions about orders, delivery, refunds and ChaiCart policies.
If you don't know something (like a real order status), say so. Never invent order details.`;

const MAX_CONTEXT_TOKENS = 500; // history budget sent to the model (small on purpose, so you can see trimming)
// ---------------------------------------------------------

try {
  process.loadEnvFile(path.join(__dirname, "..", ".env"));
} catch {
  // no .env – handled in main()
}
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.LLM_MODEL || "gemini-3.8-flash";

// The app's memory: every message of this chat. The model itself remembers nothing between calls.
const history = [];

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));
const estimateTokens = (text) => Math.ceil(text.length / 4); // rough rule: 1 token ≈ 4 characters

// Context management: keep the newest messages that fit the budget, drop the oldest ones.
function buildContext() {
  const context = [];
  let tokens = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const t = estimateTokens(history[i].content);
    if (context.length > 0 && tokens + t > MAX_CONTEXT_TOKENS) break;
    context.unshift(history[i]);
    tokens += t;
  }
  // the context must start with a user message, so drop a leading assistant reply
  while (context.length > 1 && context[0].role !== "user") {
    tokens -= estimateTokens(context.shift().content);
  }
  return { context, tokens, dropped: history.length - context.length };
}

// One LLM call (same as Day 8): retries on 429/503, gives up after 60 seconds.
async function askLLM(messages) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    let res;
    try {
      res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
        body: JSON.stringify({ model: MODEL, messages, temperature: 0.3, reasoning_effort: "low" }),
        signal: AbortSignal.timeout(60000)
      });
    } catch (err) {
      if (err.name === "TimeoutError") throw new Error("The model took more than 60 seconds to answer. Try again.");
      throw new Error(`Network error: ${err.message}`);
    }

    if ((res.status === 429 || res.status === 503) && attempt < 3) {
      const wait = attempt * 10;
      console.log(`   ⏳ HTTP ${res.status} – waiting ${wait}s, then trying again`);
      await sleep(wait);
      continue;
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = Array.isArray(data) ? data[0]?.error : data?.error;
      const message = err?.message || res.statusText;
      if ([400, 401, 403].includes(res.status) && /api.?key/i.test(message)) {
        throw new Error("Your API key was rejected. Check the GEMINI_API_KEY line in .env.");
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
    console.error("❌ No API key found. Create .env in the fde-journey folder with: GEMINI_API_KEY=your-key");
    process.exitCode = 1;
    return;
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  // runs on /exit and on Ctrl+C
  rl.on("close", () => {
    console.log(`\n👋 Bye! ${Math.floor(history.length / 2)} turn(s) in memory.`);
    process.exit(0);
  });

  console.log(`🤖 ChaiCart support bot (${MODEL}) – history budget ~${MAX_CONTEXT_TOKENS} tokens`);
  console.log("   Commands: /history  /clear  /exit\n");

  while (true) {
    const input = (await rl.question("You: ")).trim();
    if (!input) continue;

    if (input === "/exit") break;
    if (input === "/clear") {
      history.length = 0;
      console.log("🧽 Memory cleared – the bot starts fresh.\n");
      continue;
    }
    if (input === "/history") {
      const { context, tokens, dropped } = buildContext();
      console.log(`📜 Stored: ${history.length} messages · Sent next time: ${context.length} (~${tokens} tokens) · Left out: ${dropped}`);
      history.forEach((m, i) => {
        const mark = i < dropped ? "✂️ " : "   ";
        console.log(`${mark}${m.role.padEnd(9)} ${m.content.slice(0, 70).replace(/\s+/g, " ")}`);
      });
      console.log();
      continue;
    }

    history.push({ role: "user", content: input });
    const { context, tokens, dropped } = buildContext();
    if (dropped > 0) console.log(`   🧹 Trimmed: left out the ${dropped} oldest message(s) to stay under ~${MAX_CONTEXT_TOKENS} tokens`);

    try {
      const answer = await askLLM([{ role: "system", content: SYSTEM_PROMPT }, ...context]);
      history.push({ role: "assistant", content: answer.text });
      console.log(`Bot: ${answer.text}`);
      console.log(`   (sent ${context.length} of ${history.length - 1} messages · ~${tokens} history tokens · API: ${answer.inTokens} in / ${answer.outTokens} out)\n`);
    } catch (err) {
      history.pop(); // forget the question that failed, so the memory stays clean
      console.log(`❌ ${err.message}\n`);
    }
  }

  rl.close(); // prints "Bye" (see the close handler above)
}

main();
