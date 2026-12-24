# Working with this library

Ryan's own skills are in `skills/`. The skills by other people that he recommends are listed in `package.json` and `README.md`, and stay in their authors' repositories.

## When someone asks you to install everything

1. Run `npx -y github:klhong124/skills` in their project. If they want the skills in every project, add `-g`.
2. Check that it ended without "Not installed". If it didn't, run it again.
3. Tell them what was installed, and that most agents load new skills only in a new session.
4. Offer to add the always-on line for `skills-reminder` from the README, and add it only after a yes.

## When you add or change a skill

- Start from `templates/`. The folder has the skill's name and holds `SKILL.md` and `agents/openai.yaml`, plus `references/`, `scripts/` and `assets/` when needed.
- The `description` says when to use the skill, in the words people use. It leaves out how the skill works, because agents then follow the description instead of opening the skill.
- Write plain, short sentences in British English. Leave out what an agent does well without being told: try the task in a fresh session without the skill first, then with it.
- This repository is public. Leave out people, companies, hosts, keys, IDs and facts from private projects.
- The components in `assets/` are the ones that run on ryankwan.dev, so change both.
- `list-skills.mjs` is in both `skills-reminder` and `skills-manager`, because each skill has to work on its own. Change both.
- Add the skill to the README, then run `npm test`.

## When you recommend someone else's skill

1. Read its `SKILL.md` and every script it tells agents to run, and search its other files for network calls, credentials and hidden instructions. It should do only what it says.
2. Add it to `package.json` with the full commit you checked as `ref`, and to the table in the README with its author and a link to that commit. Never copy its files here.
3. To move to a newer version, check what changed between the two commits in the same way. Then change the commit in both places.

## Publishing

`main` is live, because installs read from it. Push only what Ryan approved.
