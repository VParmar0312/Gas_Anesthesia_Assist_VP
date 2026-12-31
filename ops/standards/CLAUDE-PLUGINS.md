# Claude Code plugins for the studio

**Version:** 1, 7 December 2026. **Applies to:** Claude Code sessions in every studio repository (cloud sessions,
the Mac terminal, the desktop app). Plugins are Claude tooling: they add skills (instructions Claude loads when a task
matches), never rules. Rules stay in `AGENTS.md` (§7), so Cursor or Codex sessions lose nothing without them.

## 1. Where plugins live, and why

There are three ways to give Claude Code a plugin. Only one reaches every surface:

| Mechanism | Cloud sessions | Mac (CLI, desktop) | Verdict |
|---|---|---|---|
| **Your claude.ai account** (Customize → Plugins) | Yes, every session | Yes: synced at session start | **Use this.** One install, everywhere |
| Repository `.claude/settings.json` (`extraKnownMarketplaces`, `enabledPlugins`) | No: an Anthropic-hosted cloud session does not add marketplaces a repository declares | Yes, after each clone runs `claude plugin install` | Not used |
| `claude plugin install` on the Mac (user scope) | No | Yes | Only for Mac-only tools (§5) |
| Skill folders committed to a repository's `.claude/skills/` | Yes | Yes | Only for skills written for one repository |

Sources: Claude Code docs, "Install plugins" (Cloud session tab), "Cloud environments → What carries over from your
setup", and claude.com/docs/plugins/overview ("Each plugin is saved to your account, so it's also available in Cowork
and Claude Code"), read 7 Dec 2026.

So the studio keeps **one curated marketplace in this repository** (`.claude-plugin/marketplace.json`, name
`vparmar-studio`) for third-party skills that Anthropic's directory does not list, and adds plugins that the directory
does list straight from the directory. Both go onto the owner's claude.ai account once.

Copying other people's skills into each repository was rejected: copies go stale, every repository carries the same
files, and nothing records which upstream commit was reviewed.

## 2. One-time set-up (owner)

1. claude.ai → **Customize → Plugins → Add → Add marketplace** → `VParmar0312/Gas_Anesthesia_Assist_VP`. the Gas repository is private: when
   the dialog asks, connect GitHub and give the Claude GitHub App access to `Gas_Anesthesia_Assist_VP`. Turn on **Sync automatically**.
2. Add the 22 plugins from `vparmar-studio` you want (all are listed in §3; each is one skill).
3. From the same page (Anthropic Directory), add: **expo**, **supabase**, **Cloudflare**, **Security Guidance**,
   **typescript-lsp**, **DeepEval**, **context7**. A session can also show these as one-click cards.
4. On the Mac only: §5.
5. Start a new session (or run `/reload-plugins`). Check with `/plugin` (Mac) or by asking "list your skills".

## 3. What is installed, and for which project

Always-on cost is what the skill's name and description add to every session (`claude plugin details`, measured 7 Dec
2026); the body loads only when a task matches.

### From `vparmar-studio` (this repository; pinned commits)

| Plugin | Upstream (commit) | Licence | For | Always-on |
|---|---|---|---|---|
| swiftui-pro | twostraws/SwiftUI-Agent-Skill (`f2920b6`) | MIT | Gas native targets: widgets, Live Activities, App Intents UI | ~82 tok |
| swiftdata-pro | twostraws/SwiftData-Agent-Skill (`8051f17`) | MIT | Only a native SwiftData store; Gas has none today | ~77 tok |
| swift-concurrency-pro | twostraws/Swift-Concurrency-Agent-Skill (`bee3f69`) | MIT | Gas native modules (Swift 6 concurrency) | ~86 tok |
| uikit-expert | ivan-magda/uikit-expert-skill (`f352d69`) | MIT | Native modules, SwiftUI–UIKit interop | ~180 tok |
| app-intents | n0an/App-Intents-Agent-Skill (`28542b9`) | MIT | Gas B-29c native Siri case capture, Shortcuts, Spotlight | ~332 tok |
| widgets | n0an/Widgets-Agent-Skill (`06567e1`) | MIT | Gas widgets, Controls, Live Activities (Phase K ideas) | ~276 tok |
| react-native-best-practices | callstackincubator/agent-skills (`59e9d17`) | MIT | Gas performance (TTI, bundle, re-renders) | ~122 tok |
| react-navigation | same | MIT | Gas expo-router structure | ~87 tok |
| upgrading-react-native | same | MIT | Gas SDK 54 upgrade (B-06a, B-06e) | ~162 tok |
| github-actions | same | MIT | Gas and Residency Wrapped CI | ~102 tok |
| literature-review | K-Dense-AI/claude-scientific-skills (`4c84072`) | MIT | nexus-hq research, manuscripts | ~164 tok |
| citation-management | same | MIT | manuscripts, Gas source rows | ~136 tok |
| pyzotero | same | MIT | the owner's Zotero library | ~152 tok |
| scientific-writing | same | MIT | manuscripts (CONSORT, STROBE, TRIPOD) | ~131 tok |
| peer-review | same | MIT | reviewing drafts and protocols | ~136 tok |
| scientific-critical-thinking | same | MIT | evidence appraisal (GRADE, risk of bias) | ~144 tok |
| statistical-analysis | same | MIT | research analyses | ~208 tok |
| statistical-power | same | MIT | study planning | ~318 tok |
| pkpd-modeling | same | MIT | anesthesia pharmacology projects, Gas infusion tools (reference only) | ~457 tok |
| scikit-survival | same | MIT | outcomes research | ~90 tok |
| shap | same | MIT | clinical model explanations | ~87 tok |
| pyhealth | same | MIT | EHR ML (MIMIC, eICU) | ~172 tok |

