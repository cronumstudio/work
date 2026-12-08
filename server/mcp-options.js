/**
 * What Work's one connector adds to the modules' tools (suite-core createHost `mcpOptions`,
 * architecture §21.2). `tools/list` goes whole into every conversation on claude.ai, ChatGPT and
 * most clients: 79 tools with every module on, about 67 400 characters (17 000 tokens) on 2026-11-13
 * (docs/directory-listing.md counts them by module).
 *
 * · byPlan: what a person's plan leaves out leaves their list (an account without `mcp` was
 *   listed every tool and refused each call); `work_plan_info` and the instructions say why.
 * · No tools on demand: every tool is in the list. Until then the ones used
 *   now and then (20 of 79) waited behind `work_more_tools` and `work_use_tool`; the Claude
 *   connectors directory rejects a tool that reads and writes whatever it is told to, and
 *   OpenAI's plugin rules want every public tool to stand on its own, with no generic executor.
 *   The list is about 67 000 characters instead of 55 000; suite-core still has the door
 *   (`onDemand`) for a host that wants it.
 * · namesInText: a module's texts name its tools with its prefix (`list_projects` was ambiguous
 *   between Projects and Next, and answered "Unknown tool").
 * · recordChanges: every change an assistant makes, in any module, is a line of the audit log
 *   (`mcp.tool`: who, the tool, the module; never what it was given).
 * · maxResultChars: an answer past 30 000 characters is cut at a whole line, saying so. Notes'
 *   parts of a long note (20 000) stay under it.
 */
export const MCP_OPTIONS = Object.freeze({
  byPlan: true,
  namesInText: true,
  recordChanges: true,
  maxResultChars: 30_000,
});
