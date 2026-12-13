# Day 8 – 17 Nov 2026
Coder Army FDE #3 – Talking to an LLM from your application

## Learned
1. ChatGPT is an app built around an LLM. The LLM is the engine; the app around it (memory, search, tools) decides what reaches the model and what happens with the answer. Controlling that flow is the FDE's job.
2. An LLM call is just an HTTP request: endpoint (where), API key (who), model (which), input (what). The response has the answer plus metadata: id, model, status and token usage.
3. Input + output tokens = cost and latency. The system prompt sets the model's role and rules for every reply. Temperature controls how much answers vary: 0 gives (almost) the same answer each time, higher gives more variety.

## Build
- `practice/day-08-llm.js`: first LLM call from Node with the key in `.env` (free Gemini key, same request format as OpenAI). The same ticket with two system prompts, then the same question 3 times at temperature 0 and 1.5. Prints token usage and retries on 429/503.

## Week 1 review
Covered: what an FDE does, how LLMs work (tokens, context window, attention, temperature), the Git/GitHub flow, JS objects and JSON, map/filter/reduce, async/await + fetch, and the first LLM API call.

Still unclear:
- Hindi/Marathi use more tokens. How do FDEs keep cost and latency low for Indian-language users? (Day 2)
- How do you fix a merge conflict when two branches change the same line? (Day 3)

Answered this week:
- How to retry a failed request without hammering the API? (Day 7) → retry only on 429/503, wait longer each time (10s, then 20s), stop after 3 tries. Done in `day-08-llm.js`.
