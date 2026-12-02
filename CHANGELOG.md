# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `badge-md` for Claude Code, Cursor, Codex and other agents. The skill reads an attendee CSV, writes an event JSON, validates it, shows three themes with the user's own names and renders the badges.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf` and `themes`.
- Badge sizes 4 × 3 in, A6, 3 × 4 in portrait and CR80, on A4 or US Letter sheets with crop marks, or one badge per page.
- Double-sided output for "flip on long edge", with each back mirrored behind its front, and fold-over badges.
- Names fit on one or two lines and never go under 24 pt. Long names take more lines with open spacing; names too long for the badge are refused with a fix.
- Role colour bands with a WCAG AA contrast check, custom roles and labels.
- Optional contact QR code (vCard), with the encoder and decode test from menu-md.
- Five themes: `bold`, `swiss`, `neon`, `symposium` and `meetup`.
- Six fictional example events, with Arabic, Persian, Cyrillic, Greek, Chinese and Vietnamese names.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/badge-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/badge-md/releases/tag/v0.1.0
