# 🪞 Ostrich Mirror

**A private, on-device browsing insight tool that gently reflects back the information you might be avoiding.**

Ostrich Mirror is a Chrome extension that quietly observes the pages you visit and analyzes patterns in your browsing habits — surfacing signs of confirmation bias, topic avoidance (the "ostrich effect"), and reliance on outdated sources. All analysis happens locally in your browser. Nothing is sent to a server, and nothing is shared with anyone.

---

## Why Ostrich Mirror?

We tend to burrow into content that confirms what we already believe, and avoid topics that make us uncomfortable — much like an ostrich burying its head in the sand. Ostrich Mirror doesn't block or judge your browsing. It simply holds up a mirror: a periodic, private summary of what your information diet actually looks like, so you can decide for yourself whether to diversify it.

---

## Features

- **Automatic page tracking** — Records the URL, title, domain, and referrer of pages you visit, with no manual input required.
- **Smart categorization** — Classifies each visit into categories (news, social, tech, finance, politics, health, education, entertainment, shopping, or other) using rule-based keyword matching.
- **Confirmation bias detection** — Flags when a disproportionate share of your browsing (50%+ or 70%+) concentrates on a single category.
- **Ostrich effect detection** — Flags major topic areas (news, politics, finance, health, tech) you haven't engaged with at all over a meaningful sample of browsing.
- **Outdated source detection** — Flags visits to data/statistics/report pages that reference years 2018–2021, nudging you to seek more current sources.
- **Hourly automatic analysis** — Runs in the background via Chrome's alarm API, so insights stay fresh without needing the popup open.
- **Self-cleaning storage** — Automatically prunes visit history older than 7 days and caps total stored visits, keeping local storage lightweight.
- **100% local** — All data lives in `chrome.storage.local` on your own machine. No external requests, no analytics, no accounts.

---

## How It Works

Ostrich Mirror is built on Chrome's **Manifest V3** architecture with three cooperating pieces:

| Component | Role |
|---|---|
| **Content Script** (`content/content.js`) | Runs on every page you visit. Captures URL, title, referrer, and timestamp; categorizes the page; sends the data to the background service worker. |
| **Background Service Worker** (`background/background.js`) | Stores incoming visit data, runs the bias/avoidance/outdated-data analysis engine, and refreshes results hourly via `chrome.alarms`. |
| **Popup** (`popup/popup.html` / `.js` / `.css`) | Displays your current analysis summary on demand when you click the extension icon. |

### Detection logic at a glance

- **Confirmation bias** — triggers when one category accounts for more than 50–70% of total visits (with a minimum sample size to avoid false positives on small datasets).
- **Ostrich effect** — triggers when zero visits are recorded in any of five major categories (news, politics, finance, health, tech) after a meaningful volume of browsing.
- **Outdated data** — triggers when you visit pages referencing statistics, reports, or research paired with years 2018–2021.

---

## Installation

Ostrich Mirror isn't (yet) on the Chrome Web Store — install it manually in developer mode:

1. Download or clone this repository.
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the project folder.
5. The Ostrich Mirror icon will appear in your extensions toolbar.

---

## Usage

Once installed, Ostrich Mirror works automatically — just browse normally. Click the extension icon at any time to open the popup and view your current information-diet summary, including:

- Your most-visited category and domain
- Any detected confirmation bias, with severity level
- Any avoided major topic areas
- Any outdated-source warnings
- A plain-language summary of your overall browsing pattern

Analysis refreshes automatically every hour, and you can trigger an on-demand refresh from the popup.

---

## Privacy

Ostrich Mirror is designed around a simple principle: **your browsing data never leaves your device.**

- All visit records and analysis results are stored using `chrome.storage.local`.
- No network requests are made to any external server.
- No third-party analytics, telemetry, or tracking SDKs are included.
- Visit history is automatically capped and pruned (records older than 7 days are deleted; storage is capped at 10,000 visits).
- Internal browser pages (`chrome://`, `chrome-extension://`) and `localhost` are explicitly excluded from tracking.

---

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Store visit history and analysis results locally |
| `alarms` | Schedule hourly analysis and daily cleanup |
| `scripting` | Support content script injection |
| `host_permissions` (`http://*/*`, `https://*/*`) | Allow the content script to observe page metadata across the sites you visit |

---

## Project Structure

```
ostrich-mirror/
├── manifest.json
├── background/
│   └── background.js       # Service worker — storage, analysis engine, alarms
├── content/
│   └── content.js          # Runs on every page — captures & sends visit data
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── settings/
│   ├── settings.html
│   ├── settings.css
│   └── settings.js
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── welcome.html
```

---

## Roadmap Ideas

- Configurable bias/avoidance thresholds in Settings
- Weekly digest notifications
- Export/import of local browsing insight data
- Category customization and keyword editing

---

## Contributing

Issues and pull requests are welcome. If you spot a bug in the categorization rules or bias thresholds, feel free to open an issue with a description of the behavior you observed.

---

## License

This project is currently unlicensed. Add a license (e.g., MIT) if you intend to make this open source for public use.

---

*Ostrich Mirror doesn't tell you what to think — it just makes sure you know what you've been looking at.*
