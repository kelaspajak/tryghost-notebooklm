/**
 * NotebookLM-inspired Ghost theme behaviour.
 *
 * - Light / dark theme toggle (persisted, no-flash init lives in default.hbs)
 * - Collapsible left "Sources · Posts" and right "Outline & Info" panels
 * - Automatic table of contents + scroll spy for the active post
 * - "All posts" / "Single post" reading mode for tag archives
 * - Copy-to-clipboard actions, toast notifications and topic card menus
 */
(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {matches: false};

    function scrollToY(top) {
        window.scrollTo({top: top, behavior: reduceMotion.matches ? 'auto' : 'smooth'});
    }

    var storage = {
        get: function (key) {
            try {
                return window.localStorage.getItem(key);
            } catch (error) {
                return null;
            }
        },
        set: function (key, value) {
            try {
                window.localStorage.setItem(key, value);
            } catch (error) {
                /* Storage can be unavailable in private mode: ignore. */
            }
        }
    };

    /* User-facing strings come from #themeI18n in default.hbs so JS stays translatable. */
    var i18nNode = document.getElementById('themeI18n');
    function i18n(key, fallback) {
        return (i18nNode && i18nNode.getAttribute('data-' + key)) || fallback || '';
    }

    /* ---------------------------------------------------------------------
     * Toast
     * ------------------------------------------------------------------ */
    var toastTimer;
    function showToast(message) {
        var bar = document.getElementById('toastBar');
        if (!bar) {
            return;
        }

        bar.textContent = message;
        bar.classList.add('is-visible');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(function () {
            bar.classList.remove('is-visible');
        }, 2200);
    }

    function copyText(text, message) {
        function done() {
            showToast(message || i18n('copied', 'Link copied'));
        }

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(done, function () {
                showToast(i18n('copy-failed', 'Could not copy link'));
            });
            return;
        }

        var input = document.createElement('textarea');
        input.value = text;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();

        try {
            document.execCommand('copy');
            done();
        } catch (error) {
            showToast(i18n('copy-failed', 'Could not copy link'));
        } finally {
            document.body.removeChild(input);
        }
    }

    document.addEventListener('click', function (event) {
        var trigger = event.target.closest('[data-copy-url]');
        if (!trigger) {
            return;
        }

        event.preventDefault();
        var value = trigger.getAttribute('data-copy-url');
        var url = value && value !== 'current' ? value : window.location.href;
        copyText(url, trigger.getAttribute('data-copy-message') || i18n('copied', 'Link copied'));
    });

    document.addEventListener('click', function (event) {
        var trigger = event.target.closest('[data-share]');
        if (!trigger) {
            return;
        }

        event.preventDefault();
        var value = trigger.getAttribute('data-share-url');
        var url = !value || value === 'current' ? window.location.href : value;
        var title = trigger.getAttribute('data-share-title') || document.title;

        function whatsapp() {
            window.open('https://wa.me/?text=' + encodeURIComponent(title + ' ' + url), '_blank', 'noopener');
        }

        if (navigator.share) {
            navigator.share({title: title, url: url}).catch(function (error) {
                if (!error || error.name !== 'AbortError') {
                    whatsapp();
                }
            });
            return;
        }

        whatsapp();
    });

    /* ---------------------------------------------------------------------
     * Theme toggle
     * ------------------------------------------------------------------ */
    var themeButton = document.getElementById('themeToggleBtn');
    if (themeButton) {
        themeButton.setAttribute('aria-pressed', String(root.classList.contains('dark')));

        themeButton.addEventListener('click', function () {
            var isDark = root.classList.toggle('dark');
            storage.set('casper-theme', isDark ? 'dark' : 'light');
            themeButton.setAttribute('aria-pressed', String(isDark));
        });
    }

    /* ---------------------------------------------------------------------
     * Mobile drawers (navigation, sources, outline)
     * ------------------------------------------------------------------ */
    var drawerOverlay = document.getElementById('drawerOverlay');
    var openDrawerPanel = null;
    var drawerReturnFocus = null;

    function drawerFocusables(panel) {
        return Array.prototype.slice.call(panel.querySelectorAll('a[href], button:not([disabled]), select, input, [tabindex]:not([tabindex="-1"])'));
    }

    function setDrawerTriggers(panel, open) {
        document.querySelectorAll('[data-drawer-open="' + panel.id + '"]').forEach(function (trigger) {
            trigger.setAttribute('aria-expanded', String(open));
        });
    }

    function closeDrawer() {
        if (!openDrawerPanel) {
            return;
        }

        openDrawerPanel.setAttribute('data-open', 'false');
        openDrawerPanel.removeAttribute('role');
        openDrawerPanel.removeAttribute('aria-modal');
        setDrawerTriggers(openDrawerPanel, false);

        if (drawerOverlay) {
            drawerOverlay.classList.add('hidden');
        }
        document.body.style.overflow = '';

        openDrawerPanel = null;
        if (drawerReturnFocus) {
            drawerReturnFocus.focus();
        }
        drawerReturnFocus = null;
    }

    function openDrawer(panel, opener) {
        if (!panel) {
            return;
        }

        closeDrawer();
        drawerReturnFocus = opener || document.activeElement;
        openDrawerPanel = panel;

        panel.setAttribute('data-open', 'true');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        setDrawerTriggers(panel, true);

        if (drawerOverlay) {
            drawerOverlay.classList.remove('hidden');
        }
        document.body.style.overflow = 'hidden';

        var first = drawerFocusables(panel)[0] || panel;
        first.focus();
    }

    document.addEventListener('click', function (event) {
        var opener = event.target.closest('[data-drawer-open]');
        if (opener) {
            event.preventDefault();
            openDrawer(document.getElementById(opener.getAttribute('data-drawer-open')), opener);
            return;
        }

        if (event.target.closest('[data-drawer-close]') || event.target === drawerOverlay) {
            closeDrawer();
            return;
        }

        /* Anchor jumps inside a drawer would stay hidden behind it. */
        if (openDrawerPanel && event.target.closest('a[href^="#"]')) {
            closeDrawer();
        }
    });

    document.addEventListener('keydown', function (event) {
        if (!openDrawerPanel) {
            return;
        }

        if (event.key === 'Escape') {
            event.preventDefault();
            closeDrawer();
            return;
        }

        if (event.key !== 'Tab') {
            return;
        }

        var items = drawerFocusables(openDrawerPanel);
        if (items.length === 0) {
            return;
        }

        var first = items[0];
        var last = items[items.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    window.addEventListener('resize', closeDrawer);

    /* ---------------------------------------------------------------------
     * Reading progress
     * ------------------------------------------------------------------ */
    var progressBar = document.querySelector('[data-reading-progress]');

    function updateProgress() {
        if (!progressBar) {
            return;
        }

        var max = document.documentElement.scrollHeight - window.innerHeight;
        var percent = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;

        if (progressBar.firstElementChild) {
            progressBar.firstElementChild.style.width = percent + '%';
        }
        progressBar.setAttribute('aria-valuenow', String(Math.round(percent)));
    }

    if (progressBar) {
        window.addEventListener('scroll', updateProgress, {passive: true});
        window.addEventListener('resize', updateProgress);
        updateProgress();
    }

    /* ---------------------------------------------------------------------
     * Collapsible panels
     * ------------------------------------------------------------------ */
    function setupPanel(options) {
        var panel = document.querySelector(options.panel);
        var button = document.querySelector(options.button);
        if (!panel || !button) {
            return;
        }

        var collapsed = storage.get(options.key) === '1';
        var media = window.matchMedia(options.media);

        function apply(state) {
            /* Below the desktop breakpoint the panel is a drawer, never collapsed. */
            var isCollapsed = state && media.matches;

            panel.classList.toggle(options.expandedClass, !isCollapsed);
            panel.classList.toggle(options.collapsedClass, isCollapsed);
            document.querySelectorAll(options.labelSelector).forEach(function (label) {
                label.classList.toggle('hidden', isCollapsed);
            });
            if (options.icon) {
                var icon = document.querySelector(options.icon);
                if (icon) {
                    icon.classList.toggle('rotate-180', isCollapsed);
                }
            }
            button.setAttribute('aria-expanded', String(!isCollapsed));
        }

        apply(collapsed);
        media.addEventListener('change', function () {
            apply(collapsed);
        });

        button.addEventListener('click', function () {
            collapsed = !collapsed;
            apply(collapsed);
            storage.set(options.key, collapsed ? '1' : '0');
        });
    }

    setupPanel({
        panel: '#leftSourcesPanel',
        button: '#toggleLeftPanelBtn',
        key: 'casper-left-panel',
        media: '(min-width: 768px)',
        expandedClass: 'md:w-64',
        collapsedClass: 'md:w-14',
        labelSelector: '.left-panel-label',
        icon: '#leftCollapseIcon'
    });

    setupPanel({
        panel: '#rightOutlinePanel',
        button: '#toggleRightPanelBtn',
        key: 'casper-right-panel',
        media: '(min-width: 1280px)',
        expandedClass: 'xl:w-72',
        collapsedClass: 'xl:w-12',
        labelSelector: '.right-panel-content',
        icon: '#rightCollapseIcon'
    });

    /* ---------------------------------------------------------------------
     * Topic cards (index)
     * ------------------------------------------------------------------ */
    function tagMenuTrigger(menu) {
        return document.querySelector('[data-tag-menu-trigger="' + menu.id + '"]');
    }

    function closeTagMenus(returnFocus) {
        document.querySelectorAll('[data-tag-menu]').forEach(function (menu) {
            var wasOpen = !menu.classList.contains('hidden');
            menu.classList.add('hidden');

            var trigger = tagMenuTrigger(menu);
            if (trigger) {
                trigger.setAttribute('aria-expanded', 'false');
                if (returnFocus && wasOpen) {
                    trigger.focus();
                }
            }
        });
    }

    document.querySelectorAll('[data-tag-menu-trigger]').forEach(function (trigger) {
        trigger.addEventListener('click', function (event) {
            event.preventDefault();
            event.stopPropagation();
            var menu = document.getElementById(trigger.getAttribute('data-tag-menu-trigger'));
            if (!menu) {
                return;
            }

            var willOpen = menu.classList.contains('hidden');
            closeTagMenus(false);

            if (!willOpen) {
                trigger.focus();
                return;
            }

            menu.classList.remove('hidden');
            trigger.setAttribute('aria-expanded', 'true');

            var first = menu.querySelector('a[href], button:not([disabled])');
            if (first) {
                first.focus();
            }
        });
    });

    document.addEventListener('click', function () {
        closeTagMenus(false);
    });

    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') {
            return;
        }

        var openMenu = document.querySelector('[data-tag-menu]:not(.hidden)');
        if (openMenu) {
            event.preventDefault();
            closeTagMenus(true);
        }
    });

    var iconBank = document.getElementById('topicIconBank');
    if (iconBank) {
        var icons = Array.prototype.slice.call(iconBank.children);

        document.querySelectorAll('[data-topic-icon]').forEach(function (slot, index) {
            if (icons.length === 0) {
                return;
            }

            slot.innerHTML = icons[index % icons.length].outerHTML;
        });
    }

    var topicCount = document.querySelector('[data-topic-count-value]');
    if (topicCount) {
        topicCount.textContent = document.querySelectorAll('[data-topic-card]').length;
    }

    var topicCards = Array.prototype.slice.call(document.querySelectorAll('[data-topic-card]'));
    var filterHolder = document.querySelector('[data-topic-filters]');

    if (filterHolder && topicCards.length > 0) {
        var letters = {};
        topicCards.forEach(function (card) {
            var name = card.getAttribute('data-topic-name') || '';
            var letter = name.trim().charAt(0).toUpperCase();
            if (letter) {
                letters[letter] = true;
            }
        });

        Object.keys(letters).sort().forEach(function (letter) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'cursor-pointer rounded-full bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-card-hover hover:text-foreground';
            button.setAttribute('data-topic-filter', letter);
            button.setAttribute('aria-pressed', 'false');
            button.textContent = letter;
            filterHolder.appendChild(button);
        });
    }

    var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-topic-filter]'));
    if (filterButtons.length > 0 && topicCards.length > 0) {
        filterButtons.forEach(function (button) {
            button.addEventListener('click', function () {
                var value = button.getAttribute('data-topic-filter');

                filterButtons.forEach(function (other) {
                    var isCurrent = other === button;
                    other.setAttribute('aria-pressed', String(isCurrent));
                    other.classList.toggle('bg-primary', isCurrent);
                    other.classList.toggle('text-primary-foreground', isCurrent);
                    other.classList.toggle('bg-card', !isCurrent);
                    other.classList.toggle('text-muted-foreground', !isCurrent);
                });

                topicCards.forEach(function (card) {
                    var name = card.getAttribute('data-topic-name') || '';
                    var matches = value === 'all' || name.trim().charAt(0).toUpperCase() === value;
                    card.classList.toggle('hidden', !matches);
                });
            });
        });
    }

    /* ---------------------------------------------------------------------
     * Reading workspace (tag + post templates)
     * ------------------------------------------------------------------ */
    var workspace = document.querySelector('[data-reading-workspace]');

    function visibleArticles() {
        if (!workspace) {
            return [];
        }

        return Array.prototype.slice.call(workspace.querySelectorAll('[data-post-article]')).filter(function (article) {
            return !article.classList.contains('hidden');
        });
    }

    function activeArticle() {
        if (!workspace) {
            return null;
        }

        var marked = workspace.querySelector('[data-post-article].is-active');
        return marked || visibleArticles()[0] || null;
    }

    /**
     * Build a readable, unique anchor id from a heading's text.
     */
    function slugify(text, used) {
        var base = text
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '') || 'section';

        var id = base;
        var counter = 2;
        while (used[id]) {
            id = base + '-' + counter;
            counter += 1;
        }
        used[id] = true;
        return id;
    }

    var observer;
    var tocHeadings = [];

    /**
     * Give every heading a unique, article-scoped id so the outline never jumps
     * to a heading with the same text in another post on the same page.
     */
    function normalizeHeadingIds() {
        if (!workspace) {
            return;
        }

        workspace.querySelectorAll('[data-post-article]').forEach(function (article) {
            var prefix = 'post-' + (article.getAttribute('data-post-index') || '0') + '-';
            var used = {};

            article.querySelectorAll('.gh-content h2, .gh-content h3').forEach(function (heading) {
                var source = heading.id || heading.textContent;

                if (source.indexOf(prefix) !== 0) {
                    source = prefix + source;
                }

                heading.id = slugify(source, used);
            });
        });
    }

    function rebuildToc() {
        var nav = document.querySelector('[data-toc-nav]');
        if (!nav) {
            return;
        }

        var article = activeArticle();
        if (!article) {
            return;
        }

        var used = {};
        if (article.id) {
            used[article.id] = true;
        }

        var headings = Array.prototype.slice.call(article.querySelectorAll('.gh-content h2, .gh-content h3'));
        tocHeadings = headings;

        if (headings.length === 0) {
            nav.innerHTML = '<p class="text-[11px] text-muted-foreground">' + i18n('empty-outline', 'No subheadings in this post.') + '</p>';
            return;
        }

        var prefix = 'post-' + (article.getAttribute('data-post-index') || '0') + '-';
        var html = '';
        headings.forEach(function (heading) {
            if (!heading.id) {
                heading.id = slugify(prefix + heading.textContent, used);
            } else {
                used[heading.id] = true;
            }

            var level = heading.tagName.toLowerCase();
            html += '<a class="toc-link' + (level === 'h3' ? ' toc-link--h3' : '') + '" href="#' + heading.id + '">' +
                '<span class="truncate">' + heading.textContent + '</span></a>';
        });

        nav.innerHTML = html;

        if (observer) {
            observer.disconnect();
        }

        var links = Array.prototype.slice.call(nav.querySelectorAll('.toc-link'));

        observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    return;
                }

                links.forEach(function (link) {
                    link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
                });
            });
        }, {rootMargin: '-80px 0px -45% 0px', threshold: 0});

        headings.forEach(function (heading) {
            observer.observe(heading);
        });
    }

    if (workspace) {
        normalizeHeadingIds();
        rebuildToc();
    }

    function setActivePost(index) {
        if (!workspace) {
            return;
        }

        var mode = workspace.getAttribute('data-reading-mode');

        workspace.querySelectorAll('[data-post-article]').forEach(function (article) {
            var isActive = article.getAttribute('data-post-index') === String(index);

            article.classList.toggle('is-active', isActive);

            if (mode === 'single') {
                article.classList.toggle('hidden', !isActive);
            }
        });

        workspace.querySelectorAll('[data-post-list-item]').forEach(function (item) {
            var isSelected = item.getAttribute('data-post-index') === String(index);

            item.classList.toggle('bg-card', isSelected);
            item.classList.toggle('font-medium', isSelected);
            item.classList.toggle('text-foreground', isSelected);
            item.classList.toggle('text-muted-foreground', !isSelected);
        });

        var select = document.querySelector('[data-mobile-post-select]');
        if (select) {
            select.value = String(index);
        }

        var meta = document.querySelector('[data-post-meta]');
        if (meta) {
            var article = workspace.querySelector('[data-post-article][data-post-index="' + index + '"]');
            if (article) {
                renderPostMeta({
                    author: article.getAttribute('data-post-author'),
                    published: article.getAttribute('data-post-published'),
                    readingTime: article.getAttribute('data-post-reading-time'),
                    topic: article.getAttribute('data-post-topic')
                });
            }
        }

        rebuildToc();
        updateProgress();
    }

    function renderPostMeta(meta) {
        var holder = document.querySelector('[data-post-meta]');
        if (!holder) {
            return;
        }

        var rows = [
            [i18n('author', 'Author'), meta.author],
            [i18n('published', 'Published'), meta.published],
            [i18n('reading-time', 'Reading time'), meta.readingTime],
            [i18n('topic', 'Topic'), meta.topic]
        ];

        holder.innerHTML = rows.map(function (row) {
            if (!row[1]) {
                return '';
            }

            return '<div class="flex items-start justify-between gap-3">' +
                '<dt class="shrink-0 text-muted-foreground">' + row[0] + '</dt>' +
                '<dd class="truncate text-right text-foreground">' + row[1] + '</dd>' +
                '</div>';
        }).join('');
    }

    if (workspace) {
        workspace.querySelectorAll('[data-post-list-item]').forEach(function (item) {
            item.addEventListener('click', function (event) {
                event.preventDefault();
                var index = item.getAttribute('data-post-index');
                setActivePost(index);

                var article = workspace.querySelector('[data-post-article][data-post-index="' + index + '"]');
                if (!article) {
                    return;
                }

                if (workspace.getAttribute('data-reading-mode') === 'single') {
                    scrollToY(0);
                } else {
                    var top = article.getBoundingClientRect().top + window.scrollY - 72;
                    scrollToY(top);
                }
            });
        });

        var select = document.querySelector('[data-mobile-post-select]');
        if (select) {
            select.addEventListener('change', function () {
                setActivePost(select.value);
                scrollToY(0);
            });
        }

        var modeButton = document.querySelector('[data-reading-mode-toggle]');
        if (modeButton) {
            var modeLabel = document.querySelector('[data-reading-mode-label]');

            function applyMode(mode) {
                workspace.setAttribute('data-reading-mode', mode);

                var active = activeArticle();
                var activeIndex = active ? active.getAttribute('data-post-index') : '0';
                active = workspace.querySelector('[data-post-article][data-post-index="' + activeIndex + '"]');

                workspace.querySelectorAll('[data-post-article]').forEach(function (article) {
                    var isActive = article === active;
                    article.classList.toggle('hidden', mode === 'single' && !isActive);
                });

                if (modeLabel) {
                    modeLabel.textContent = mode === 'single' ? i18n('mode-single', 'Mode: Single post') : i18n('mode-all', 'Mode: All posts');
                }

                if (modeButton) {
                    modeButton.setAttribute('aria-pressed', String(mode === 'single'));
                }

                rebuildToc();
                updateProgress();
            }

            modeButton.addEventListener('click', function () {
                var next = workspace.getAttribute('data-reading-mode') === 'single' ? 'all' : 'single';
                applyMode(next);
                storage.set('casper-reading-mode', next);
            });

            applyMode(storage.get('casper-reading-mode') === 'single' ? 'single' : 'all');
        }

        var scrollButton = document.querySelector('[data-scroll-to-posts]');
        if (scrollButton) {
            scrollButton.addEventListener('click', function () {
                var target = document.querySelector('[data-posts-area]');
                if (!target) {
                    return;
                }

                var top = target.getBoundingClientRect().top + window.scrollY - 72;
                scrollToY(top);
            });
        }
    }
})();
