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

**8 services · 6 modules · 1 license · 0 servers · $0.00**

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

One thing before you start. The name on the box is jbbjuno. The commands still say `juno`, because the CLI and the `@junobuild/*` packages are upstream's and keep their names. Same engine. New sticker.

### Lesson 1 · Scaffold a project · $0.00

One command. Possibly the most powerful command on this entire page. Pick your package manager.

```bash
# with npm
npm create juno@latest
# with pnpm
pnpm create juno
# with yarn
yarn create juno
```

### Lesson 2 · Run it all on your own machine · $0.00

No account. No sign-up. No cloud bill. The [emulator](https://github.com/junobuild/juno-docker) is a full production-like environment that runs locally with Docker or Podman.

```bash
npm i -g @junobuild/cli
juno emulator start
```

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
# Deploy your frontend
juno hosting deploy

# Deploy your serverless functions
juno functions publish
```

Deploying targets a Satellite, and the hosted side of that is upstream's. Read [What still works?](#what-still-works) before you count on it.

[Set up GitHub Actions →](https://juno.build/docs/guides/github-actions)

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

| Piece                                     | Who runs it | What that means for you                                                                                                    |
| ----------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| This repository (Console, modules, tests) | This fork   | Code stays here under MIT. Read it, build it, run it locally.                                                              |
| Your existing Satellites                  | You         | They are your containers. Upstream going quiet does not hand them to anyone else.                                          |
| Docs at [juno.build](https://juno.build)  | Upstream    | Still the best reference. The source is in [junobuild/docs](https://github.com/junobuild/docs) if the site ever goes away. |
| Hosted Console                            | Upstream    | May change or close without notice. Do not assume new sign-ups keep working.                                               |
| `@junobuild/*` npm packages and CLI       | Upstream    | Published versions should stay installable. Do not count on new releases.                                                  |
| Emulator Docker images                    | Upstream    | Same story: existing images should keep working. Do not count on updates.                                                  |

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
