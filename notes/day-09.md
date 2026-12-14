# Day 9 – 18 Nov 2026
Coder Army FDE #4 – Building a chatbot: context, memory, streaming & hallucinations

## Learned
1. An LLM call is not a conversation. The model remembers nothing between calls, so the app stores the chat history and sends it again every time (`system`, `user` and `assistant` roles).
2. History ≠ context. The app can store the whole chat but should send only the useful part, because every turn makes the request bigger. Options: last N messages, a summary of older ones plus recent ones, or only the relevant info. Relevant context beats maximum context.
3. Fluent ≠ true. LLMs can confidently make things up when information is missing, outdated or unclear. RAG, tools, search, validation and guardrails reduce this, but never to exactly zero. Streaming sends tokens as they're generated, so users see the answer start sooner.

## Build
- `practice/day-09-chatbot.js`: CLI support bot for a made-up food app (ChaiCart). System prompt = role + task + behaviour + constraints. Stores the whole chat, sends only the newest messages that fit ~500 tokens, and shows what was trimmed. Commands: `/history`, `/clear`, `/exit`.

## Open question
- Trimming simply drops old messages, so the bot forgets things like the user's name. When is it better to summarise old messages instead, and should another LLM call write that summary?
