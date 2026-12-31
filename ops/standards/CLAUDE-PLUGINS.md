# Claude Code plugins for Gas

Written 31 December 2026; versions and pins as checked on 7 December 2026. Plugins add skills (instructions Claude loads when a task matches), never rules. Rules
stay in `AGENTS.md` (§7), so a Cursor or Codex session loses nothing without them.

**State:** row P-01 is blocked on the owner: the check of 7 December 2026 found none of these skills in a session. Look at the skill list at session start; if a
skill is missing, say so and go on.

## 1. Which skill for which row

| Skill | Use it for |
|---|---|
| expo | Config, routing, native module and build rows |
| react-native-best-practices, react-navigation, upgrading-react-native | Lists, motion, re-renders, navigation, SDK upgrades. Measure before and after |
| app-intents, widgets, swift-concurrency-pro, swiftui-pro, uikit-expert | Any Swift: Siri (row B-29c), widgets, the Live Activity. Needs the Mac |
| supabase | Rows of phase C. Never against a live project |
| Security Guidance | Its hooks' warnings are findings: fix each or make it a row |
| DeepEval | Ideas for golden sets (decision D-09). Gas keeps its own evaluation tools (ADR-006) |
| typescript-lsp, context7 | Types while editing; current library docs |

A skill is advice, not a source or a decision: clinical content still needs a cited textbook or guideline (`CLINICAL-CONTENT.md`), and advice that conflicts with
`AGENTS.md` or `ops/DECISIONS.md` loses.

## 2. How they are installed (the owner, once)

They go on the owner's claude.ai account, which reaches cloud sessions and the Mac. Plugins a repository declares do not reach a cloud session (Claude Code docs,
read 7 December 2026).

1. claude.ai, **Customize, Plugins, Add, Add marketplace**: `VParmar0312/Gas_Anesthesia_Assist_VP`. The repository is private: connect GitHub and give the Claude GitHub
   App access to it. Turn on **Sync automatically**.
2. From the marketplace `vparmar-studio` add `react-native-best-practices`, `react-navigation`, `upgrading-react-native`, `app-intents`, `widgets`,
   `swift-concurrency-pro`, `swiftui-pro` and `uikit-expert`.
3. From Anthropic's directory add **expo**, **supabase**, **Security Guidance**, **typescript-lsp**, **DeepEval** and **context7**.
4. Start a new session and ask it to list its skills.

`.claude-plugin/marketplace.json` holds 22 pinned entries, all MIT, with upstream and commit. The other 14 are for research and other projects. All 22 together add
about 3,700 tokens to every session (measured 7 December 2026), so add only what is used.

## 3. How they stay safe

- **Every entry is pinned** to a full commit SHA. A new upstream commit changes nothing until a session moves the pin.
- **Before a pin moves:** clone the new commit into a scratch directory, read the diff, and confirm it still has no hooks, MCP servers or scripts that run on install.
  Install it into a throwaway config (`CLAUDE_CONFIG_DIR=<scratch> claude plugin install <name>@vparmar-studio`), then `claude plugin details` for the skill count
  and token cost, and `claude plugin validate .`.
- **One skill per entry.** An entry's `skills` list adds to a plugin's default folder and does not restrict it: listing six skills loaded all 177 of one repository. Use
  a `git-subdir` source whose `path` is the single skill folder.
- **No patient data reaches a plugin's MCP server.** The Expo, Supabase and context7 servers are outside services: send only synthetic data (`PRIVACY-SECURITY.md`).
- Do not copy other people's skills into the repository: copies go stale and nothing records which commit was reviewed.
- Not installed on purpose: Callstack's `testing-react-native-apps` (broken links at commit `59e9d17`); `supabase/agent-skills` (already in the directory's plugin).

## 4. Mac only

For Xcode work, `claude plugin install xcode@claude-plugins-official` and `claude plugin install swift-lsp@claude-plugins-official`, once.
