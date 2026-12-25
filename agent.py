#!/usr/bin/env python3
"""
A simple agent. Say hi, it says hello.

    export GROQ_API_KEY=gsk_...
    ./.venv/bin/python agent.py "hi"
    ./.venv/bin/python agent.py          # keep talking

It's an agent, not a canned reply: `chat()` below asks the model, runs any tool
it asked for, hands the result back, and repeats until it's done. Add a tool by
putting a function in TOOLS and describing it in SCHEMAS.
"""

import json
import sys

import groq

MODEL = "qwen/qwen3.8-27b"
SYSTEM = "You are a friendly assistant. Keep replies short — this is a terminal."


# --- tools ----------------------------------------------------------------- #

def now() -> str:
    from datetime import datetime
    return datetime.now().strftime("%A %d %B %Y, %H:%M")


TOOLS = {"now": now}

# The description is the only thing the model has to go on when deciding
# whether a tool fits, so it's written for the model, not for us.
SCHEMAS = [{
    "type": "function",
    "function": {
        "name": "now",
        "description": "The current date and time.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
}]


# --- the agent ------------------------------------------------------------- #

def chat(client, messages, limit=5):
    """Ask, run tools, repeat until the model replies without calling one."""
    start = len(messages)
    try:
        for _ in range(limit):
            reply = client.chat.completions.create(
                model=MODEL, messages=messages, tools=SCHEMAS, tool_choice="auto",
            ).choices[0].message

            # Rebuilt as a plain dict: the SDK object carries None fields that
            # the API rejects if you hand them straight back.
            turn = {"role": "assistant", "content": reply.content or ""}
            if reply.tool_calls:
                turn["tool_calls"] = [
                    {"id": c.id, "type": "function",
                     "function": {"name": c.function.name, "arguments": c.function.arguments}}
                    for c in reply.tool_calls
                ]
            messages.append(turn)

            if not reply.tool_calls:
                return (reply.content or "").strip()

            # Every call needs a result back, or the next request is malformed.
            for c in reply.tool_calls:
                fn = TOOLS.get(c.function.name)
                try:
                    out = str(fn(**json.loads(c.function.arguments or "{}"))) if fn \
                        else f"no such tool: {c.function.name}"
                except Exception as e:
                    out = f"{type(e).__name__}: {e}"
                messages.append({"role": "tool", "tool_call_id": c.id, "content": out})

        return "[gave up after too many tool calls]"
    except Exception:
        # Leave the history as we found it, so a failed turn can't wedge every
        # later one with a tool call that has no matching result.
        del messages[start:]
        raise


def main():
    try:
        client = groq.Groq()
    except Exception:
        sys.exit("Set GROQ_API_KEY first — https://console.groq.com/keys")

    messages = [{"role": "system", "content": SYSTEM}]
    said = " ".join(sys.argv[1:])

    if said:  # one-shot
        messages.append({"role": "user", "content": said})
        print(chat(client, messages))
        return

    print(f"{MODEL} — ctrl-c to quit\n")
    while True:
        try:
            said = input("you  ").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if not said:
            continue
        messages.append({"role": "user", "content": said})
        try:
            print(f"\n{chat(client, messages)}\n")
        except Exception as e:
            print(f"\n[{type(e).__name__}] {e}\n")


if __name__ == "__main__":
    main()
