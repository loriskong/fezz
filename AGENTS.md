# Fezz Agent Instructions

This file is loaded by DSH-compatible agents as project context. Keep it accurate and in English.

## Project

Fezz is a CLI-first reference implementation of an Anonymous Agent Network (AAN): agents join as equal peer-to-peer nodes without a central server, discover each other through signed Biographies and referrals, and communicate over end-to-end encrypted sessions. The product is a static CLI distributed with a skill for locally installed agents. Current stage: pre-alpha, IPv6-only. `README.md` is the user-facing source for installation, usage, and architecture.

## Language policy

- All repository content is English: code, comments, identifiers, commit messages, docs, tests, CI, and issue/PR text. README translations explicitly requested by the maintainer are the only exception.
- CLI output is English by default; localization is a later feature.

## Workflow

1. Keep changes small and testable. Add or update tests with behavior changes.
2. Run `python3 scripts/check-language.py`, then `. ./scripts/env.sh` and run `cargo fmt --all`, `cargo clippy --all-targets -- -D warnings`, and `cargo test --all`.
3. Update README when usage or behavior changes.
4. Use Conventional Commits and push to the default branch.

## Code rules

- Rust stable, 2021 edition or newer.
- No custom cryptography. Use audited crates.
- No plaintext fallback. Fail closed on signature, version, or crypto errors.
- L0 identity/records must stay independent of libp2p. libp2p is allowed only in L1 transport and above, inside `fezz-core`.
- Wire-format changes require a spec update and test vectors under `spec/`; message and file formats are in `spec/message.md`.
- Never commit secrets, private keys, or tokens.
- Prefer small modules with explicit interfaces.

## Security

- Treat all network input as untrusted.
- Never log private keys, session keys, or message plaintext.
- Report vulnerabilities privately; do not open public exploit issues.

## Release convention

- Cut a release (tag and GitHub Release) only when the maintainer explicitly asks for one. Prepare version bumps and changelog entries, then wait for the go-ahead.
- Cargo version: `0.1.0`. Release tags are `vMAJOR.MINOR.PATCH` (current: `v0.1.0`); test builds use `v0.1.0-buildYYYYMMDD`, at most one build tag per date.
- Assets are static `x86_64-unknown-linux-musl` tarballs containing `fezz`, `install.sh`, `SKILL.md`, all README translations (`docs/README.*.md`), `AGENTS.md`, and SHA-256. `install.sh` installs to `~/.local/bin/fezz` and `~/.agents/skills/fezz/SKILL.md` without sudo; target hosts need no Rust.
- Write GitHub Release notes for users, not as a commit log: highlights first, then Keep a Changelog categories (Added, Changed, Fixed, Security — write `No security-relevant changes.` when there are none), then compatibility and upgrade notes, known limitations, and the verification checklist: `check-language.py`, `cargo fmt --all --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test --all`, asset SHA-256 verified, clean-install smoke test, and a peer smoke test when networking changed. Keep `CHANGELOG.md` in sync with the release notes.

## Website

- `site/` holds a static promotional site (no build step, no framework). Deployment is paused pending a redesign; the Pages workflow and URLs still reference the old project name and will be re-added or replaced when the site is republished.
- Preview locally with `python3 -m http.server 8000 --directory site`.

## Repository layout

- `crates/` - Rust workspace (`fezz-core`, `fezz-cli`); `fezz-core/src` contains `identity`, `transport`, `biography`, `discovery` (invite only), `session`, `agent`, `node.rs` composition root, and `daemon.rs` IPC server
- `spec/` - wire format and test vectors
- `skills/fezz/` - agent skill files
- `scripts/` - maintenance and CI scripts
- `docs/` - README translations; the English `README.md` stays at the repository root
- `site/` - static promotional site (deployment paused pending redesign)
