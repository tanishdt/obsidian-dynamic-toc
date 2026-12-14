# Dynamic Hover TOC for Obsidian

<p align="center">
  <img src="assets/hero-banner.png" alt="Dynamic Hover TOC for Obsidian Showcase Banner" width="100%" />
</p>

<p align="center">
  <a href="https://obsidian.md"><img src="https://img.shields.io/badge/Obsidian-Plugin-7c3aed?style=flat-square&logo=obsidian" alt="Obsidian Plugin"></a>
  <a href="https://github.com/tanishdt/obsidian-dynamic-toc/releases/latest"><img src="https://img.shields.io/badge/version-1.0.0-blue?style=flat-square" alt="Version 1.0.0"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/platforms-desktop%20%7C%20mobile-lightgrey?style=flat-square" alt="Platforms Desktop and Mobile">
  <a href="https://github.com/TfTHacker/obsidian42-brat"><img src="https://img.shields.io/badge/BRAT-Compatible-orange?style=flat-square" alt="BRAT Compatible"></a>
</p>

<p align="center">
  <strong>A floating, Notion-style Table of Contents on the right side of notes that expands smoothly on hover with an indented hierarchy, pin mode, instant search, and real-time scroll tracking.</strong>
</p>

<p align="center">
  <a href="#-quick-overview">Overview</a> •
  <a href="#-key-features">Key Features</a> •
  <a href="#-visual-showcase">Showcase</a> •
  <a href="#-installation">Installation</a> •
  <a href="#-usage--controls">Usage</a> •
  <a href="#-settings">Settings</a> •
  <a href="#-comparison">Comparison</a>
</p>

---