Total always-on for all 22: about 3,700 tokens.

### From Anthropic's directory (reviewed by Anthropic; updates arrive by themselves)

| Plugin | Contains | For |
|---|---|---|
| expo (Expo team) | 24 skills (EAS build, submit, update, workflows, dev client, Expo UI, upgrade, modules), Expo MCP server, 2 hooks | Gas |
| supabase (Supabase) | Supabase skill, Postgres best practices, Supabase MCP | Gas phase C; personal sites |
| Cloudflare (Cloudflare) | 24 skills (Workers, Durable Objects, Wrangler, web perf), Cloudflare MCP | lag-anesthesia-subi, Residency Wrapped |
| Security Guidance (Anthropic) | Hooks only: warnings on edits, diff review at Stop, commit review | every repository |
| typescript-lsp (Anthropic) | TypeScript language server: type errors after each edit, go-to-definition | Gas, lag, Residency Wrapped, sites |
| DeepEval (Confident AI) | 3 skills: evaluations, tracing, datasets | Gas LLM features (D-09 golden sets) |
| context7 (Upstash) | MCP server: current, version-specific library docs | every code repository (Expo SDK 54, RN 0.81, Astro 5) |

### Which skill for which row

| Skill | Use it for |
|---|---|
| expo | Config, routing, native module and build rows |
| react-native-best-practices, react-navigation, upgrading-react-native | Lists, motion, re-renders, navigation, SDK upgrades. Measure before and after |
| app-intents, widgets, swift-concurrency-pro, swiftui-pro, uikit-expert | Any Swift: Siri (row B-29c), widgets, the Live Activity. Needs the Mac |
| supabase | Rows of phase C. Never against a live project |
| Security Guidance | Its hooks' warnings are findings: fix each or make it a row |
| DeepEval | Ideas for golden sets (decision D-09). Gas keeps its own evaluation tools (ADR-006) |
| typescript-lsp, context7 | Types while editing; current library docs |

A skill is advice, not a source or a decision. Send only synthetic data to an MCP server. If a skill is missing, say so and go on.

### Considered and not installed

| Candidate | Why not |
|---|---|
| EmergeTools/Pow | A SwiftUI animation library (Swift package), not a plugin or skill. Add it to a native SwiftUI target if Gas ever has one that needs it |
| getsentry/MobileBuildMCP | macOS-only MCP server (needs Xcode 16 and macOS 14.5); it cannot run in a Linux cloud session. Mac only, §5 |
| supabase/agent-skills | Its `postgres-best-practices` skill already ships in the directory's supabase plugin; installing both duplicates it |
| Callstack `testing-react-native-apps` | Three of its four skills are symlinks into a `vendored/` folder that is not in the repository (commit `59e9d17`); it would install broken |
| The other 165 K-Dense skills | Mostly wet-lab, genomics and chemistry; installing the whole bundle costs about 27,000 tokens in every session (measured) |
| react-native-best-practices (community, Petro Nazarenko) | Overlaps Callstack's skill; Callstack maintains React Native tooling |

## 4. How to keep it safe and current

- **Every entry is pinned** to a full commit SHA. A new upstream commit changes nothing until a session updates the
  pin. `python3 -m unittest discover -s standards/tests` fails if a pin is missing or short.
- **Vetting before a pin moves:** clone the new commit into a scratch directory, read the diff, and confirm the plugin
  still has no hooks, MCP servers or scripts that run on install (all 22 have none: skills are Markdown plus optional
  reference scripts Claude runs only when asked). Then install it into a throwaway config
  (`CLAUDE_CONFIG_DIR=<scratch> claude plugin install <name>@vparmar-studio`) and run `claude plugin details` to see
  the skill count and token cost.
- **One skill per entry for subsets.** A marketplace entry's `skills` list adds to a plugin's default `skills/` folder;
  it does not restrict it. Pointing at a whole repository and listing six skills loaded all 177 K-Dense skills. Use a
  `git-subdir` source whose `path` is the single skill folder.
- **Skills are not authorities.** Clinical content still needs a cited textbook or guideline (`CLINICAL-CONTENT.md`).
  A skill's advice that conflicts with `AGENTS.md` or `ops/DECISIONS.md` loses.
- **No patient data reaches a plugin's MCP server.** The Expo, Supabase, Cloudflare and context7 servers are outside
  services; the privacy rules (`PRIVACY-SECURITY.md`) apply to what a session sends them.

## 5. Mac only (Xcode work)

These need Xcode and cannot run in the cloud. Install them on the Mac once (user scope):

```bash
claude plugin install xcode@claude-plugins-official
```

```bash
claude plugin install swift-lsp@claude-plugins-official
```

```bash
brew tap getsentry/xcodebuildmcp && brew install mobilebuildmcp
```

```bash
claude mcp add --scope user mobilebuildmcp -- mobilebuildmcp mcp
```

`xcode` (Apple's `xcrun agent`) and MobileBuildMCP overlap: both build, run and test schemes and drive simulators. Use
`xcode` first; keep MobileBuildMCP if you want its CLI. A cloud session can still use them by attaching your Mac
through Remote Control (Claude Desktop → Settings → Claude Code → Remote Control).

## 6. Adding a plugin later

1. If Anthropic's directory lists it, add it from the directory. Otherwise add an entry here.
2. Vet it as in §4, pin the commit, run `claude plugin validate .` and the tests, and record it in §3.
3. Push. With **Sync automatically** on, claude.ai shows the new plugin; add it there.
