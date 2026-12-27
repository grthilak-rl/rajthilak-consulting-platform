# Rajthilak Consulting: web logo set

All SVG text is outlined, so no font is needed.

| File | Use |
|---|---|
| `logo-horizontal-*.svg` | Site header, footer. Show at 48px high or more so CONSULTING stays readable |
| `logo-stacked-*.svg` | Login page, about page |
| `logo-mark-*.svg` | Tight spaces such as a mobile header |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest` | Put in the site root |
| `app-icon-indigo.svg`, `app-icon-dark.svg` | Profile pictures, app tiles |

`-light` is for light backgrounds, `-dark` for dark backgrounds, `-inline` follows the page theme.

## Head tags

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
```

## Logo that follows the theme toggle

Paste the contents of an `-inline.svg` file into the markup (an `<img>` tag cannot see page CSS).
Change `.dark` to whatever class or attribute your toggle sets.

```css
.logo       { color: #121822; --logo-accent: #4444dc; --logo-muted: #5a6170; }
.dark .logo { color: #ffffff; --logo-accent: #7584f2; --logo-muted: #a3a9b8; }
.logo svg   { height: 48px; width: auto; }
```

```html
<a href="/" class="logo"><!-- contents of logo-horizontal-inline.svg --></a>
```
