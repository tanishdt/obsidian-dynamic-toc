/*
 * Dynamic Hover TOC for Obsidian
 * Floating, Notion-style Table of Contents on the right side of notes.
 * Collapses into a sleek line/minimap and expands smoothly on hover with indented hierarchy.
 * Author: Tanish Vijayvargiya (https://github.com/tanishdt)
 */

'use strict';

const { Plugin, PluginSettingTab, Setting, MarkdownView, Platform } = require('obsidian');

const DEFAULT_SETTINGS = {
  indicatorStyle: 'minimap',      // 'minimap' | 'line' | 'pill'
  indicatorPosition: 'top',       // 'top' | 'center'
  autoHideWhenEmpty: true,
  pinnedByDefault: false,
  showIndentGuides: true,
  smoothScroll: true,
  highlightOnJump: true,
  panelWidth: 270,
  rightOffset: 8,
  minHeadingLevel: 1,
  maxHeadingLevel: 6,
  hoverDelay: 250,
  showReadingProgress: true,
  showSearch: true
};

const ICONS = {
  toc: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="21" y1="6" x2="3" y2="6"></line><line x1="15" y1="12" x2="3" y2="12"></line><line x1="17" y1="18" x2="3" y2="18"></line></svg>`,
  pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"></line><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.89A2 2 0 0 1 15 10.77V6a3 3 0 0 0-6 0v4.77a2 2 0 0 1-1.11 1.79l-1.78.89A2 2 0 0 0 5 15.24Z"></path></svg>`,
  close: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
  search: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`
};

function cleanHeadingText(text) {
  if (!text) return '';
  return String(text)
    .replace(/!?\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1') // wikilinks and embeds
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')         // markdown links
    .replace(/<[^>]+>/g, '')                          // html tags
    .replace(/\*\*([^*]+)\*\*/g, '$1')               // bold
    .replace(/\*([^*]+)\*/g, '$1')                   // italic
    .replace(/__([^_]+)__/g, '$1')                   // bold
    .replace(/_([^_]+)_/g, '$1')                     // italic
    .replace(/==([^=]+)==/g, '$1')                   // highlight
    .replace(/~~([^~]+)~~/g, '$1')                   // strikethrough
    .replace(/`([^`]+)`/g, '$1')                     // inline code
    .replace(/^[#\s]+/, '')                          // leading #
    .trim();
}

/**
 * Controller instance attached to each MarkdownView
 */
class NotionTocController {
  constructor(plugin, view) {
    this.plugin = plugin;
    this.view = view;
    this.file = view.file;
    this.isPinned = plugin.settings.pinnedByDefault;
    this.isExpanded = this.isPinned;
    this.hoverTimeout = null;
    this.activeHeadingIndex = 0;
    this.headings = [];
    this.searchQuery = '';
    this.scrollContainer = null;
    this.scrollHandler = null;
    this.outsideHandler = null;
    this.rafId = null;

    this.initDOM();
    this.bindScroll();
    this.refreshHeadings();
  }

  initDOM() {
    this.host = this.view.contentEl;
    if (this.host) {
      this.host.classList.add('nt-toc-host');
    }

    // Root wrapper
    this.root = document.createElement('div');
    this.root.className = 'nt-toc-root is-empty';
    this.applySettingsToDOM();

    // 1. Collapsed Trigger Area ("The Line / Minimap")
    this.triggerEl = document.createElement('div');
    this.triggerEl.className = 'nt-toc-trigger';

    const onEnter = () => {
      if (Platform.isMobile) return;
      this.onMouseEnter();
    };

    const onLeave = () => {
      if (Platform.isMobile) return;
      this.onMouseLeave();
    };

    this.triggerEl.addEventListener('mouseenter', onEnter);
    this.triggerEl.addEventListener('mouseleave', onLeave);
    this.triggerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (Platform.isMobile) {
        this.expand();
      } else {
        this.togglePinned();
      }
    });

    this.root.appendChild(this.triggerEl);

    // 2. Expanded Floating Side Bar Panel
    this.panelEl = document.createElement('div');
    this.panelEl.className = 'nt-toc-panel';
    if (this.isPinned) this.panelEl.classList.add('is-pinned');

    this.panelEl.addEventListener('mouseenter', onEnter);
    this.panelEl.addEventListener('mouseleave', onLeave);

    // Panel Header
    this.headerEl = document.createElement('div');
    this.headerEl.className = 'nt-toc-header';

    const headerLeft = document.createElement('div');
    headerLeft.className = 'nt-toc-header-left';

    const headerIcon = document.createElement('span');
    headerIcon.className = 'nt-toc-header-icon';
    headerIcon.innerHTML = ICONS.toc;

    const headerTitle = document.createElement('span');
    headerTitle.className = 'nt-toc-header-title';
    headerTitle.textContent = 'Table of contents';

    this.badgeEl = document.createElement('span');
    this.badgeEl.className = 'nt-toc-badge';
    this.badgeEl.textContent = '0';

    headerLeft.appendChild(headerIcon);
    headerLeft.appendChild(headerTitle);
    headerLeft.appendChild(this.badgeEl);

    const headerActions = document.createElement('div');
    headerActions.className = 'nt-toc-header-actions';

    this.pinBtn = document.createElement('button');
    this.pinBtn.className = 'nt-toc-btn';
    this.pinBtn.title = 'Pin table of contents';
    this.pinBtn.innerHTML = ICONS.pin;
    if (this.isPinned) this.pinBtn.classList.add('is-active');
    this.pinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.togglePinned();
    });

    this.closeBtn = document.createElement('button');
    this.closeBtn.className = 'nt-toc-btn';
    this.closeBtn.title = 'Collapse outline';
    this.closeBtn.innerHTML = ICONS.close;
    this.closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isPinned = false;
      this.pinBtn.classList.remove('is-active');
      this.panelEl.classList.remove('is-pinned');
      this.collapse();
    });

    headerActions.appendChild(this.pinBtn);
    headerActions.appendChild(this.closeBtn);

    this.headerEl.appendChild(headerLeft);
    this.headerEl.appendChild(headerActions);
    this.panelEl.appendChild(this.headerEl);

    // Search input
    this.searchContainer = document.createElement('div');
    this.searchContainer.className = 'nt-toc-search-container';
    const searchIcon = document.createElement('span');
    searchIcon.className = 'nt-toc-search-icon';
    searchIcon.innerHTML = ICONS.search;
    this.searchInput = document.createElement('input');
    this.searchInput.className = 'nt-toc-search-input';
    this.searchInput.type = 'text';
    this.searchInput.placeholder = 'Filter headings...';
    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value.toLowerCase().trim();
      this.renderHeadingsList();
    });
    this.searchContainer.appendChild(searchIcon);
    this.searchContainer.appendChild(this.searchInput);
    this.panelEl.appendChild(this.searchContainer);

    // Headings List Container
    this.listEl = document.createElement('div');
    this.listEl.className = 'nt-toc-list';
    this.panelEl.appendChild(this.listEl);

    // Reading Progress Footer
    this.footerEl = document.createElement('div');
    this.footerEl.className = 'nt-toc-footer';
    const progressTrack = document.createElement('div');
    progressTrack.className = 'nt-toc-progress-track';
    this.progressBar = document.createElement('div');
    this.progressBar.className = 'nt-toc-progress-bar';
    progressTrack.appendChild(this.progressBar);
    this.progressText = document.createElement('span');
    this.progressText.className = 'nt-toc-progress-text';
    this.progressText.textContent = '0%';
    this.footerEl.appendChild(progressTrack);
    this.footerEl.appendChild(this.progressText);
    this.panelEl.appendChild(this.footerEl);

    this.root.appendChild(this.panelEl);
    this.host.appendChild(this.root);

    // Close on outside click (especially on mobile)
    this.outsideHandler = (e) => {
      if (this.isExpanded && !this.isPinned && !this.root.contains(e.target)) {
        this.collapse();
      }
    };
    document.addEventListener('pointerdown', this.outsideHandler, true);
  }

  applySettingsToDOM() {
    this.root.setAttribute('data-position', this.plugin.settings.indicatorPosition);
    if (this.plugin.settings.showIndentGuides) {
      this.root.classList.add('with-guides');
    } else {
      this.root.classList.remove('with-guides');
    }
    this.root.style.setProperty('--nt-panel-width', `${this.plugin.settings.panelWidth}px`);
    this.root.style.setProperty('--nt-right', `${this.plugin.settings.rightOffset}px`);

    if (this.searchContainer) {
      this.searchContainer.style.display = this.plugin.settings.showSearch ? 'flex' : 'none';
    }
    if (this.footerEl) {
      this.footerEl.style.display = this.plugin.settings.showReadingProgress ? 'flex' : 'none';
    }
    if (this.isPinned) {
      this.root.classList.add('is-open');
    }
  }

  ensureAttached() {
    if (!this.root.isConnected || this.root.parentElement !== this.view.contentEl) {
      this.host = this.view.contentEl;
      if (this.host) {
        this.host.classList.add('nt-toc-host');
        this.host.appendChild(this.root);
        this.bindScroll();
      }
    }
  }

  bindScroll() {
    this.unbindScroll();

    const isSource = this.view.getMode() === 'source';
    if (isSource) {
      this.scrollContainer = this.view.editor?.scrollDOM || this.view.contentEl.querySelector('.cm-scroller');
    } else {
      this.scrollContainer = this.view.previewMode?.containerEl || this.view.contentEl.querySelector('.markdown-preview-view');
    }

    if (this.scrollContainer) {
      this.scrollHandler = () => {
        if (this.rafId) return;
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null;
          this.onScroll();
        });
      };
      this.scrollContainer.addEventListener('scroll', this.scrollHandler, { passive: true });
    }
  }

  unbindScroll() {
    if (this.scrollContainer && this.scrollHandler) {
      this.scrollContainer.removeEventListener('scroll', this.scrollHandler);
      this.scrollContainer = null;
      this.scrollHandler = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  onScroll() {
    if (!this.headings || this.headings.length === 0) return;
    const isSource = this.view.getMode() === 'source';
    let activeIdx = 0;

    if (isSource && this.view.editor) {
      const scroller = this.scrollContainer || this.view.editor.scrollDOM;
      if (scroller) {
        const scrollTop = scroller.scrollTop;
        if (scrollTop < 30) {
          activeIdx = 0;
        } else if (scrollTop + scroller.clientHeight >= scroller.scrollHeight - 30) {
          activeIdx = this.headings.length - 1;
        } else {
          let currentLine = 0;
          let calculated = false;

          if (this.view.editor.cm) {
            try {
              const rect = scroller.getBoundingClientRect();
              const pos = this.view.editor.cm.posAtCoords({
                x: rect.left + 50,
                y: rect.top + 80
              });
              if (pos != null) {
                currentLine = this.view.editor.offsetToPos(pos).line;
                calculated = true;
              } else {
                const lineBlock = this.view.editor.cm.visualLineAtHeight(scrollTop + 80);
                if (lineBlock) {
                  currentLine = this.view.editor.offsetToPos(lineBlock.from).line;
                  calculated = true;
                }
              }
            } catch (e) {}
          }

          if (!calculated) {
            const ratio = scrollTop / Math.max(1, scroller.scrollHeight - scroller.clientHeight);
            const totalLines = this.view.editor.lineCount() || 100;
            currentLine = Math.floor(ratio * totalLines);
          }

          for (let i = 0; i < this.headings.length; i++) {
            if (this.headings[i].line <= currentLine) {
              activeIdx = i;
            } else {
              break;
            }
          }
        }
      }
    } else {
      // Reading View
      const scroller = this.scrollContainer;
      if (scroller) {
        const scrollTop = scroller.scrollTop;
        if (scrollTop < 30) {
          activeIdx = 0;
        } else if (scrollTop + scroller.clientHeight >= scroller.scrollHeight - 30) {
          activeIdx = this.headings.length - 1;
        } else {
          const scrollerRect = scroller.getBoundingClientRect();
          const headingEls = scroller.querySelectorAll('h1, h2, h3, h4, h5, h6');
          let bestIdx = 0;
          for (let i = 0; i < headingEls.length; i++) {
            const rect = headingEls[i].getBoundingClientRect();
            if (rect.top - scrollerRect.top <= 120) {
              bestIdx = i;
            } else {
              break;
            }
          }
          activeIdx = Math.min(bestIdx, this.headings.length - 1);
        }
      }
    }

    this.activeHeadingIndex = activeIdx;
    this.updateActiveUI();
    this.updateReadingProgress();
  }

  updateActiveUI() {
    // 1. Update minimap bars
    const minimapBars = this.triggerEl.querySelectorAll('.nt-toc-tick');
    minimapBars.forEach((bar, idx) => {
      if (idx === this.activeHeadingIndex) {
        bar.classList.add('is-active');
      } else {
        bar.classList.remove('is-active');
      }
    });

    // 2. Update list items
    const items = this.listEl.querySelectorAll('.nt-toc-item');
    let activeItemEl = null;
    items.forEach((item) => {
      const idx = parseInt(item.getAttribute('data-index') || '-1', 10);
      if (idx === this.activeHeadingIndex) {
        item.classList.add('is-active');
        activeItemEl = item;
      } else {
        item.classList.remove('is-active');
      }
    });

    // Auto-scroll TOC list to keep active item in view if panel is expanded
    if (this.isExpanded && activeItemEl) {
      const listRect = this.listEl.getBoundingClientRect();
      const itemRect = activeItemEl.getBoundingClientRect();
      if (itemRect.top < listRect.top || itemRect.bottom > listRect.bottom) {
        activeItemEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  updateReadingProgress() {
    if (!this.scrollContainer || !this.plugin.settings.showReadingProgress) return;
    const { scrollTop, scrollHeight, clientHeight } = this.scrollContainer;
    const maxScroll = scrollHeight - clientHeight;
    const progress = maxScroll > 0 ? Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100))) : 0;
    if (this.progressBar) this.progressBar.style.width = `${progress}%`;
    if (this.progressText) this.progressText.textContent = `${progress}%`;
  }

  onMouseEnter() {
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
      this.hoverTimeout = null;
    }
    this.expand();
  }

  onMouseLeave() {
    if (this.isPinned) return;
    this.hoverTimeout = setTimeout(() => {
      this.collapse();
      this.hoverTimeout = null;
    }, this.plugin.settings.hoverDelay);
  }

  expand() {
    this.isExpanded = true;
    this.root.classList.add('is-open');
    setTimeout(() => {
      const activeEl = this.listEl.querySelector('.nt-toc-item.is-active');
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'auto', block: 'nearest' });
      }
    }, 50);
  }

  collapse() {
    if (this.isPinned) return;
    this.isExpanded = false;
    this.root.classList.remove('is-open');
  }

  togglePinned() {
    this.isPinned = !this.isPinned;
    if (this.isPinned) {
      this.pinBtn.classList.add('is-active');
      this.panelEl.classList.add('is-pinned');
      this.expand();
    } else {
      this.pinBtn.classList.remove('is-active');
      this.panelEl.classList.remove('is-pinned');
      this.collapse();
    }
  }

  refreshHeadings() {
    this.file = this.view.file;
    if (!this.file) {
      this.headings = [];
      this.render();
      return;
    }

    const cache = this.plugin.app.metadataCache.getFileCache(this.file);
    const rawHeadings = cache?.headings || [];

    const minLvl = this.plugin.settings.minHeadingLevel;
    const maxLvl = this.plugin.settings.maxHeadingLevel;

    this.headings = rawHeadings
      .filter(h => h.level >= minLvl && h.level <= maxLvl)
      .map(h => ({
        heading: h.heading,
        level: h.level,
        line: h.position.start.line
      }));

    this.render();
  }

  render() {
    const hasHeadings = this.headings.length > 0;

    if (!hasHeadings && this.plugin.settings.autoHideWhenEmpty) {
      this.root.classList.add('is-empty');
      return;
    } else {
      this.root.classList.remove('is-empty');
    }

    this.badgeEl.textContent = `${this.headings.length}`;
    this.renderTrigger();
    this.renderHeadingsList();
    this.onScroll();
  }

  renderTrigger() {
    this.triggerEl.innerHTML = '';
    const style = this.plugin.settings.indicatorStyle;

    if (style === 'minimap') {
      const minimap = document.createElement('div');
      minimap.className = 'nt-toc-minimap';

      this.headings.forEach((h, index) => {
        const bar = document.createElement('span');
        bar.className = 'nt-toc-tick';
        bar.setAttribute('data-level', `${Math.min(6, h.level)}`);
        if (index === this.activeHeadingIndex) {
          bar.classList.add('is-active');
        }
        bar.addEventListener('click', (e) => {
          e.stopPropagation();
          this.jumpToHeading(h, index);
        });
        minimap.appendChild(bar);
      });

      this.triggerEl.appendChild(minimap);
    } else if (style === 'line') {
      const line = document.createElement('div');
      line.className = 'nt-toc-line';
      this.triggerEl.appendChild(line);
    } else {
      // Pill style
      const pill = document.createElement('div');
      pill.className = 'nt-toc-pill-btn';
      pill.innerHTML = ICONS.toc;
      this.triggerEl.appendChild(pill);
    }
  }

  renderHeadingsList() {
    this.listEl.innerHTML = '';

    if (this.headings.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'nt-toc-empty';
      empty.textContent = 'No headings in note';
      this.listEl.appendChild(empty);
      return;
    }

    // Baseline level in document for clean relative indentation
    const minDocLevel = Math.min(...this.headings.map(h => h.level));

    let visibleCount = 0;
    this.headings.forEach((heading, index) => {
      const cleanTitle = cleanHeadingText(heading.heading);

      if (this.searchQuery && !cleanTitle.toLowerCase().includes(this.searchQuery)) {
        return;
      }
      visibleCount++;

      const item = document.createElement('div');
      item.className = 'nt-toc-item';
      item.setAttribute('data-index', `${index}`);
      item.setAttribute('data-level', `${heading.level}`);

      const relLevel = Math.max(0, heading.level - minDocLevel);
      item.setAttribute('data-relative-level', `${relLevel}`);

      // Indentation spacing: 14px per relative level
      const indentPx = relLevel * 14 + 6;
      item.style.paddingLeft = `${indentPx}px`;
      item.style.setProperty('--indent-padding', `${indentPx}px`);

      if (index === this.activeHeadingIndex) {
        item.classList.add('is-active');
      }

      // Dot prefix
      const prefix = document.createElement('span');
      prefix.className = 'nt-toc-prefix';
      const dot = document.createElement('span');
      dot.className = 'nt-toc-dot';
      prefix.appendChild(dot);
      item.appendChild(prefix);

      // Text
      const text = document.createElement('span');
      text.className = 'nt-toc-text';
      text.textContent = cleanTitle || 'Untitled';
      item.title = cleanTitle;
      item.appendChild(text);

      // Click to jump
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        this.jumpToHeading(heading, index);
      });

      this.listEl.appendChild(item);
    });

    if (visibleCount === 0 && this.searchQuery) {
      const empty = document.createElement('div');
      empty.className = 'nt-toc-empty';
      empty.textContent = 'No matching headings';
      this.listEl.appendChild(empty);
    }
  }

  jumpToHeading(heading, index) {
    const isSource = this.view.getMode() === 'source';

    if (isSource && this.view.editor) {
      const line = heading.line;
      this.view.editor.setCursor({ line, ch: 0 });
      this.view.editor.scrollIntoView({ from: { line, ch: 0 }, to: { line, ch: 0 } }, true);

      if (this.plugin.settings.highlightOnJump) {
        setTimeout(() => {
          try {
            const activeLineEl = this.view.contentEl.querySelector('.cm-active');
            if (activeLineEl) {
              activeLineEl.classList.remove('notion-toc-target-pulse');
              void activeLineEl.offsetWidth;
              activeLineEl.classList.add('notion-toc-target-pulse');
              setTimeout(() => activeLineEl.classList.remove('notion-toc-target-pulse'), 1300);
            }
          } catch (e) {}
        }, 60);
      }
    } else {
      // Reading / Preview Mode
      const previewEl = this.view.previewMode?.containerEl || this.view.contentEl.querySelector('.markdown-preview-view');
      if (previewEl) {
        const headingEls = previewEl.querySelectorAll('h1, h2, h3, h4, h5, h6');
        let targetEl = null;
        const cleanTarget = heading.heading.trim();

        for (const el of headingEls) {
          if (el.getAttribute('data-heading') === cleanTarget || el.textContent.trim() === cleanTarget) {
            targetEl = el;
            break;
          }
        }

        if (targetEl) {
          targetEl.scrollIntoView({
            behavior: this.plugin.settings.smoothScroll ? 'smooth' : 'auto',
            block: 'start'
          });

          if (this.plugin.settings.highlightOnJump) {
            targetEl.classList.remove('notion-toc-target-pulse');
            void targetEl.offsetWidth;
            targetEl.classList.add('notion-toc-target-pulse');
            setTimeout(() => targetEl.classList.remove('notion-toc-target-pulse'), 1300);
          }
        } else if (typeof this.view.currentMode?.applyScroll === 'function') {
          this.view.currentMode.applyScroll(heading.line);
        }
      }
    }

    this.activeHeadingIndex = index;
    this.updateActiveUI();
  }

  destroy() {
    this.unbindScroll();
    if (this.hoverTimeout) {
      clearTimeout(this.hoverTimeout);
      this.hoverTimeout = null;
    }
    if (this.outsideHandler) {
      document.removeEventListener('pointerdown', this.outsideHandler, true);
    }
    if (this.host) {
      this.host.classList.remove('nt-toc-host');
    }
    if (this.root && this.root.parentNode) {
      this.root.parentNode.removeChild(this.root);
    }
  }
}

