<p align="center">
  <img src="./.github/assets/jbbjuno-logo.png" width="240" alt="jbbjuno seal: still builds on my machine, not guaranteed, $0.00 forever" />
</p>

<h1 align="center">jbbjuno</h1>

<p align="center">
  <strong>From "deprecated" to "still builds on my machine".</strong><br />
  The Greatest Fork Of All Time* · $0.00<br />
  <sub>*Ranked #1 by the person who forked it. Nobody else voted.</sub>
</p>

<p align="center">
  <a href="https://github.com/codecustard/jbbjuno"><img src="https://img.shields.io/github/last-commit/codecustard/jbbjuno/main?commit&style=flat-square" alt="Last Commit" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT License" /></a>
  <a href="https://github.com/junobuild/juno"><img src="https://img.shields.io/badge/fork%20of-junobuild%2Fjuno-lightgrey?style=flat-square" alt="Fork of junobuild/juno" /></a>
  <img src="https://img.shields.io/badge/price-%240.00-brightgreen?style=flat-square" alt="Price: $0.00" />
</p>

> [!IMPORTANT]
> **The fine print. This README is written like an infomercial. This box is not.**
>
> - This is an **unofficial community fork** of [junobuild/juno](https://github.com/junobuild/juno). Not affiliated with or endorsed by the Juno team.
> - Upstream has marked Juno **deprecated and no longer maintained**, and advises against new projects on it. For anything you cannot afford to lose, that advice still stands.
> - This fork is **best effort**: keep the code building, keep this page true, fix what I can. No roadmap. No promises.
> - The hosted Console, the docs site, the npm packages and the Docker images belong to upstream. This fork does not control them. See [What still works?](#what-still-works)

###### THE OFFER

## Juno got deprecated. Do you want jbbjuno?

I did. So I pressed Fork and named it jbbjuno. One click. Best click of my entire life.

The maintainers moved on. The code is still good. Unbelievably good. It is MIT licensed. It is yours. Forever. Literally forever.

No subscription. No upsell. No account needed to try it. No catch. Not even a small one.

One fork. One README. One honest table of what still works. This is the single greatest README about a deprecated backend platform you will read today.

**Regular price: $0.00. Today only: $0.00. You save 100% of nothing.** [Start the walkthrough →](#from-zero-to-deployed--5-lessons--000)

###### THE PRODUCT

## What do you actually get?

jbbjuno is Juno with a new name on the box: a platform for hosting static websites, building web applications, and running serverless functions, with the privacy and control of self-hosting.

Every project runs in its own WASM container, called a Satellite. You own it. You control it. Think **Vercel + Firebase + self-hosting**. In one place. At the same time.

No servers to manage. Zero. Not one. I counted. No infrastructure to babysit. No third party holding your data.

Eight. Entire. Services.

**8 services · 6 modules · 13 shortcuts · 1 license · 0 servers · $0.00**

- 🔑 Authentication · [Read the docs →](https://juno.build/docs/build/authentication)
- 📦 Datastore · [Read the docs →](https://juno.build/docs/build/datastore)
- 📂 File Storage · [Read the docs →](https://juno.build/docs/build/storage)
- 🌐 Hosting · [Read the docs →](https://juno.build/docs/build/hosting)
- ⚙️ Serverless Functions · [Read the docs →](https://juno.build/docs/build/functions)
- 📊 Analytics · [Read the docs →](https://juno.build/docs/build/analytics)
- 👀 Monitoring · [Read the docs →](https://juno.build/docs/management/monitoring)
- 💾 Snapshots · [Read the docs →](https://juno.build/docs/management/snapshots)

<br />

![A screenshot of the Console](./src/frontend/static/images/console_screenshot.png)

<br />

###### THE COURSE

## From zero to deployed · 5 lessons · $0.00

Real commands. Real code. Five lessons that will change the way you look at this README. Stop after any one and you still learned something.

One thing before you start. The command is `jbbjuno`. Underneath, it runs upstream's `juno` CLI, so every `juno` command works after it, the help text still says juno, the config file is still `juno.config.ts`, and the packages are still `@junobuild/*`. Same engine. New sticker.

### Lesson 1 · Scaffold a project · $0.00

One command. Possibly the most powerful command on this entire page. Pick your package manager.

```bash
# with npm
npm create jbbjuno@latest
# with pnpm
pnpm create jbbjuno
# with yarn
yarn create jbbjuno
```

Underneath, that runs upstream's scaffolder, `create-juno`. Same templates. New sticker.

### Lesson 2 · Run it all on your own machine · $0.00

No account. No sign-up. No cloud bill. The [emulator](https://github.com/junobuild/juno-docker) is a full production-like environment that runs locally with Docker or Podman.

```bash
# get the jbbjuno command
npm i -g jbbjuno

# start everything
jbbjuno make werk
```

`make werk` is a shortcut for `jbbjuno emulator start`. Both work. So does the original: `npm i -g @junobuild/cli`, then `juno emulator start`.

[See the local development guide →](https://juno.build/docs/guides/local-development)

### Lesson 3 · Store your first document · $0.00

Two imports. One call. Data saved. People have cried. (Me. Once. Unrelated.)

```typescript
// Initialize your Satellite
import { initSatellite } from '@junobuild/core';
await initSatellite();

// Store data
import { setDoc } from '@junobuild/core';
await setDoc({
	collection: 'posts',
	doc: {
		key: 'my-post',
		data: { title: 'Hello jbbjuno!' }
	}
});
```

### Lesson 4 · Write a serverless function · $0.00

But wait. There is MORE. There is a whole backend. TypeScript or Rust, your choice, deployed to your own container.

**TypeScript:**

```typescript
import { j } from '@junobuild/schema';
import { defineQuery } from '@junobuild/functions';

export const hello = defineQuery({
	args: j.strictObject({
		name: j.string()
	}),
	handler: ({ data }) => {
		return { message: `Hello, ${data.name}!` };
	}
});
```

**Rust:**

```rust
#[ic_cdk::query]
fn hello(name: String) -> String {
    format!("Hello, {}!", name)
}
```

### Lesson 5 · Deploy · $0.00

Two commands. Frontend and functions. Done. That is it. That is the whole lesson.

```bash
# Deploy your frontend (same as: jbbjuno hosting deploy)
jbbjuno ship it

# Deploy your serverless functions (same as: jbbjuno functions publish)
jbbjuno ship brain
```

Deploying targets a Satellite, and the hosted side of that is upstream's. Read [What still works?](#what-still-works) before you count on it.

[Set up GitHub Actions →](https://juno.build/docs/guides/github-actions)

###### THE SHORTCUT

## Too busy to read a manual?

Then do not read one. The `jbbjuno` command works three ways. Three. In one command.

**1. The regular way.** Every `juno` command, passed straight through. `jbbjuno hosting deploy`. Boring. Reliable.

**2. The cheeky way.** Thirteen fixed phrases. No AI. Each one is exactly one real command.

| Say this                       | It runs                  |
| ------------------------------ | ------------------------ |
| `jbbjuno make werk`            | `juno emulator start`    |
| `jbbjuno no more werk`         | `juno emulator stop`     |
| `jbbjuno ship it`              | `juno hosting deploy`    |
| `jbbjuno ship brain`           | `juno functions publish` |
| `jbbjuno wat`                  | `juno status`            |
| `jbbjuno who dis`              | `juno whoami`            |
| `jbbjuno let me in`            | `juno login`             |
| `jbbjuno open sesame`          | `juno open`              |
| `jbbjuno save game`            | `juno snapshot create`   |
| `jbbjuno feed the walrus`      | `jbbjuno walrus deploy`  |
| `jbbjuno is the walrus hungry` | `jbbjuno walrus status`  |
| `jbbjuno is it dead yet`       | `jbbjuno pulse`          |
| `jbbjuno save everything`      | `jbbjuno backup`         |

**3. The just-ask way.** Type anything else. A model answers with one real command. You see it. You approve it. Then it runs.

```
$ jbbjuno pls put my site online
To the internet with it.

I would run:  jbbjuno hosting deploy
Because:      You want the site live.

This one changes or removes things. Type "yes" to run it:
```

Now the part no infomercial tells you:

- **The AI is optional.** Bring your own Anthropic or OpenAI-style key, or run Ollama locally. Without one, ways 1 and 2 work exactly the same. Still $0.00.
- **It only suggests.** Nothing runs until you say so. Deploys, deletes, restores, upgrades and stops need the whole word `yes`.
- **It picks from a fixed list.** One real command and a handful of flags. It cannot run scripts or anything outside `juno`.
- **It sends your sentence and the command list.** No files. No config. No environment.
- **It can be wrong.** Read the command before you approve it.

[Read the full jbbjuno command guide →](./packages/jbbjuno/README.md)

###### BUT WAIT

## Hosting bill got scary? Feed the walrus.

One more thing. Not in the original. Brand new. Exclusive to this fork. Your built site can now go somewhere other than the Internet Computer.

> [!WARNING]
> **New, and tested on testnet.** Both commands have done real deploys on testnet, a first deploy and an update each (Dec 7, 2026). The NEAR one is live at [jbbjuno-test.testnet.page](https://jbbjuno-test.testnet.page). The Walrus one stored this landing page as a Walrus Site (testnet has no public portal to browse it, so there is no link). Mainnet has not been tried for either. Try testnet first, and [open an issue](https://github.com/codecustard/jbbjuno/issues) with what you see.

`jbbjuno walrus deploy` puts your built site on [Walrus Sites](https://docs.wal.app), the storage network on Sui. Same folder you would give to `juno hosting deploy`. Different planet.

```bash
# build your site first, then:
jbbjuno walrus deploy                        # testnet, 1 epoch, asks before spending
jbbjuno walrus deploy -n mainnet -e 4        # mainnet, about 56 days, asks for a full "yes"
jbbjuno feed the walrus                      # same as the first line, but funnier
```

It shows you the folder, the network, how long it will be stored and the exact command before anything is spent.

The fine print, in full:

- **It needs Mysten's tools.** `site-builder`, the `walrus` CLI and a Sui wallet. jbbjuno tells you how to install them if they are missing. It wraps them; it does not replace them.
- **It costs WAL and SUI.** Testnet tokens on testnet. Real ones on mainnet. Not $0.00. The only thing on this page that is not $0.00.
- **It expires.** Storage is bought in epochs (1 day on testnet, 14 days on mainnet, 53 at most). Deploy again to renew.
- **Files only.** No datastore, no auth, no functions. Those live in a Juno Satellite. A frontend that uses them keeps talking to its Satellite on the Internet Computer.
- **Seeing it:** on mainnet, `wal.app` needs a SuiNS name pointed at the site. Testnet has no public portal.

[Read the Walrus part of the command guide →](./packages/jbbjuno/README.md#deploying-to-walrus)

### And that is not all. There is also NEAR.

Two. Two extra hosts. In one fork.

`jbbjuno near deploy` puts the same folder on NEAR as a [web4](https://github.com/vgrichina/web4) site. This one comes with an address: `name.near` is served at `https://name.near.page`.

```bash
jbbjuno near deploy --account name.testnet --deploy-contract   # first time
jbbjuno near deploy --account name.testnet                     # every time after
```

- **Nothing big to install.** It runs [`web4-deploy`](https://github.com/vgrichina/web4-deploy) through `npx`, which fetches it the first time (about 150 MB).
- **It needs a NEAR account and its key**, in `~/.near-credentials` or `NEAR_SIGNER_KEY`.
- **It costs NEAR**, paid by that account. The upload tool prints an estimate and asks before uploading. Its estimate for this fork's own landing page was about 0.002 NEAR.
- **`--deploy-contract` replaces whatever contract is on the account.** Use an account that exists only for the site. jbbjuno makes you type `yes` for that one.
- **Files only**, same as Walrus.

[Read the NEAR part of the command guide →](./packages/jbbjuno/README.md#deploying-to-near)

###### ONE LAST THING

## Leaving the Internet Computer? Take your Motoko with you.

Operators are standing by. The operator is a language model.

`jbbjuno convert` reads your Motoko and writes a first draft of the same contract for Sui (Move) or NEAR (Rust). You choose.

```bash
jbbjuno convert src/main.mo --to sui     # Sui Move package
jbbjuno convert src/ --to near           # NEAR contract, from a folder of .mo files
```

It tells you which files it will read, which model they go to and where the draft lands, then asks before sending anything.

> [!CAUTION]
> **The draft is a starting point, not a contract.** A model wrote it. Nobody compiled it, tested it or audited it. Canisters, Move objects and NEAR contracts work differently, so some things never translate one-to-one: calls between canisters, upgrades and stable memory, timers, cycles, and numbers that cannot overflow in Motoko but can everywhere else. Every run writes a `CONVERSION_NOTES.md` listing what to check. Read it before anything else, and do not put value behind the result until someone who knows the target has reviewed it.

- **It needs a model.** Your own Anthropic or OpenAI-style key, or a local Ollama. No model, no convert.
- **Your code leaves your machine** unless that model is local. It says where before it sends.
- **It never overwrites, compiles or deploys.** It writes a new folder and stops.
- **Untested against a real model so far.** The plumbing is tested; the quality of a real translation is not. Tell me how it goes.

[Read the convert part of the command guide →](./packages/jbbjuno/README.md#converting-motoko)

###### NEW IN 0.2.0

## Is it dead yet?

You were going to ask. Now there is a command.

```bash
jbbjuno is it dead yet        # asks upstream's 8 public addresses if they still answer
jbbjuno save everything       # downloads a snapshot and files your config beside it
jbbjuno is the walrus hungry  # says when your Walrus sites expire
jbbjuno receipts              # what you deployed from this folder, and when
```

- **`pulse`** prints `ALIVE`, `CHANGED`, `GONE` or `???` for the hosted Console, the docs, the module downloads, the npm packages, the emulator image and the source repository. Read-only. Answering is not the same as maintained.
- **`backup`** runs the real `juno snapshot download`, then copies your config and who you are signed in as into a dated folder, with a note on how to put it back. It never restores or deletes. Not yet run against a real Satellite: check `.snapshots/` yourself the first time.
- **Receipts** are printed after every Walrus or NEAR deploy that worked, and kept in `.jbbjuno/deploys.jsonl`. No keys. No prices. jbbjuno's cut: $0.00.
- **`walrus status`** reads those receipts and counts down to the earliest date each site could expire, because Walrus storage runs out quietly.

[Read the guide →](./packages/jbbjuno/README.md#keeping-an-eye-on-things)

###### THE BUNDLE

## Want everything at once?

The Everything Bundle · $0.00. Years of someone else's hard work. One clone. The whole codebase. Console, Satellite, Mission Control, Orbiter, Observatory, Sputnik, and the tests.

You need [Node.js](https://nodejs.org/en), [Rust and Cargo](https://doc.rust-lang.org/cargo/getting-started/installation.html), and Docker.

```bash
git clone https://github.com/codecustard/jbbjuno
cd jbbjuno
npm run bootstrap:ci
```

Then two terminals:

```bash
# 1. the local emulator
npm run emulator

# 2. the Console front-end
npm run dev
```

Live reload on both. Building the modules, the extra tools, and testing with a sample app: [Read HACKING.md →](HACKING.md)

###### THE HONEST PART

## What still works?

Every infomercial skips this slide. This one does not. The most honest table in the history of forks. No exaggeration in the table itself.

| Piece                                     | Who runs it | What that means for you                                                                                                     |
| ----------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| This repository (Console, modules, tests) | This fork   | Code stays here under MIT. Read it, build it, run it locally.                                                               |
| Your existing Satellites                  | You         | They are your containers. Upstream going quiet does not hand them to anyone else.                                           |
| Docs at [juno.build](https://juno.build)  | Upstream    | Still the best reference. The source is in [junobuild/docs](https://github.com/junobuild/docs) if the site ever goes away.  |
| Hosted Console                            | Upstream    | May change or close without notice. Do not assume new sign-ups keep working.                                                |
| The `jbbjuno` command                     | This fork   | A wrapper around upstream's CLI, on npm as `jbbjuno` and `create-jbbjuno`. It stops working if upstream unpublishes theirs. |
| `@junobuild/*` npm packages and CLI       | Upstream    | Published versions should stay installable. Do not count on new releases.                                                   |
| Emulator Docker images                    | Upstream    | Same story: existing images should keep working. Do not count on updates.                                                   |

Something in this table out of date? [Open an issue →](https://github.com/codecustard/jbbjuno/issues)

Not hosting advice.

###### THE GUARANTEE

## Is there a guarantee?

No. Absolutely not. The strongest non-guarantee in all of open source.

Here is what there is instead:

- **The goal:** the code keeps building and this page keeps telling the truth.
- **Welcome:** bug reports, dependency bumps, fixes, and docs that help the next person.
- **Not included:** new features, a hosted service, a support line, or a team.
- **If upstream comes back:** use theirs. This page will say so at the top.

###### MORE

## Still reading?

Incredible. Almost nobody makes it this far. You are basically a maintainer now.

- [Guides & Examples →](https://juno.build/docs/category/guides-and-examples)
- [Full documentation →](https://juno.build)
- [Showcase of live projects →](https://juno.build/showcase)
- [Developing jbbjuno itself →](HACKING.md)
- [The upstream repository →](https://github.com/junobuild/juno)

###### CREDITS

## Who actually built this?

Not me. I pressed one button. [David Dal Busco](https://github.com/peterpeterparker) and the Juno contributors did. Every good idea in this codebase is theirs.

Released under the [MIT License](./LICENSE), same as upstream. The original copyright notice stays in place.

[Get the code →](https://github.com/codecustard/jbbjuno)
