# Casper

A classic theme for [Ghost](http://github.com/tryghost/ghost/), originally the default theme. These days, our default theme is [Source](http://github.com/tryghost/source/)

This is the latest development version of Casper! If you're just looking to download the latest release, head over to the [releases](https://github.com/TryGhost/Casper/releases) page.

&nbsp;

![screenshot-desktop](https://user-images.githubusercontent.com/1418797/183329195-8e8f2ee5-a473-4694-a813-a2575491209e.png)

&nbsp;

# First time using a Ghost theme?

Ghost uses a simple templating language called [Handlebars](http://handlebarsjs.com/) for its themes.

This theme has lots of code comments to help explain what's going on just by reading the code. Once you feel comfortable with how everything works, we also have full [theme API documentation](https://ghost.org/docs/themes/) which explains every possible Handlebars helper and template.

**The main files are:**

- `default.hbs` - The parent template file, which includes your global header/footer
- `index.hbs` - The main template to generate a list of posts, usually the home page
- `post.hbs` - The template used to render individual posts
- `page.hbs` - Used for individual pages
- `tag.hbs` - Used for tag archives, eg. "all posts tagged with `news`"
- `author.hbs` - Used for author archives, eg. "all posts written by Jamie"

One neat trick is that you can also create custom one-off templates by adding the slug of a page to a template file. For example:

- `page-about.hbs` - Custom template for an `/about/` page
- `tag-news.hbs` - Custom template for `/tag/news/` archive
- `author-ali.hbs` - Custom template for `/author/ali/` archive


# Development

This theme keeps Casper's Gulp workflow but replaces the old PostCSS pipeline with **Tailwind CSS v4**. You'll need [Node](https://nodejs.org/), [pnpm](https://pnpm.io/) and [Gulp](https://gulpjs.com) installed globally. After that, from the theme's root directory:

```bash
# install dependencies
pnpm install

# run development server
pnpm dev
```

Now you can edit `/assets/css/screen.css` or any `.hbs` template, and the stylesheet is rebuilt automatically into `/assets/built/screen.css`. `assets/css/screen.css` is the Tailwind entry point: it imports `tailwindcss`, scans the templates with `@source`, and defines the design tokens with `@theme`.

```bash
# one-off production build (minified CSS, concatenated JS, locales)
pnpm build
```

The `zip` Gulp task packages the theme files into `dist/<theme-name>.zip`, which you can then upload to your site.

```bash
# create .zip file
pnpm zip
```

# Publishing a release

Releases are shipped in two steps. First bump the version — this updates `package.json` and creates the matching commit and `v<version>` git tag:

```bash
# pick one of: patch | minor | major (or an explicit version, e.g. 5.13.0)
pnpm version minor
```

Then run `ship`, which checks the working tree is clean, pushes the commit and tag, and drafts the GitHub release from the changelog:

```bash
pnpm ship
```

> [!NOTE]
> `pnpm version` must be run first — unlike the old `yarn version`, `pnpm version` is not interactive and `pnpm ship` no longer performs the bump itself.

# Tailwind CSS v4

The whole visual system lives in `assets/css/screen.css`:

- `@import "tailwindcss"` pulls in the framework, and `@source` tells Tailwind to scan `*.hbs`, `partials/**/*.hbs` and `assets/js/**/*.js` for classes.
- `@theme inline` maps the semantic colour tokens (`background`, `surface`, `card`, `foreground`, `border`, `popover`, `primary`, …) and fonts (`--font-sans`, `--font-heading`, `--font-mono`) onto CSS variables.
- `:root` and `.dark` define the light/dark palettes, toggled by the `dark` class on `<html>` (`@custom-variant dark`).
- `.gh-content` carries the editorial typography for Ghost's Lexical output, and `.panel-scroll` / `.toc-link` style the NotebookLM panels.

The Gulp `css` task compiles the entry with `@tailwindcss/postcss` and minifies it with `cssnano` during `pnpm build`.

# NotebookLM-inspired layout

The theme adapts the three-panel NotebookLM workspace to Ghost:

- `default.hbs` — sticky global header (`@site.title`, `data-ghost-search`, theme toggle, `data-portal`) plus footer.
- `index.hbs` — topic catalog (`{{#get "tags" include="count.posts"}}`) in a responsive 5-column grid, with a letter filter and a "latest posts" section.
- `tag.hbs` — three-panel workspace: left `Sources · Posts` list, centre reading canvas with the topic hero, right `Outline & Info` with an auto-generated table of contents and post metadata.
- `post.hbs` / `page.hbs` — same workspace for a single article, with related/sibling posts on the left and the outline on the right.
- `author.hbs` — profile hero plus the author's posts.
- `assets/js/theme.js` — light/dark toggle, collapsible panels, TOC generation and scroll spy, "all posts / single post" reading modes, copy-link actions and topic card menus.


# SVG Icons

Casper uses inline SVG icons, included via Handlebars partials. You can find all icons inside `/partials/icons`. To use an icon just include the name of the relevant file, eg. To include the SVG icon in `/partials/icons/rss.hbs` - use `{{> "icons/rss"}}`.

You can add your own SVG icons in the same manner.

# Translations

Please see [@TryGhost/Themes/theme-translations/README.md](https://github.com/TryGhost/Themes/blob/main/packages/theme-translations/README.md) for how to build, edit, or contribute translations.

# Copyright & License

Copyright (c) 2013-2026 Ghost Foundation - Released under the [MIT license](LICENSE).
