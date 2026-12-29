# Day 10 – the Day 4 JSON exercises again, in Python with list comprehensions and dicts
# Run it:  python practice/day-10-json.py
# Every exercise shows ✅ when the answer is right. The JavaScript version from Day 4 is in each comment.
#
# The idea in one line each:
#   JS map(t => x)          →  [x for t in tickets]
#   JS filter(t => cond)    →  [t for t in tickets if cond]
#   JS filter + map         →  [x for t in tickets if cond]
#   JS reduce to a number   →  sum(...), len(...), max(...)
#   JS reduce to an object  →  a dict you fill in a loop (dict.get / dict.setdefault)

import copy
import json

# An API sends JSON as text. json.loads() turns that text into Python dicts and lists.
RESPONSE_TEXT = """
{
  "status": "ok",
  "data": {
    "tickets": [
      {"id": 101, "title": "Login fails with 401", "customer": "Acme Corp", "product": "Portal", "priority": "high", "status": "open", "hoursSpent": 3.5, "tags": ["auth", "api"]},
      {"id": 102, "title": "File stuck in review", "customer": "Globex", "product": "Workflow", "priority": "medium", "status": "closed", "hoursSpent": 2, "tags": ["workflow"]},
      {"id": 103, "title": "Webhook not firing", "customer": "Initech", "product": "Connector", "priority": "high", "status": "pending", "hoursSpent": 5, "tags": ["api", "webhook"]},
      {"id": 104, "title": "Wrong due date", "customer": "Acme Corp", "product": "Connector", "priority": "low", "status": "closed", "hoursSpent": 1, "tags": ["connector"]},
      {"id": 105, "title": "Slow project creation", "customer": "Umbrella", "product": "Portal", "priority": "high", "status": "closed", "hoursSpent": 6, "tags": ["performance"]},
      {"id": 106, "title": "API returns 416", "customer": "Globex", "product": "Portal", "priority": "medium", "status": "open", "hoursSpent": 4, "tags": ["api"]},
      {"id": 107, "title": "Translation missing", "customer": "Initech", "product": "Workflow", "priority": "low", "status": "open", "hoursSpent": 0.5, "tags": ["workflow"]},
      {"id": 108, "title": "SSO login loop", "customer": "Umbrella", "product": "Portal", "priority": "high", "status": "pending", "hoursSpent": 2.5, "tags": ["auth"]}
    ]
  }
}
"""

response = json.loads(RESPONSE_TEXT)
tickets = response["data"]["tickets"]  # JS: const { tickets } = response.data;


# 1. all ticket ids
#    JS: tickets.map(t => t.id)
def ex1(tickets):
    return [t["id"] for t in tickets]


# 2. all titles in UPPERCASE
#    JS: tickets.map(t => t.title.toUpperCase())
def ex2(tickets):
    return [t["title"].upper() for t in tickets]


# 3. only tickets whose status is "open" (full ticket dicts)
#    JS: tickets.filter(t => t.status === "open")
def ex3(tickets):
    return [t for t in tickets if t["status"] == "open"]


# 4. ids of "high" priority tickets that are NOT "closed"
#    JS: tickets.filter(t => t.priority === "high" && t.status !== "closed").map(t => t.id)
def ex4(tickets):
    return [t["id"] for t in tickets if t["priority"] == "high" and t["status"] != "closed"]


# 5. customer names of tickets that have the tag "api"
#    JS: tickets.filter(t => t.tags.includes("api")).map(t => t.customer)
def ex5(tickets):
    return [t["customer"] for t in tickets if "api" in t["tags"]]


# 6. total hoursSpent across all tickets
#    JS: tickets.reduce((sum, t) => sum + t.hoursSpent, 0)
def ex6(tickets):
    return sum(t["hoursSpent"] for t in tickets)


# 7. count of tickets per status, e.g. {"open": 3, ...}
#    JS: tickets.reduce((acc, t) => { acc[t.status] = (acc[t.status] || 0) + 1; return acc; }, {})
def ex7(tickets):
    counts = {}
    for t in tickets:
        counts[t["status"]] = counts.get(t["status"], 0) + 1  # .get(key, 0) = "0 if it's not there yet"
    return counts


# 8. ticket ids grouped by product, e.g. {"Portal": [101, ...], ...}
#    JS: tickets.reduce((acc, t) => { (acc[t.product] ||= []).push(t.id); return acc; }, {})
def ex8(tickets):
    groups = {}
    for t in tickets:
        groups.setdefault(t["product"], []).append(t["id"])  # .setdefault makes the empty list the first time
    return groups


# 9. reshape each ticket into {"id": 101, "label": "#101 - Login fails with 401 (high)"}
#    JS: tickets.map(t => ({ id: t.id, label: `#${t.id} - ${t.title} (${t.priority})` }))
def ex9(tickets):
    return [{"id": t["id"], "label": f"#{t['id']} - {t['title']} ({t['priority']})"} for t in tickets]


# 10. average hoursSpent of "closed" tickets, rounded to 1 decimal
#     JS: const c = tickets.filter(t => t.status === "closed");
#         Math.round(c.reduce((s, t) => s + t.hoursSpent, 0) / c.length * 10) / 10
def ex10(tickets):
    closed = [t["hoursSpent"] for t in tickets if t["status"] == "closed"]
    return round(sum(closed) / len(closed), 1)


# ---------- checker: don't edit below ----------
expected = {
    "ex1": [101, 102, 103, 104, 105, 106, 107, 108],
    "ex2": ["LOGIN FAILS WITH 401", "FILE STUCK IN REVIEW", "WEBHOOK NOT FIRING", "WRONG DUE DATE",
            "SLOW PROJECT CREATION", "API RETURNS 416", "TRANSLATION MISSING", "SSO LOGIN LOOP"],
    "ex3": [101, 106, 107],
    "ex4": [101, 103, 108],
    "ex5": ["Acme Corp", "Initech", "Globex"],
    "ex6": 24.5,
    "ex7": {"open": 3, "closed": 3, "pending": 2},
    "ex8": {"Portal": [101, 105, 106, 108], "Workflow": [102, 107], "Connector": [103, 104]},
    "ex9": [{"id": t["id"], "label": f"#{t['id']} - {t['title']} ({t['priority']})"} for t in tickets],
    "ex10": 3.0,
}
answers = {"ex1": ex1, "ex2": ex2, "ex3": ex3, "ex4": ex4, "ex5": ex5,
           "ex6": ex6, "ex7": ex7, "ex8": ex8, "ex9": ex9, "ex10": ex10}
score = 0
for name, fn in answers.items():
    try:
        got = fn(copy.deepcopy(tickets))
    except Exception as e:
        got = f"error: {e}"
    if name == "ex3" and isinstance(got, list):
        got = [t.get("id") if isinstance(t, dict) else t for t in got]
    ok = got == expected[name]
    score += ok
    print(f"{'✅' if ok else '❌'} {name}" + ("" if ok else f"  got: {json.dumps(got)}"))
print(f"\nScore: {score}/10")