Use this plugin for searchable heading navigation inside Markdown notes. For an outline you can reorder and nest on a Canvas board, see [Notion TOC for Canvas](https://github.com/tanishdt/obsidian-canvas-toc#readme).

## 💡 Why Dynamic Hover TOC?

Standard document outlines in Obsidian either eat up precious screen space in the right sidebar, or require static markdown code blocks (`table-of-contents`) that clutter your note canvas and do not follow your reading scroll.

**Dynamic Hover TOC** brings the beloved, fluid outline experience of **Notion** directly into your Obsidian notes:
- **Zero distraction when writing:** It stays frozen on the right edge of every note as a sleek, minimal minimap or thin line.
- **Instant access when navigating:** Hover your cursor anywhere near the right edge, and a full outline slides into view with a spring-ease transition.
- **Deep structure at a glance:** Headings are rendered with clean indentation, bullet indicators, and subtle vertical tree guidelines.
- **Always know where you are:** Built-in ScrollSpy tracks your reading position in real-time across Live Preview and Reading View.

---

## 📸 Visual Showcase

### 1. Minimal Collapsed Minimap Rail
*Stays unobtrusively on the note edge. Tick widths indicate heading depths (H1 wide, H2 medium, H3 narrow), and your current section illuminates in accent color.*

<p align="center">
  <img src="assets/overview-collapsed.png" alt="Collapsed Minimap Rail on note edge with Active Section Illumination" width="95%" />
</p>

### 2. Full Floating Outline Sidebar (Expanded on Hover or Pinned)
*Slides out with zero clicks. Filter headings instantly, view visual tree guidelines, and click the Pin (📌) icon to dock open while writing.*

<p align="center">
  <img src="assets/overview-expanded.png" alt="Expanded Hover Table of Contents with Search, Indented Hierarchy, and Pin Mode" width="95%" />
</p>

---

## ✨ Key Features

- **Frozen Notion Minimap / Line on Right Edge:**
  - Choose between **Notion Minimap** (horizontal ticks proportional to heading depth), **Sleek Vertical Line**, or **Floating Pill**.
  - The tick for your current reading section is illuminated with your vault theme's accent color.
- **Butter-Smooth Hover Expansion:**
  - Cursor entry smoothly expands the outline using a macOS/Notion cubic-bezier spring curve (`cubic-bezier(0.16, 1, 0.3, 1)`).
  - Includes a generous trigger hitbox and a 250ms closing grace delay to eliminate accidental dismissals.
- **Accurately Indented Tree Hierarchy:**
  - Accurately indents all H1–H6 levels with connecting vertical guidelines and bullet indicators.
  - Smart relative indentation: notes starting at H2 or H3 won't leave awkward empty indent gaps on the left.
- **Real-Time ScrollSpy:**
  - Follows your reading scroll in real-time, automatically scrolling the TOC list to keep the active section centered.
  - Seamlessly supported across **Live Preview (Editing Mode)**, **Reading View**, and **Source Mode**.
- **Click-to-Jump with Pulse Animation:**
  - Clicking any heading instantly glides to the target section in your note and flashes a soft accent pulse animation.
- **Pin / Dock Mode (📌):**
  - Click the **Pin** icon in the header to lock the TOC permanently open side-by-side. Click again to return to hover auto-hide mode.
- **Instant Live Heading Search:**
  - Type in the integrated search bar to filter headings in long documents, academic research papers, or complex notes.
- **Reading Progress Bar:**
  - Displays a clean visual progress bar and percentage completion indicator in the footer.
- **Auto-Hide on Clean Notes:**
  - Automatically hides the rail when opening notes without headings to keep your workspace clean.
- **Clean Markdown Stripping:**
  - Strips wikilinks (`[[link|text]]`), markdown links, HTML tags, bold, italic, code ticks, and hashtags from headings for pristine legibility.
- **100% Theme Adaptive:**
  - Natively inherits Obsidian's CSS custom properties. Blends out of the box with default themes, Minimal, Notation 2, AnuPpuccin, and Dracula.
- **Privacy-First & Offline:**
  - Pure local JavaScript. Zero external network calls, zero third-party telemetry, zero cloud dependencies.

---

## 🚀 Installation

### Option 1: Via BRAT (Recommended for Instant Testing)

1. Ensure the **BRAT** (Beta Reviewer's Auto-update Tester) plugin is installed from Obsidian's Community Plugins.
2. Open the Command Palette (`Ctrl+P` or `Cmd+P`) and run:
   ```text
   BRAT: Add a beta plugin for testing
   ```
3. Enter this repository URL:
   ```text
   https://github.com/tanishdt/obsidian-dynamic-toc
   ```
4. Click **Add Plugin**, then enable **Dynamic Hover TOC** under **Settings → Community plugins**.

### Option 2: Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the [Latest GitHub Release](https://github.com/tanishdt/obsidian-dynamic-toc/releases/latest).
2. Navigate to your Obsidian vault directory:
   ```text
   <YourVault>/.obsidian/plugins/
   ```
3. Create a folder named `dynamic-hover-toc` and paste the three downloaded files inside.
4. In Obsidian, go to **Settings → Community plugins**, click **Reload plugins**, and toggle **Dynamic Hover TOC** on.

### Option 3: Obsidian Community Plugins (Pending Approval)

Once approved in the official Obsidian Community Plugins registry:
1. Go to **Settings → Community plugins → Browse**.
2. Search for **Dynamic Hover TOC**.
3. Click **Install** and **Enable**.

---

## 🎮 Usage & Controls

Open any note with headings. The minimal rail appears automatically on the right edge.

| Interaction | Trigger | Result |
|---|---|---|
| **Expand Outline** | Hover cursor near right edge | Smoothly reveals floating outline sidebar |
| **Jump to Section** | Click any heading or minimap tick | Smoothly scrolls note and pulses destination heading |
| **Lock Open (Pin)** | Click **Pin (📌)** in header | Docks sidebar open permanently |
| **Unlock (Unpin)** | Click Pin again or Close (✕) | Restores hover auto-hide behavior |
| **Filter Headings** | Type into top search bar | Filters headings list in real time |
| **Toggle Rail** | Command Palette: `Toggle Table of Contents` | Manually toggles TOC open/closed |
| **Mobile Tap** | Tap rail on right edge | Opens TOC modal; tap outside note to dismiss |

---

## ⚙️ Settings & Customization

Go to **Settings → Dynamic Hover TOC** to adjust:

| Setting | Options | Default | Description |
|---|---|---|---|
| **Indicator style** | `Notion Minimap`, `Sleek Vertical Line`, `Floating Pill` | `Notion Minimap` | Collapsed trigger appearance on note edge |
| **Vertical position** | `Top Right`, `Middle Right` | `Top Right` | Anchor position of rail along right edge |
| **Auto-hide when empty** | Toggle | `Enabled` | Hides rail on notes with no headings |
| **Keep pinned by default** | Toggle | `Disabled` | Starts sidebar docked open on new tabs |
| **Show indent guidelines** | Toggle | `Enabled` | Vertical guide lines connecting nested tree nodes |
| **Smooth scroll navigation** | Toggle | `Enabled` | Smooth glide animation when jumping |
| **Highlight heading on jump** | Toggle | `Enabled` | Soft flash pulse on target heading line |
| **Panel width** | `220px` – `420px` | `270px` | Width of the expanded outline panel |
| **Distance from right edge** | `2px` – `32px` | `8px` | Inset margin from right viewport edge |
| **Hover close delay** | `100ms` – `800ms` | `250ms` | Grace delay before closing on pointer exit |
| **Heading depth range** | `H1` to `H6` | `H1` – `H6` | Filter headings outside selected range |
| **Live search filter** | Toggle | `Enabled` | Shows search input at top of TOC panel |
| **Reading progress bar** | Toggle | `Enabled` | Shows progress bar and % at footer |

---

## 📊 Comparison

| Feature | Dynamic Hover TOC | Core Outline Pane | Static TOC Blocks |
|---|:---:|:---:|:---:|
| **Screen Real Estate** | **0px footprint** (Floating) | Consumes entire sidebar | Consumes note canvas |
| **Notion Minimap Rail** | ✅ Yes | ❌ No | ❌ No |
| **Hover Spring Expansion** | ✅ Yes | ❌ No | ❌ No |
| **Real-Time ScrollSpy** | ✅ Yes | Partial | ❌ No |
| **Pin / Dock Mode** | ✅ Yes | Fixed only | ❌ No |
| **Instant Heading Search** | ✅ Yes | ❌ No | ❌ No |
| **Reading Progress Bar** | ✅ Yes | ❌ No | ❌ No |
| **Jump Accent Pulse** | ✅ Yes | ❌ No | ❌ No |
| **Zero Setup / Codeblock Free** | ✅ Yes | ✅ Yes | ❌ Requires codeblock |

---

## 🛠️ Technical Details & Performance

- **Zero Dependencies:** Built entirely with plain vanilla JavaScript and native Obsidian API hooks.
- **Cache-Driven:** Reads headings directly from Obsidian's `metadataCache`. Never parses files on the fly or blocks note rendering.
- **RAF Throttling:** Scroll tracking is throttled with `window.requestAnimationFrame` to ensure zero lag and silky 60fps scrolling even on 20,000+ word notes.
- **DOM Recycling:** Rebuilds elements only when heading structure changes.

---

## 🤝 Contributing

Contributions, bug reports, and feature suggestions are welcome!

1. Fork the repository: `https://github.com/tanishdt/obsidian-dynamic-toc`
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Test changes locally in your Obsidian vault's `.obsidian/plugins/dynamic-hover-toc` folder
4. Commit your changes: `git commit -m 'Add amazing feature'`
5. Push to the branch: `git push origin feature/amazing-feature`
6. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

Developed with ❤️ by [Tanish Vijay](https://tanish.digital/) • [Website](https://tanish.digital)

## Usage guide

[Search headings in long notes](https://tools.tanish.digital/blog/obsidian/obsidian-dynamic-toc/search-headings-in-long-notes/). Shows how to jump between sections of a long note.

## Reuse and attribution

This plugin was created by [Tanish Vijay](https://tanish.digital/). Under the [MIT License](LICENSE), retain the original copyright and license notices in copies and substantial portions of the software.
