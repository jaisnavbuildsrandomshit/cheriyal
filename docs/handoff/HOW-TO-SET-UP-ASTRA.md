# How to get Astra 6.3 working in the Cheriyal repo

## 1. Give Astra the repo

The repo is `jaisnavbuildsrandomshit/cheriyal` on GitHub.

- If Astra can connect to GitHub (an app, a token or an "add repository" option), give it that repo with **write** access.
- If Astra only works on files on your computer, clone the repo first:

```bash
git clone https://github.com/jaisnavbuildsrandomshit/cheriyal.git
cd cheriyal
```

## 2. Put it on the right branch

All the work so far is on `claude/affectionate-goodall-3xclm7`, not on `main`.

```bash
git fetch origin claude/affectionate-goodall-3xclm7
git checkout claude/affectionate-goodall-3xclm7
```

To keep Astra's work separate, start a new branch from there:

```bash
git checkout -b astra/3d-tour
```

## 3. Give it the prompt

Paste the text of `PROMPT.md` into Astra. Its support files are already in the repo:

- `docs/handoff/` holds the script, the specs for the 103 objects and the floating words, the Word document text, and the content checker.
- `docs/VAN-GOGH-3D-TOUR.md` has everything in one file: status, the full script, every object, and the plan.

If Astra can read the repo, you don't need to upload the zip.

## 4. Avoid clashes

- Only one AI should work on a branch at a time. Claude has stopped, so nothing else will push to that branch.
- If you come back to Claude later, say which branch Astra used.

## 5. Check its work before it goes live

- The live site (https://jaisnavbuildsrandomshit.github.io/cheriyal/) only updates from `main`.
- When Astra is done, ask it to open a pull request into `main`.
- Check the 3D tour, then merge.

## If Astra can't reach GitHub

Let it work on the downloaded folder, then push its changes yourself:

```bash
git add -A
git commit -m "Astra: 3D tour work"
git push -u origin astra/3d-tour
```

## Where things are

| What | Where |
|---|---|
| Slide deck (don't edit) | `index.html` |
| 3D tour (generated) | `vangogh/index.html`, built with `node build.mjs` |
| 3D source code | `build/` |
| Speaker script (Word) | `docs/Cheriyal-speaker-script.docx` |
| Last fully tested 3D version | commit `ae9bce7` |
| Latest work (phase 1 partial, untested) | commit `bfafe41` and later |
