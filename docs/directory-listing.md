# Cronum Work's MCP connector and its tools

One connector for every module: `<BASE_URL>/mcp`, with the tools of Tasks, Projects, Next and Notes
and a few of Work's own. On the hosted service it is `https://work.cronumstudio.com/mcp`, the address
listed in the Claude and ChatGPT directories; on a self-hosted install, its own
([self-hosting.md](self-hosting.md#connecting-an-ai-assistant-mcp)). This page has the connector's
facts and every tool with its hints.

## The connector

| | |
| --- | --- |
| MCP URL | `https://work.cronumstudio.com/mcp` |
| Transport | Streamable HTTP (`POST /mcp`, JSON or SSE answers), protocol 2025-06-18 and earlier |
| Auth | OAuth 2.1 with PKCE (S256), with dynamic client registration and client ID metadata documents. Resource metadata at `/.well-known/oauth-protected-resource/mcp`. The authorization server is Work itself with local or OIDC accounts, and WorkOS AuthKit with `AUTH_PROVIDER=workos` (as on the hosted service) |
| Tools | 80 in the code: Tasks 29, Projects 17, Next 9, Notes 21, and 4 of Work's own (`work_`). With every module on, `tools/list` has 79 (`work_plan_info` only shows when a plan keeps a module from assistants), about 68 700 characters. Each has a `title` and annotations |
| Prompts | `tasks_setup_tasks`, `next_update_next`, `next_close_session`, `next_setup_next`, `notes_setup_notes` |
| UI widgets | None (text answers) |
| Website | https://cronumstudio.com/work/ (the app itself is at https://work.cronumstudio.com/) |
| Privacy policy | https://cronumstudio.com/privacy/ |
| Terms | https://cronumstudio.com/terms/ |
| Legal notice | https://cronumstudio.com/legal/ |
| Support | https://cronumstudio.com/support/ |

Only `work.cronumstudio.com/mcp` goes in the listings. The old addresses (`tasks.`, `projects.`,
`next.` and `notes.cronumstudio.com/mcp`) answer 404 naming Work's (suite-core 0.148.0 removed
their connectors and `LEGACY_MCP`); their pages still redirect to Work.

## Tools and their hints

Read from `tools/list` with every module on and every tool listed.
`next_edit_step` and `next_set_status` are destructive since Next 0.90.0.
`npm test` compares this section with the code (test/work.test.js), so a tool added, renamed or
re-hinted fails there until this page says it too.

The hints follow suite-core's conventions (`mcp-kit.js`: `READS`, `ADDS`, `SETS`, `DESTRUCTIVE`;
`docs/architecture.md` §13). Eight tools are marked as reaching outside Cronum Work
(`openWorldHint: true`): `tasks_attach_to_task`, `notes_attach_to_note`, `tasks_share_list`, `projects_share_project`, `next_share_project`, `notes_share_notebook`, `notes_share_group`, `notes_share_note`.
The two attach tools download the file at the URL they are given; the share tools email an
invitation to the address they are given.