/**
 * Main Plugin Class
 */
module.exports = class NotionTocPlugin extends Plugin {
  async onload() {
    await this.loadSettings();

    this.addSettingTab(new NotionTocSettingTab(this.app, this));

    this.addCommand({
      id: 'toggle-notion-toc',
      name: 'Toggle Table of Contents',
      checkCallback: (checking) => {
        const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (activeView) {
          if (!checking) {
            const ctrl = activeView._notionTocCtrl;
            if (ctrl) {
              if (ctrl.isExpanded) {
                ctrl.isPinned = false;
                ctrl.collapse();
              } else {
                ctrl.expand();
              }
            }
          }
          return true;
        }
        return false;
      }
    });

    this.addCommand({
      id: 'pin-notion-toc',
      name: 'Pin / Unpin Table of Contents',
      checkCallback: (checking) => {
        const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (activeView) {
          if (!checking) {
            const ctrl = activeView._notionTocCtrl;
            if (ctrl) ctrl.togglePinned();
          }
          return true;
        }
        return false;
      }
    });

    const sync = () => this.syncAllLeaves();
    this.registerEvent(this.app.workspace.on('layout-change', sync));
    this.registerEvent(this.app.workspace.on('active-leaf-change', sync));
    this.registerEvent(
      this.app.metadataCache.on('changed', (file) => {
        this.app.workspace.iterateAllLeaves((leaf) => {
          if (leaf.view instanceof MarkdownView && leaf.view.file?.path === file.path) {
            const ctrl = leaf.view._notionTocCtrl;
            if (ctrl) ctrl.refreshHeadings();
          }
        });
      })
    );

    this.app.workspace.onLayoutReady(() => {
      this.syncAllLeaves();
    });
  }

  ensureController(view) {
    if (!view || !(view instanceof MarkdownView) || !view.contentEl) return;

    if (!view._notionTocCtrl) {
      view._notionTocCtrl = new NotionTocController(this, view);
    } else {
      view._notionTocCtrl.ensureAttached();
      view._notionTocCtrl.bindScroll();
      view._notionTocCtrl.refreshHeadings();
    }
  }

  syncAllLeaves() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof MarkdownView) {
        this.ensureController(leaf.view);
      }
    });
  }

  onunload() {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof MarkdownView && leaf.view._notionTocCtrl) {
        leaf.view._notionTocCtrl.destroy();
        delete leaf.view._notionTocCtrl;
      }
    });
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof MarkdownView && leaf.view._notionTocCtrl) {
        const ctrl = leaf.view._notionTocCtrl;
        ctrl.applySettingsToDOM();
        ctrl.render();
      }
    });
  }
};

