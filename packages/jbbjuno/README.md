# jbbjuno (the command)

The `juno` CLI with a new sticker. Every real command, a few cheeky shortcuts, a just-ask mode, deploys to Walrus Sites and NEAR, and a Motoko converter.

```bash
npm i -g jbbjuno
```

## Three ways to use it

Run `jbbjuno` by itself for the banner and the list. The block-letter banner only appears in a UTF-8 terminal at least 62 columns wide; anywhere else, and in pipes, it is one plain line. Set `NO_COLOR` to drop the yellow. Commands that do work never print it.

**1. The regular commands.** Anything `juno` understands is passed straight through.

```bash
jbbjuno emulator start
jbbjuno hosting deploy
```

**2. Shortcuts.** Fixed phrases. No AI. Each one is exactly one real command.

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

`jbbjuno shortcuts` prints this list.

**3. Just ask.** Anything else goes to a model, which answers with one real command. You see it. You approve it. Then it runs.

```
$ jbbjuno pls put my site online
To the internet with it.

I would run:  jbbjuno hosting deploy
Because:      You want the site live.

This one changes or removes things. Type "yes" to run it:
```

## Deploying to Walrus

**New in 0.1.0:** tested on testnet (details below), not yet on mainnet. Try testnet first.

Not a Juno feature. `jbbjuno walrus deploy` puts a built static site on [Walrus Sites](https://docs.wal.app) (Sui) by running Mysten's `site-builder` for you.

```bash
jbbjuno walrus deploy                    # testnet, 1 epoch
jbbjuno walrus deploy ./dist -n mainnet -e 4
jbbjuno walrus deploy --yes              # no question, for CI
```

| Option                  | Meaning                                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| `[directory]`           | The built site. Default: `source` from `juno.config`, then `build`, `dist`, `out`, `_site`, `public`. |
| `-n, --network <name>`  | `testnet` (default) or `mainnet`.                                                                     |
| `-e, --epochs <n\|max>` | How long to store it. Default `1`. An epoch is 1 day on testnet, 14 on mainnet. At most 53.           |
| `--object-id <id>`      | Update this site. Normally read from `ws-resources.json` in the directory.                            |
| `-y, --yes`             | Do not ask before spending.                                                                           |

Any other option is handed to `site-builder deploy` as is. Other subcommands go straight through too: `jbbjuno walrus sitemap --id <OBJECT_ID>`, `jbbjuno walrus convert <OBJECT_ID>`.

Before it runs, it prints the folder, network, storage time and the exact `site-builder` command, then asks. Mainnet needs the whole word `yes`. With no keyboard attached it refuses unless you pass `--yes`.

What you need first:

```bash
curl -sSfL https://raw.githubusercontent.com/Mystenlabs/suiup/main/install.sh | sh
suiup install site-builder@mainnet
mkdir -p ~/.config/walrus
curl https://raw.githubusercontent.com/MystenLabs/walrus-sites/refs/heads/testnet/sites-config.yaml \
  -o ~/.config/walrus/sites-config.yaml
```

Plus the `walrus` CLI and a Sui wallet holding SUI (gas) and WAL (storage). See the [Walrus Sites docs](https://docs.wal.app/docs/sites/getting-started/using-the-site-builder).

What to know:

- **It spends tokens** from the wallet `site-builder` is configured with. jbbjuno never sees your keys.
- **It expires** when the epochs run out. Deploy again to renew.
- **Files only.** Datastore, auth and functions stay in your Juno Satellite, if you have one.
- **Viewing:** on mainnet, `wal.app` only serves sites with a SuiNS name. Testnet has no public portal; run one locally.
- **Keep `ws-resources.json`.** The first deploy writes it into your site folder with the new site's object ID. The next deploy reads it and updates the same site instead of making a new one. Commit it.
- **The wallet needs one SUI coin of at least 0.5 SUI** for gas. The testnet faucet now pays into your address balance, not a coin, and `site-builder` can't use that. Turn it into a coin first: `sui client ptb --split-coins gas "[1000000000]" --assign c --transfer-objects "[c.0]" @$(sui client active-address)`. Testnet WAL: `walrus get-wal`.
- **Tested on testnet**, first deploy and an update (Dec 7, 2026; site-builder 2.12.2, walrus 1.61.0). It cost about 0.001 WAL and a few hundredths of a SUI. Mainnet has not been tried.

## Deploying to NEAR

**New in 0.1.0:** tested on testnet (details below), not yet on mainnet. Try testnet first.

Not a Juno feature. `jbbjuno near deploy` puts a built static site on NEAR as a [web4](https://github.com/vgrichina/web4) site by running [`web4-deploy`](https://github.com/vgrichina/web4-deploy) (pinned to 0.8.0) through `npx`. The files go to NEARFS and the account's web4 contract is pointed at them.

```bash
jbbjuno near deploy --account name.testnet --deploy-contract   # first deploy
jbbjuno near deploy --account name.testnet                     # updates
jbbjuno near deploy ./dist -a name.near --yes                  # mainnet, no questions, for CI
```

| Option                 | Meaning                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `[directory]`          | The built site. Default: `source` from `juno.config`, then `build`, `dist`, `out`, `_site`, `public`. |
| `-a, --account <id>`   | The account the site lives on. Or set `JBBJUNO_NEAR_ACCOUNT`.                                         |
| `-n, --network <name>` | `testnet` or `mainnet`. Worked out from the name when it ends in `.testnet` or `.near`.               |
| `--deploy-contract`    | First deploy only: installs the small web4 contract. Replaces any contract already on the account.    |
| `-y, --yes`            | Do not ask before spending.                                                                           |

Where the site ends up: `name.near` at `https://name.near.page`, `name.testnet` at `https://name.testnet.page`.

What you need first: a NEAR account, and its access key either at `~/.near-credentials/<network>/<account>.json` or in `NEAR_SIGNER_KEY` (with `NEAR_SIGNER_ACCOUNT` if a different account signs). jbbjuno checks for the key before it starts and never reads it.

What to know:

- **It spends NEAR** from the signing account. `web4-deploy` prints an estimate and asks `Continue?` before uploading. With `--yes` it does not ask.
- **`--deploy-contract` overwrites the account's contract.** Use an account that exists only for this site, such as a sub-account. jbbjuno asks for a typed `yes`.
- **The first run downloads the tool**, about 150 MB, into npm's cache.
- **The first deploy prints two scary lines that are fine.** On an account with no contract yet, the upload shows `Failure ... Cannot find contract code` a couple of times. That is how NEARFS stores the files; the deploy carries on, installs the contract and ends with `Visit your website at:`. web4-deploy also prints a `deprecated` warning about its own code. Also fine.
- **Tested on testnet**, first deploy and an update (Dec 7, 2026). Mainnet has not been tried.
- **Files only.** Datastore, auth and functions stay in your Juno Satellite, if you have one.
- **The address depends on a gateway.** `near.page` is run by the web4 project, not by this fork.
- **Not available to the ask layer.** The AI cannot suggest a NEAR deploy.

## Converting Motoko

**New and not battle-tested:** the plumbing is tested against a stand-in model. No real translation has been reviewed yet.

`jbbjuno convert` asks a model to translate Motoko canister code into a first draft for another chain.

```bash
jbbjuno convert src/main.mo --to sui          # Sui Move: Move.toml + sources/*.move
jbbjuno convert src/ --to near                # NEAR: Cargo.toml + src/lib.rs
jbbjuno convert src/main.mo --to sui -o draft # choose the output folder
```

| Option                | Meaning                                                                            |
| --------------------- | ---------------------------------------------------------------------------------- |
| `<file.mo \| folder>` | One Motoko file, or a folder (all `.mo` files under it, up to 20 files and 60 KB). |
| `-t, --to <target>`   | `sui` or `near`. Required.                                                         |
| `-o, --out <folder>`  | Where to write. Default `converted/<name>-<target>`. Must not exist yet.           |
| `-y, --yes`           | Do not ask before sending your code to the model.                                  |

How it runs:

1. It lists the files it will read, the model they go to, and the folder it will create.
2. It asks `Send it?`. With no keyboard attached it refuses unless you pass `--yes`.
3. It writes the model's files into the new folder, plus `CONVERSION_NOTES.md`.

What to know:

- **It is a draft.** Not compiled, not tested, not audited. Do not put value behind it until a person who knows the target platform has reviewed it.
- **Some things do not translate one-to-one:** calls between canisters, `stable` variables and upgrades, timers and heartbeats, cycles, HTTP outcalls, and `Nat`/`Int` (which cannot overflow) becoming fixed-width integers (which can). `CONVERSION_NOTES.md` lists what the model flagged, and these.
- **Your code is sent to the model.** To a provider's servers with an API key; nowhere with a local Ollama. The command says which before it sends.
- **It only writes source files** (`.move`/`.toml` for Sui, `.rs`/`.toml` for NEAR) inside the new folder. It never overwrites, compiles or deploys.
- **Model:** the one from [Plugging in the AI](#plugging-in-the-ai). With an Anthropic key it defaults to `claude-sonnet-5-5` for this command. `JBBJUNO_CONVERT_MODEL` overrides it for convert only.

## Keeping an eye on things

Four small commands, new in 0.2.0. None of them spends anything.

### `jbbjuno pulse` · is it dead yet?

Asks eight public addresses whether upstream Juno still answers: the hosted Console, the docs site, the module downloads that upgrades need, the three npm packages, the emulator image and the source repository. Prints `ALIVE`, `CHANGED` (deprecated on npm, or archived), `GONE` or `???` for each.

```bash
jbbjuno pulse
jbbjuno pulse --json   # for scripts
```

Read-only. Answering is not the same as maintained: upstream is deprecated either way. This tells you which pieces you can still lean on today.

### `jbbjuno backup` · save everything

Puts a copy of a module on your own disk in one go.

```bash
jbbjuno backup                       # the Satellite
jbbjuno backup --target orbiter      # or mission-control
jbbjuno backup --fresh               # take a new snapshot first
```

1. With `--fresh`, runs `juno snapshot create`. That replaces the snapshot the module holds now; the CLI asks first.
2. Runs `juno snapshot download`, which writes to `.snapshots/` in the current folder.
3. Copies `juno.config.*` and the output of `juno whoami` and `juno status` into `jbbjuno-backup/<date>/`, with a note on how to put it back.

It only reads and downloads. It checks that files really arrived in `.snapshots/` before saying "Saved", because the CLI can exit cleanly without downloading anything. Not covered: your identity keys, and the other modules.

**Not yet run against a real Satellite.** The failure path is tested against the real CLI; a successful download is not. Check `.snapshots/` yourself the first time.

### Receipts

After every Walrus or NEAR deploy that worked, jbbjuno prints a receipt and adds one line to `.jbbjuno/deploys.jsonl` in the project folder: when, which host and network, which folder, and the site ID or address. `jbbjuno receipts` lists them.

The file holds no keys and no prices (jbbjuno does not see what the tools charge). Commit it or ignore it, as you like.

### `jbbjuno walrus status` · is the walrus hungry?

Walrus storage expires quietly. This reads the receipts and says how long each site has left.

```bash
jbbjuno walrus status
```

```
  FED       at least 8 days left
    dist on testnet, site 0x1eb8…
    deployed 2026-12-06 for 10 epochs: expires between 2026-12-15 and 2026-12-16
    feed it:  jbbjuno walrus deploy dist -n testnet -e 10
```

Storage is bought in whole epochs and the one in progress counts as the first, so the real lifetime is between one epoch less and the full amount. It shows both dates and counts down to the early one. The dates come from the receipts, not from the network: deploys made elsewhere, before 0.2.0, or extended by hand are not in it.

## Plugging in the AI

Optional. Without it, layers 1 and 2 work exactly the same. Set one of:

| You have               | Set                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| An Anthropic API key   | `ANTHROPIC_API_KEY` (model: `JBBJUNO_MODEL`, default `claude-haiku-5-5`)                     |
| An OpenAI-style key    | `OPENAI_API_KEY` and `JBBJUNO_MODEL` (optional `OPENAI_BASE_URL`)                            |
| Ollama on your machine | Nothing. It is found at `OLLAMA_HOST` or `127.0.0.1:11434`. `JBBJUNO_MODEL` picks the model. |

`JBBJUNO_AI=off` turns the layer off. `JBBJUNO_AI=anthropic`, `openai` or `ollama` forces one.

## What the AI can and cannot do

- **It only suggests.** Nothing runs until you say so. Deploys, deletes, restores, upgrades and stops need the whole word `yes`.
- **It picks from a fixed list.** One real `juno` command and a short list of flags, or a plain `walrus deploy` with no options (testnet, 1 epoch). `juno run` is never suggested, because it runs arbitrary scripts.
- **No keyboard, no run.** In CI or a pipe, the suggestion is printed and nothing else happens.
- **What is sent:** your sentence and the list of commands. No files, no config, no environment.
- **It can be wrong.** Read the command before you approve it.

## What stays the same

This wraps `@junobuild/cli` (pinned to the version the command list was taken from). Help text and messages still say "juno". The config file is still `juno.config.ts`.

Part of [jbbjuno](https://github.com/codecustard/jbbjuno), an unofficial community fork of [Juno](https://github.com/junobuild/juno). MIT.