| Hints | Tools |
| --- | --- |
| Read only (28) | `tasks_list_groups`, `tasks_list_lists`, `tasks_list_tasks`, `tasks_get_task`, `tasks_search_tasks`, `tasks_get_agenda`, `tasks_summary`, `tasks_list_my_day`, `tasks_list_important`, `tasks_suggest_items`, `tasks_list_item_categories`, `tasks_list_category_templates`, `projects_list_projects`, `projects_get_project`, `projects_next_tasks`, `projects_project_status`, `projects_whats_blocking`, `projects_list_people`, `next_list_projects`, `next_project_history`, `next_session_review`, `notes_list_notebooks`, `notes_list_notes`, `notes_search_notes`, `notes_get_note`, `notes_list_templates`, `work_linked_items`, `work_calendar` |
| Adds (18) | `tasks_add_task`, `tasks_add_tasks`, `tasks_add_subtasks`, `tasks_create_list`, `tasks_attach_to_task`, `projects_create_project`, `projects_add_task`, `projects_add_tasks`, `projects_add_dependency`, `next_log_progress`, `next_fork_branch`, `notes_create_note`, `notes_create_from_template`, `notes_daily_note`, `notes_append_to_note`, `notes_attach_to_note`, `notes_create_notebook`, `work_link_item` |
| Sets a state or field (9) | `tasks_complete_task`, `tasks_uncomplete_task`, `tasks_complete_subtask`, `tasks_star_task`, `tasks_add_to_my_day`, `projects_complete_task`, `next_start_step`, `notes_pin_note`, `notes_restore_note` |
| Destructive (24) | `tasks_update_task` (writes over the title, date and notes; can move it to another list), `tasks_update_list` (renames it, or moves it to another group), `tasks_apply_category_template` (adds categories and groups the list by them), `tasks_delete_task`, `tasks_delete_subtask`, `tasks_manage_item_category` (can delete a category), `tasks_share_list`, `projects_update_project` and `projects_update_task` (write over the name, description, dates, notes or status), `projects_delete_task` (with its sub-tasks), `projects_remove_dependency`, `projects_reschedule` (only computes by default; with `apply: true` it moves the dates at once), `projects_share_project`, `next_share_project`, `next_edit_step` (rewrites a step, with no history), `next_set_status` (closing a project starts its deletion on a plan that keeps for a time), `notes_update_note` (rewrites the content), `notes_tag_note` (with `remove` or `set`, takes tags off), `notes_update_notebook` (into a shared group, the notebook becomes the group owner's), `notes_move_note`, `notes_delete_note`, `notes_share_notebook`, `notes_share_group`, `notes_share_note` |

Adds: not destructive and not idempotent. Sets: not destructive and idempotent, and the same tool
undoes them (complete and reopen, star, pin, My Day). The tools that edit a task, a list, a project or
a step, apply a category template or retag a note write over what was there, so they are destructive,
as `notes_update_note` is, and still idempotent: the same values twice leave it as it was. Sharing tools are
destructive because they give other people access; `projects_reschedule` is one tool for its preview
and its apply, so it is hinted by what it can do. The server doesn't ask anyone: the hint is what
lets the client ask the person first, and most clients do before a destructive tool.

Of Work's own four, `work_linked_items`, `work_link_item` and `work_calendar` are in the table above.
`work_plan_info` (read only) shows only to whoever uses a module that their plan keeps from
assistants; Free and Pro both let assistants in, so nobody today.

By module, with every module on:

| Module | Tools |
| --- | --- |
| Tasks | 29 |
| Projects | 17 |
| Next | 9 |
| Notes | 21 |
| Work | 3 (and `work_plan_info`, above) |
| **Total** | **79** |

## What a client sees

Every tool, by its own name and with its own hints. Until Work 0.101.0 the 20
used now and then waited behind `work_more_tools`, which named them, and `work_use_tool`, which ran
one: the Claude connectors directory rejects a tool that reads and writes whatever it is told to,
and OpenAI's plugin rules want every public tool to stand on its own, with no generic executor. A
module's tools are listed only to whoever uses that module (Settings › Modules) and whose plan lets
an assistant use it; the link tools need two modules with things to link, and `work_calendar` one
that gives its dates.

## Decided

- **No door** (Work 0.101.0, 2026-11-12): every tool is listed by its own name; see «What a client
  sees».

- **Logging is offered, not assumed** (Next 0.20.1). At a milestone the assistant offers to log it,
  or logs it when the user said so, here or in their saved instructions; `next_setup_next` is how
  the user saves that instruction, with their permission, and `next_close_session` shows one list
  and waits for an OK.
- **No token in the address** (suite-core 0.102.0). `/mcp?token=` is not read; a manual token goes in
  `Authorization: Bearer` or `X-MCP-Token`. Claude and ChatGPT use OAuth.
- **The link tools start with `work_`** (suite-core 0.102.0): `work_link_item` and
  `work_linked_items`, with no hidden alias for the old names.