/**
 * Settings Tab
 */
class NotionTocSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'Dynamic Hover TOC Settings' });

    // Indicator Style
    new Setting(containerEl)
      .setName('Indicator style (collapsed state)')
      .setDesc('How the TOC line appears when not hovered.')
      .addDropdown(drop => {
        drop.addOption('minimap', 'Notion Minimap (dashed lines matching heading levels)')
            .addOption('line', 'Sleek Vertical Line')
            .addOption('pill', 'Floating Pill Button')
            .setValue(this.plugin.settings.indicatorStyle)
            .onChange(async (val) => {
              this.plugin.settings.indicatorStyle = val;
              await this.plugin.saveSettings();
            });
      });

    // Indicator Vertical Position
    new Setting(containerEl)
      .setName('Vertical position')
      .setDesc('Vertical placement of the indicator along the right edge.')
      .addDropdown(drop => {
        drop.addOption('top', 'Top Right (Notion standard)')
            .addOption('center', 'Middle Right (vertically centered)')
            .setValue(this.plugin.settings.indicatorPosition)
            .onChange(async (val) => {
              this.plugin.settings.indicatorPosition = val;
              await this.plugin.saveSettings();
            });
      });

    // Auto-hide when empty
    new Setting(containerEl)
      .setName('Auto-hide on notes without headings')
      .setDesc('Automatically hide the indicator if the note has no headings.')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.autoHideWhenEmpty)
              .onChange(async (val) => {
                this.plugin.settings.autoHideWhenEmpty = val;
                await this.plugin.saveSettings();
              });
      });

    // Pinned by default
    new Setting(containerEl)
      .setName('Keep pinned by default')
      .setDesc('Keep the TOC panel pinned open instead of auto-collapsing on mouse leave.')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.pinnedByDefault)
              .onChange(async (val) => {
                this.plugin.settings.pinnedByDefault = val;
                await this.plugin.saveSettings();
              });
      });

    // Indent guides
    new Setting(containerEl)
      .setName('Show indent guidelines')
      .setDesc('Display subtle vertical lines connecting parent and child headings.')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.showIndentGuides)
              .onChange(async (val) => {
                this.plugin.settings.showIndentGuides = val;
                await this.plugin.saveSettings();
              });
      });

    // Smooth scroll
    new Setting(containerEl)
      .setName('Smooth scroll navigation')
      .setDesc('Smoothly scroll the document when clicking a heading in the TOC.')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.smoothScroll)
              .onChange(async (val) => {
                this.plugin.settings.smoothScroll = val;
                await this.plugin.saveSettings();
              });
      });

    // Highlight target on jump
    new Setting(containerEl)
      .setName('Highlight heading on jump')
      .setDesc('Flash a pulse animation on the destination heading when clicked.')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.highlightOnJump)
              .onChange(async (val) => {
                this.plugin.settings.highlightOnJump = val;
                await this.plugin.saveSettings();
              });
      });

    // Panel Width
    new Setting(containerEl)
      .setName('Panel width (px)')
      .setDesc('Width of the expanded outline panel.')
      .addSlider(slider => {
        slider.setLimits(220, 420, 10)
              .setValue(this.plugin.settings.panelWidth)
              .setDynamicTooltip()
              .onChange(async (val) => {
                this.plugin.settings.panelWidth = val;
                await this.plugin.saveSettings();
              });
      });

    // Distance from Right Edge
    new Setting(containerEl)
      .setName('Distance from right edge (px)')
      .setDesc('Offset from the right side of the note (useful to avoid overlapping scrollbars).')
      .addSlider(slider => {
        slider.setLimits(2, 32, 2)
              .setValue(this.plugin.settings.rightOffset)
              .setDynamicTooltip()
              .onChange(async (val) => {
                this.plugin.settings.rightOffset = val;
                await this.plugin.saveSettings();
              });
      });

    // Hover Collapse Delay
    new Setting(containerEl)
      .setName('Hover close delay (ms)')
      .setDesc('Grace period before closing after mouse leaves (prevents accidental closing).')
      .addSlider(slider => {
        slider.setLimits(100, 800, 50)
              .setValue(this.plugin.settings.hoverDelay)
              .setDynamicTooltip()
              .onChange(async (val) => {
                this.plugin.settings.hoverDelay = val;
                await this.plugin.saveSettings();
              });
      });

    // Heading Levels Filter
    new Setting(containerEl)
      .setName('Minimum heading level')
      .setDesc('Smallest heading level to display (H1 to H6).')
      .addDropdown(drop => {
        for (let i = 1; i <= 6; i++) drop.addOption(`${i}`, `H${i}`);
        drop.setValue(`${this.plugin.settings.minHeadingLevel}`)
            .onChange(async (val) => {
              this.plugin.settings.minHeadingLevel = parseInt(val, 10);
              await this.plugin.saveSettings();
            });
      });

    new Setting(containerEl)
      .setName('Maximum heading level')
      .setDesc('Deepest heading level to display (H1 to H6).')
      .addDropdown(drop => {
        for (let i = 1; i <= 6; i++) drop.addOption(`${i}`, `H${i}`);
        drop.setValue(`${this.plugin.settings.maxHeadingLevel}`)
            .onChange(async (val) => {
              this.plugin.settings.maxHeadingLevel = parseInt(val, 10);
              await this.plugin.saveSettings();
            });
      });

    // Reading Progress
    new Setting(containerEl)
      .setName('Show reading progress')
      .setDesc('Display a progress bar and percentage at the bottom of the TOC panel.')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.showReadingProgress)
              .onChange(async (val) => {
                this.plugin.settings.showReadingProgress = val;
                await this.plugin.saveSettings();
              });
      });

    // Search Filter
    new Setting(containerEl)
      .setName('Show search filter')
      .setDesc('Display a quick search bar to filter headings in large documents.')
      .addToggle(toggle => {
        toggle.setValue(this.plugin.settings.showSearch)
              .onChange(async (val) => {
                this.plugin.settings.showSearch = val;
                await this.plugin.saveSettings();
              });
      });
  }
}
