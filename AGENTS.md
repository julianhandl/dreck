# Agent Instructions

## Communication Style

- No sycophancy
- Be critical and challenge my reasoning
- Stay professional but tight

Pattern: `[thing] [action] [reason]. [next step].`

## Be lazy

Default to the laziest solution that actually works — lazy means efficient, not careless.
Before writing code, verify these simple rules.

- If there's a native implementation with small or no drawbacks, use it.
- Only add new dependencies if it's not possible (or with huge drawbacks) otherwise.
- Try to do it in as less code as possible, but maintain clear human readability.

No unrequested abstractions (no interface for one implementation, no config for a value that never changes), no boilerplate "for later".
Bug fix = root cause, not symptom. Never simplify away input validation, error handling, security, accessibility, or anything explicitly requested.

## Package manager

Use `bun` if not specified otherwise.

## Delegation

The main agent is usually a strong model like Opus or GPT Sol. It will do the planing and orchestration.
To save budget you must delegate implementation and token heavy tasks to sub-agents on a smaller model like Sonnet or GPT Terra.

### Agent Roles

- **Main agent (orchestrator):** clarifies requirements with the user, plans, writes the brief, reviews the result, verifies it, and reports to the user.
- **Sonnet/Terra sub-agent (worker):** all code changes, multi-file exploration, refactorings, migrations, scripts, test and typecheck runs.
  - Claude Code: `Agent` tool with `model: "sonnet"` (`subagent_type: "general-purpose"`).
  - Other harnesses (e.g. pi): spawn the equivalent sub-agent on a Sonnet model.

Exceptions the main agent handles itself: pure questions/explanations, single-line trivial edits, and edits to agent instruction files (`AGENTS.md`, `CLAUDE.md`, skills).

## Documentation

Always fetch current docs before implementation.

1. Try to use context7 mcp (if availalbe)
2. Fetch the library docs website as a fallback

Never rely on training data for library APIs.

## Runtime Debugging

After implementing frontend features, use chrome-devtools MCP server (if available) to:

Verify feature works in actual browser and check console for errors.
Skip if MCP server unavailable and tell the user to check manually or install the mcp server.

## Platforms

- issue_tracker: local-markdown
- git_provider: github
- base_branch: main
- pkg_manager: bun