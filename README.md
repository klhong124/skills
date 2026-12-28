# Ryan's skills

Every skill I want my AI agents to have, in one place: the ones I wrote, and the ones by other people that I recommend. They work in Claude Code, Codex, Cursor and any other agent that reads [Agent Skills](https://agentskills.io).

Browse them at [ryankwan.dev/skills](https://ryankwan.dev/skills), where each of mine has its own page with a live preview.

## Install everything

Ask your AI:

> Install every skill from https://github.com/klhong124/skills

Or run this in your project:

```bash
npx -y github:klhong124/skills
```

Add `-g` to install them for every project on your computer, and run it again to update them. My skills come from here, and the recommended ones straight from their authors.

## My skills

### Working with AI

| Skill | | |
| --- | --- | --- |
| [`vault-memory`](skills/vault-memory) | An assistant that remembers, in notes you own. | [Page](https://ryankwan.dev/skills/vault-memory) |
| [`ticket-to-review`](skills/ticket-to-review) | From ticket to reviewed code, with nothing lost in chat. | [Page](https://ryankwan.dev/skills/ticket-to-review) |
| [`pretty-report`](skills/pretty-report) | Every reply is one short report that you can check line by line. | [Page](https://ryankwan.dev/skills/pretty-report) |
| [`holiday-mode`](skills/holiday-mode) | Go away, and come back to a prioritised report and safe fixes. | [Page](https://ryankwan.dev/skills/holiday-mode) |
| [`skills-reminder`](skills/skills-reminder) | Finds the skills you forgot you installed, and asks before using them. | [Page](https://ryankwan.dev/skills/skills-reminder) |
| [`skills-merger`](skills/skills-merger) | See every skill you have on one page, and merge the ones that do the same job. | [Page](https://ryankwan.dev/skills/skills-merger) |
| [`pretty-pr`](skills/pretty-pr) | A pull request the reviewer can understand without leaving the page. | [Page](https://ryankwan.dev/skills/pretty-pr) |
| [`create-ask-ai`](skills/create-ask-ai) | An Ask AI assistant with keys on the server and live context from read-only tools. | [Page](https://ryankwan.dev/skills/create-ask-ai) |

An agent opens `skills-reminder` only when it thinks of it. To make sure it runs, add this line to your project's `AGENTS.md`, or to `~/.claude/CLAUDE.md` for every project:

> Before starting a new request, use the `skills-reminder` skill: check the installed skills and ask me whether to use the ones that fit.

### Components

React and TypeScript, ready to copy into a project. Each one respects reduced motion.

| Skill | | |
| --- | --- | --- |
| [`glyph-field`](skills/glyph-field) | A flickering field of glyphs that decodes a hidden logo or word around your cursor. | [Page](https://ryankwan.dev/skills/glyph-field), [Demo](https://ryankwan.dev/showcase/glyph-field) |
| [`ink-text`](skills/ink-text) | Outlined type you paint with the cursor, leaving gradient ink that fades as you go. | [Page](https://ryankwan.dev/skills/ink-text), [Demo](https://ryankwan.dev/showcase/ink-text) |
| [`magnetic-button`](skills/magnetic-button) | A pill that leans toward the cursor on a spring, with a label that travels further for depth. | [Page](https://ryankwan.dev/skills/magnetic-button), [Demo](https://ryankwan.dev/showcase/magnetic-button) |
| [`spotlight-card`](skills/spotlight-card) | A card that follows its own pointer, with a soft inner glow and a border that lights up nearest the cursor. | [Page](https://ryankwan.dev/skills/spotlight-card), [Demo](https://ryankwan.dev/showcase/spotlight-card) |
| [`odometer`](skills/odometer) | A mechanical-counter number: when the value changes, each digit rolls on its own to its new value. | [Page](https://ryankwan.dev/skills/odometer), [Demo](https://ryankwan.dev/showcase/odometer) |

## Recommended

Skills by other people that I recommend. These are links, not copies: each skill belongs to its author, under its own licence. Each one is checked before it is listed, and both the link and the install use exactly the version that was checked.

| Skill | By | Good for |
| --- | --- | --- |
| [`apple-design`](https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/apple-design) | [Emil Kowalski](https://github.com/emilkowalski/skills) | Interfaces that move and respond the way Apple's do: springs, gestures, depth and type |
| [`stageshow`](https://github.com/benjitaylor/skills/tree/299140fafd08df55a9c234e610c3f64af3f45531/stageshow) | [Benji Taylor](https://github.com/benjitaylor/skills) | Product illustrations and animated demos that look like the real app |
| [`responsive-strategy`](https://github.com/batuhankarasakal/Skills/tree/d8a6fce388d52d30c88a4e5844d225111c826bb8/skills/responsive-strategy) | [Batuhan Karasakal](https://github.com/batuhankarasakal/Skills) | Layouts that adapt to their content instead of a list of devices |

## Install one skill

```bash
npx skills@latest add klhong124/skills --skill vault-memory
```

In Claude Code you can also install my own skills as a plugin:

```
/plugin marketplace add klhong124/skills
/plugin install ryan-skills@ryan-skills
```

## Licence

My skills are [MIT](LICENSE). The recommended ones keep their authors' licences.
