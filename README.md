# Öğretmen

An app for learning the everyday Turkish you need with a Turkish partner's family. The whole interface is German and Turkish appears only as learning content, all practice is written, and grammar is the backbone.

It runs as a **claude.ai artifact**, so the Claude features use your normal Claude subscription. There's no API key and no server.

**Open it:** https://claude.ai/artifact/BZzcfgC44qiHaTGFro4Hdt

**Why it works the way it does:** the research behind it (language learning in general, Turkish in particular, and what Turks say about it) is in [Wie man am besten Türkisch lernt](https://claude.ai/artifact/H5ZynbLwKvhzQHTPcvJv1y).

## What's in it

| Tab | What it does |
| --- | --- |
| **Lernen** | A table with 16 dishes in four courses; swipe or tap to change the course. Each dish is one grammar step, from the plural (simit) to the way people really text (Türk kahvesi). A plate fills as your answers get more accurate and goes cold when it's time to come back. *Los!* starts a mixed round and says how many exercises it has, *Wackelt* practises the rule you break most, and *Sprint* is 60 seconds of vowel harmony, *Satz-Röntgen* opens from here too. |
| **Wörter** | 223 cards in topics, plus your own. New cards are shown first, then recalled by typing. Scheduling is FSRS-6. |
| **Familie** | Written role-play with Claude as a member of the family, with three missions per scene. Corrections can be challenged ("Stimmt das?"), which asks for a second opinion. *Satz-Röntgen* takes a message you received and splits every word into its building blocks. |
| **Träume** | What the app has noticed about you, what it suggests, and whether earlier suggestions helped. |

Nothing is lost by leaving: a lesson goes on where you stopped, a chat stays open, every window saves when it closes, and the browser's back button goes one level up instead of out of the app.

There's no streak to lose: a week shows tea glasses that fill, and an empty day stays empty without a penalty.

## Grammar comes from rules, not from Claude

`src/tr/morph.ts` builds every form from its parts (vowel harmony, buffer letters, consonant changes) and keeps the reason for each part. The exercises, the coloured building blocks, the wrong answers offered as options and the explanation after a mistake all come from there. So a grammar exercise is never graded by a language model, and works without Claude.

A wrong answer is compared with the correct form and filed under the rule that broke (harmony, d or t, buffer letter, soft consonant, wrong ending, wrong person, …). That record drives the targeted practice, the mix of the daily round and the dreams.

## It adapts to you

- **After every answer, without Claude.** The app keeps a tally per rule across all steps. The next exercises pick words that test the rule you break, a slip counts half after a week, and a rule that has held eight times in a row stops being shown as shaky. About a third of the choices stay open so nothing gets forgotten (`src/learn/session.ts`).
- **Über euch.** Names, family, interests and the next visit. Names go into the exercises with the right endings, chat scenes and dreams use the people and interests, and in the three weeks before a visit the words for hosts and guests come first.
- **Overnight, with Claude.** See below.

## Pictures that explain

Every step opens with a picture you act on: you choose an ending and see what it does, such as a cat walking into a house for *-e*. The same pictures return in exercises and after mistakes. Which research this follows, and what it doesn't prove, is in [docs/visuals.md](docs/visuals.md).

## Dreaming

Based on Lamis Mukta's talk *Learning while you sleep: beyond memory to dreaming* (AI Native DevCon, June 2026), adapted from agents to a learner:

- **In-session notes stay small.** While you practise, the app only records what happened.
- **Dreaming is a separate pass.** On demand, or once a day by itself if you turn that on, Claude reads across recent sessions and mistakes together with its memory of you, and looks for patterns no single session shows.
- **It proofreads itself.** New cards and exercises go through a second Claude call that only checks the Turkish. Whatever fails, or doesn't fit the format, is dropped.
- **It proposes and you decide.** Memory changes, cards, gap sentences and chat scenes each come with a reason and evidence. Nothing changes until you accept it, and earlier versions of the memory can be restored.
- **The rules check it too.** A sentence with a known word whose ending breaks harmony or d/t is thrown out by the word engine (`src/tr/verify.ts`) before anyone sees it.
- **It's measured on new sentences.** Accuracy before a dream is compared with later answers to freshly built sentences. The dream's own sentences don't count, and one that hasn't stuck after six tries is dropped.
- **It can run at night.** A Claude session outside the page can do the dreaming while the app is closed: [docs/night.md](docs/night.md).

## Where your data lives

In claude.ai, everything is stored in the artifact's private per-person store under `data/users/<you>/`: `deck2`, `profile2`, `log2` and `skills2`. A nightly dream arrives in `night`, which the app only reads. The first version's documents (`deck`, `profile`, `log`) are read once to carry progress over and are never changed, so they remain as a backup.

Run locally, the app falls back to `localStorage` and the Claude features are switched off.

## Develop

```sh
npm install
npm run dev      # local preview (Claude features off outside claude.ai)
npm test         # word forms, answer checking, exercises, scheduler, migration, adapting, dreams
npm run build    # writes dist/artifact.html, the single page that gets published
```

To publish a new version, build and publish `dist/artifact.html` to the same artifact. It needs the capabilities `sample` (asks Claude on your plan), `db` and `user` (your saved progress).

## Code map

- `src/tr/` Turkish: word forms and their reasons (`morph`), vocabulary for exercises (`lexicon`), checking and diagnosing answers (`check`)
- `src/content/` the 16 steps, cards, chat scenes and coffee fortunes
- `src/learn/` memory model (`fsrs`), exercise generator (`exercises`), putting rounds together (`session`), explaining a wrong answer in plain German (`why`)
- `src/state.ts` what is remembered, and applying or measuring dreams
- `src/store.ts` loading, saving and carrying over the first version's data
- `src/ai.ts` everything that asks Claude, and the checks on what comes back
- `src/sound.ts` every sound, made with Web Audio; one listener gives all buttons a default, moments such as a right answer call `sound()` themselves
- `src/ui/` the screens, with `art` (dishes) and `people` (family portraits); `src/app.ts` holds them together
- `src/ui/scenes/` the pictures that explain (`art` draws, `index` makes them playable, `why` picks one for a mistake); which picture asks what is in `src/content/visuals.ts`, the research and the rules for them in `docs/visuals.md`
- `scripts/build-artifact.mjs` inlines the build into one page
