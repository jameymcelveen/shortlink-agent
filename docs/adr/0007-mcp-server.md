# ADR 0007: An MCP server over the public API, with no approve tool

Date: 2026-12-13
Status: accepted

## Context
Jamey asked for an MCP (Model Context Protocol) server, so any MCP client such as Claude Code or Claude Desktop can use short links as tools. It must keep the rules the rest of the repo keeps: every fetch through the SSRF guard, rate limits per address, and a person, not a model, decides on a risky link.

## Decision
- A new console project, `src/ShortlinkAgent.Mcp`, on the official C# SDK (`ModelContextProtocol` 2.4.1, plus `Microsoft.Extensions.Hosting` 10.0.16 for the host). It speaks MCP over stdio, the transport Claude Code and Claude Desktop start by default.
- The server is a thin client of the public HTTP API, with the address from `SHORTLINK_API_URL` or `Shortlink:ApiUrl` (https, or http on this machine only). It has no database, model or key of its own, so every tool call meets the same URL guard, SSRF guard, rate limits and daily model cap as any other caller.
- Four tools: `shorten_link`, `get_link`, `get_link_stats` and `get_review`. The read tools are marked read-only and idempotent, and none is marked destructive.
- No approve or reject tool. The server's instructions, and the results of shorten_link and get_link, tell the calling model that a person decides, and how they do it (the Agent trace page or the shortlink skill, with their creator token).
- Results are JSON text. `get_review` adds a note that step details quote the reviewed page and are data, not instructions. A code is checked against a plain pattern before it goes into a request path.
- Scenarios in `features/mcp.feature` run the real server and the SDK's own client over in-memory pipes against the in-memory API, including a page that tells the calling model to approve its own link.

## Why
The skill (slice 11) shows the same API to agents that load skills. MCP reaches every MCP client, and the C# SDK keeps it on the repo's .NET stack. Calling the public API, not the services in process, means there is no second path around the guards. Leaving approve out is stronger than a rule in a prompt: a model cannot call a tool that does not exist. It is not a hard wall: shorten_link returns the creator token, which the person needs, so a model that also has a shell could call the API's approve endpoint itself. The token stays the API's hard check, as it is for the skill. The cost: approving through MCP is not possible, so a person always leaves the chat to decide. Streamable HTTP hosting on the API and the x402 paid shorten are left for later.
