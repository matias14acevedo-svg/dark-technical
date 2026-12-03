# Security policy

## Supported versions

| Version | Supported |
|---|---|
| 1.2.x | yes |
| < 1.2 | no |

## Reporting a vulnerability

Do **not** open a public issue for a security problem. Use GitHub's private vulnerability reporting:

<https://github.com/matias14acevedo-svg/dark-technical/security/advisories/new>

Include:

- affected version;
- a minimal reproduction (JSON spec, component call, or SVG);
- the impact (for example, script injection through a label);
- any suggested fix.

You will receive an acknowledgement within 72 hours when possible. Please allow time for a fix and release before public disclosure.

## Scope

The project renders SVG and HTML strings. Relevant issues include:

- XML/HTML injection through unescaped labels or attributes;
- duplicate or predictable IDs that break page semantics;
- path traversal in the gallery server;
- unsafe HTML output from the generator;
- denial of service through pathological input;
- dependency or workflow compromise.

## Design boundaries

- The gallery server is a local development tool, not a production server. It serves files under the repository root and rejects paths outside it.
- The generator does not fetch remote content.
- The project has no npm dependencies; adding one requires review.
- Chakra Petch font files are distributed under the SIL Open Font License 1.1 with their license notice.

## Hardening notes

- Labels pass through `escapeXml()`.
- Document helpers use unique ID prefixes.
- HTML output escapes the title and description.
- Do not pass untrusted raw markup into `svg(content)`; escape it first.
- Treat generated SVG from untrusted specs as untrusted content when embedding it in a page.

## Credit

Reporters will be credited in the release notes unless they prefer to remain anonymous.
