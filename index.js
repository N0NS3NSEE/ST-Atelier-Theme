import { extension_settings } from '../../../extensions.js';
import { saveSettingsDebounced, eventSource, event_types } from '../../../../script.js';

const MODULE = 'atelier_theme';

/* ───────────────────────── defaults ───────────────────────── */

const DEFAULTS = {
    _v: 3,
    enabled: true,
    mode: 'auto',               // dark | light | auto
    palette: 'orchid',
    useCustomAccent: false,
    accent: '#e7adb9',
    quoteMode: 'accent',        // accent | custom | st
    quoteColor: '#e7adb9',
    cardStyle: 'outline',       // outline | soft | flat
    radius: 22,
    blur: 16,
    opacity: 86,

    banner: true,
    bannerUser: true,
    bannerH: 150,
    bannerHMobile: 112,
    bannerPos: 25,
    bannerFade: 44,
    bannerDim: 88,
    bannerScrim: 45,
    bannerBlur: 0,
    avatarMode: 'circle',       // circle | rounded | square | hidden
    avatarSize: 44,

    headSource: 'preset',       // preset | google | url | file
    headPreset: 'cormorant',
    headGoogle: '',
    headUrl: '',
    headUrlFamily: '',
    headFile: null,
    headWeight: '700',
    headItalic: true,
    headSize: 36,
    headSpacing: 0,
    headCase: 'none',
    headShadow: true,
    headColorMode: 'auto',      // auto | accent | custom
    headColor: '#ffffff',

    bodySource: 'preset',
    bodyPreset: 'inter',
    bodyGoogle: '',
    bodyUrl: '',
    bodyUrlFamily: '',
    bodyFile: null,
    bodyScale: 100,
    bodyLine: 165,
    bodyAll: false,

    tuck: true,
    hideMeta: true,
    chatWidth: 0,               // 0 = leave SillyTavern's own setting alone
    gap: 12,
    glassTop: true,
    floatSend: true,
    tidy: true,
    shell: true,
    customCss: '',
};

const PALETTES = {
    orchid:   { label: 'Orchid',   h: 285, s: 18, d: '#f08fb8', l: '#b02f68' },
    rose:     { label: 'Rosé',     h: 340, s: 20, d: '#e7adb9', l: '#a8456a' },
    midnight: { label: 'Midnight', h: 222, s: 24, d: '#8fb4ff', l: '#2f5fc4' },
    sage:     { label: 'Sage',     h: 150, s: 16, d: '#9ccfb0', l: '#2d7451' },
    mocha:    { label: 'Mocha',    h: 28,  s: 20, d: '#e0b48a', l: '#8a5528' },
    lavender: { label: 'Lavender', h: 265, s: 22, d: '#c4aaf5', l: '#6540bf' },
    graphite: { label: 'Graphite', h: 220, s: 4,  d: '#d3d7df', l: '#363b47' },
};

const SYS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const FONTS = {
    sys:        { label: 'System UI', family: SYS },
    georgia:    { label: 'Georgia', family: "Georgia, 'Times New Roman', serif" },
    cormorant:  { label: 'Cormorant Garamond', family: "'Cormorant Garamond', Georgia, serif", g: 'Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700' },
    playfair:   { label: 'Playfair Display', family: "'Playfair Display', Georgia, serif", g: 'Playfair+Display:ital,wght@0,400;0,700;1,400;1,700' },
    fraunces:   { label: 'Fraunces', family: "'Fraunces', Georgia, serif", g: 'Fraunces:ital,wght@0,400;0,700;1,400;1,700' },
    dmserif:    { label: 'DM Serif Display', family: "'DM Serif Display', Georgia, serif", g: 'DM+Serif+Display:ital@0;1' },
    bodoni:     { label: 'Bodoni Moda', family: "'Bodoni Moda', Georgia, serif", g: 'Bodoni+Moda:ital,wght@0,400;0,700;1,400;1,700' },
    cinzel:     { label: 'Cinzel', family: "'Cinzel', Georgia, serif", g: 'Cinzel:wght@400;700' },
    lora:       { label: 'Lora', family: "'Lora', Georgia, serif", g: 'Lora:ital,wght@0,400;0,700;1,400;1,700' },
    inter:      { label: 'Inter', family: `'Inter', ${SYS}`, g: 'Inter:wght@400;700' },
    outfit:     { label: 'Outfit', family: `'Outfit', ${SYS}`, g: 'Outfit:wght@400;700' },
    grotesk:    { label: 'Space Grotesk', family: `'Space Grotesk', ${SYS}`, g: 'Space+Grotesk:wght@400;700' },
    syne:       { label: 'Syne', family: `'Syne', ${SYS}`, g: 'Syne:wght@400;700' },
    unbounded:  { label: 'Unbounded', family: `'Unbounded', ${SYS}`, g: 'Unbounded:wght@400;700' },
    bebas:      { label: 'Bebas Neue', family: `'Bebas Neue', Impact, sans-serif`, g: 'Bebas+Neue' },
    caveat:     { label: 'Caveat (handwritten)', family: "'Caveat', cursive", g: 'Caveat:wght@400;700' },
    pinyon:     { label: 'Pinyon Script (calligraphy)', family: "'Pinyon Script', cursive", g: 'Pinyon+Script' },
};

/* ───────────────────────── settings ───────────────────────── */

function settings() {
    extension_settings[MODULE] ??= {};
    const s = extension_settings[MODULE];
    for (const k of Object.keys(DEFAULTS)) {
        if (!(k in s)) s[k] = structuredClone(DEFAULTS[k]);
    }
    if ((s._v || 0) < 2) {
        // v2: banners on your own messages, deeper orchid look, rounder cards
        Object.assign(s, { _v: 2, bannerUser: true, palette: 'orchid', radius: 22, blur: 16, opacity: 86, useCustomAccent: false });
        saveSettingsDebounced();
    }
    if ((s._v || 0) < 3) s._v = 3;
    return s;
}
const save = () => saveSettingsDebounced();

/* ───────────────────────── fonts ───────────────────────── */

const fontCache = {};

function loadStylesheet(id, hrefs) {
    const [first, ...rest] = hrefs;
    if (!first) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = first;
    link.onerror = () => { link.remove(); loadStylesheet(id, rest); };
    document.head.append(link);
}

function setFontAssets(role, css, face) {
    const key = JSON.stringify([css, face && [face.family, face.src.length, face.src.slice(-32)]]);
    if (fontCache[role] === key) return;
    fontCache[role] = key;
    document.getElementById(`stx-css-${role}`)?.remove();
    document.getElementById(`stx-ff-${role}`)?.remove();
    if (css && css.length) loadStylesheet(`stx-css-${role}`, css);
    if (face) {
        const st = document.createElement('style');
        st.id = `stx-ff-${role}`;
        const fmt = face.format ? ` format("${face.format}")` : '';
        st.textContent = `@font-face{font-family:'${face.family}';src:url("${face.src}")${fmt};font-display:swap;}`;
        document.head.append(st);
    }
}

const cleanName = (n) => String(n || '').replace(/['"\\;{}<>]/g, '').trim();
const formatFor = (name) => {
    const ext = (String(name).split('?')[0].split('.').pop() || '').toLowerCase();
    return { woff2: 'woff2', woff: 'woff', ttf: 'truetype', otf: 'opentype' }[ext] || '';
};

function resolveFont(role, s) {
    const src = s[`${role}Source`];
    if (src === 'preset') {
        const f = FONTS[s[`${role}Preset`]] || FONTS.sys;
        setFontAssets(role, f.g ? [`https://fonts.googleapis.com/css2?family=${f.g}&display=swap`] : [], null);
        return f.family;
    }
    if (src === 'google') {
        const n = cleanName(s[`${role}Google`]);
        if (!n) { setFontAssets(role, [], null); return SYS; }
        const q = n.replace(/\s+/g, '+');
        setFontAssets(role, [
            `https://fonts.googleapis.com/css2?family=${q}:ital,wght@0,400;0,700;1,400;1,700&display=swap`,
            `https://fonts.googleapis.com/css2?family=${q}:wght@400;700&display=swap`,
            `https://fonts.googleapis.com/css2?family=${q}&display=swap`,
        ], null);
        return `'${n}', ${SYS}`;
    }
    if (src === 'url') {
        const url = String(s[`${role}Url`] || '').trim();
        const fam = cleanName(s[`${role}UrlFamily`]) || `STX ${role} URL`;
        if (!url) { setFontAssets(role, [], null); return SYS; }
        if (/\.(woff2?|ttf|otf)(\?|#|$)/i.test(url)) {
            setFontAssets(role, [], { family: fam, src: url.replace(/"/g, '%22'), format: formatFor(url) });
        } else {
            setFontAssets(role, [url], null);
        }
        return `'${fam}', ${SYS}`;
    }
    if (src === 'file') {
        const f = s[`${role}File`];
        if (!f?.data) { setFontAssets(role, [], null); return SYS; }
        const fam = `STX ${role} Upload`;
        setFontAssets(role, [], { family: fam, src: f.data, format: formatFor(f.name) });
        return `'${fam}', ${SYS}`;
    }
    return SYS;
}

/* ───────────────────────── colour + variables ───────────────────────── */

const mq = window.matchMedia('(prefers-color-scheme: dark)');
const resolveMode = (s) => (s.mode === 'auto' ? (mq.matches ? 'dark' : 'light') : s.mode);

function colours(s, dark) {
    const p = PALETTES[s.palette] || PALETTES.rose;
    const { h, s: sat } = p;
    const o = dark ? s.opacity / 100 : Math.min(1, s.opacity / 100 + 0.15);
    const hs = (l, a = 1, sa = sat) => `hsla(${h}, ${sa}%, ${l}%, ${+a.toFixed(3)})`;
    const accent = s.useCustomAccent ? s.accent : (dark ? p.d : p.l);
    const bannerAccent = s.useCustomAccent ? s.accent : p.d;
    if (dark) {
        return {
            accent, bannerAccent,
            surface: hs(9, o), solid: hs(10), chat: hs(6, o * 0.5), user: hs(14, o * 0.9), bot: hs(11, o * 0.9),
            text: `hsl(${h}, 14%, 92%)`, muted: `hsl(${h}, 10%, 70%)`,
            border: `hsla(${h}, 20%, 85%, 0.14)`, shadow: 'rgba(0,0,0,0.5)',
        };
    }
    return {
        accent, bannerAccent,
        surface: hs(98, o, sat + 10), solid: hs(98, 1, sat + 10), chat: hs(95, o * 0.55, sat + 8),
        user: hs(93, o * 0.95, sat + 10), bot: hs(99, o * 0.95, sat + 6),
        text: `hsl(${h}, 26%, 13%)`, muted: `hsl(${h}, 12%, 38%)`,
        border: `hsla(${h}, 30%, 25%, 0.16)`, shadow: 'rgba(50,35,60,0.2)',
    };
}

let appliedVars = [];
const BODY_CLASSES = ['stx-on', 'stx-banner', 'stx-tuck', 'stx-hidemeta', 'stx-glasstop', 'stx-floatsend', 'stx-tidy', 'stx-bodyall', 'stx-shell'];

function clearTheme() {
    for (const v of appliedVars) document.body.style.removeProperty(v);
    appliedVars = [];
    document.body.classList.remove(...BODY_CLASSES);
    delete document.body.dataset.stxMode;
    delete document.body.dataset.stxCard;
    delete document.body.dataset.stxAvatar;
    setFontAssets('head', [], null);
    setFontAssets('body', [], null);
    document.getElementById('stx-custom-css')?.remove();
    document.getElementById('stx-mode-btn')?.style.setProperty('display', 'none');
}

function apply() {
    const s = settings();
    const body = document.body;
    if (!s.enabled) { clearTheme(); decorate(); return; }

    const mode = resolveMode(s);
    const dark = mode === 'dark';
    const c = colours(s, dark);

    body.classList.add('stx-on');
    body.classList.toggle('stx-banner', !!s.banner);
    body.classList.toggle('stx-tuck', !!s.tuck);
    body.classList.toggle('stx-hidemeta', !!s.hideMeta);
    body.classList.toggle('stx-glasstop', !!s.glassTop);
    body.classList.toggle('stx-floatsend', !!s.floatSend);
    body.classList.toggle('stx-tidy', !!s.tidy);
    body.classList.toggle('stx-bodyall', !!s.bodyAll);
    body.classList.toggle('stx-shell', !!s.shell);
    let cc = document.getElementById('stx-custom-css');
    if (!cc) { cc = document.createElement('style'); cc.id = 'stx-custom-css'; document.head.append(cc); }
    if (cc.textContent !== s.customCss) cc.textContent = s.customCss || '';
    body.dataset.stxMode = mode;
    body.dataset.stxCard = s.cardStyle;
    body.dataset.stxAvatar = s.avatarMode;
    document.getElementById('stx-mode-btn')?.style.removeProperty('display');

    let quote = c.accent;
    if (s.quoteMode === 'custom') quote = s.quoteColor;
    if (s.quoteMode === 'st') quote = getComputedStyle(document.documentElement).getPropertyValue('--SmartThemeQuoteColor') || c.accent;

    const headAuto = s.headColorMode === 'auto';
    const avRadius = { circle: '50%', rounded: '14px', square: '4px', hidden: '50%' }[s.avatarMode] || '50%';

    const vars = {
        '--stx-accent': c.accent,
        '--stx-surface': c.surface,
        '--stx-solid': c.solid,
        '--stx-chat': c.chat,
        '--stx-user-mes': c.user,
        '--stx-bot-mes': c.bot,
        '--stx-text': c.text,
        '--stx-muted': c.muted,
        '--stx-border': c.border,
        '--stx-shadow': c.shadow,
        '--stx-quote': quote,
        '--stx-radius': `${s.radius}px`,
        '--stx-blur': `${s.blur}px`,
        '--stx-gap': `${s.gap}px`,

        '--stx-head-font': resolveFont('head', s),
        '--stx-head-size': `${s.headSize}px`,
        '--stx-head-weight': s.headWeight,
        '--stx-head-style': s.headItalic ? 'italic' : 'normal',
        '--stx-head-spacing': `${s.headSpacing / 100}em`,
        '--stx-head-case': s.headCase,
        '--stx-head-shadow': s.headShadow ? '0 2px 14px rgba(0,0,0,.65), 0 1px 2px rgba(0,0,0,.6)' : 'none',
        '--stx-head-color-banner': headAuto ? '#ffffff' : (s.headColorMode === 'accent' ? c.bannerAccent : s.headColor),
        '--stx-head-color-plain': headAuto ? c.text : (s.headColorMode === 'accent' ? c.accent : s.headColor),

        '--stx-body-font': resolveFont('body', s),
        '--stx-body-scale': s.bodyScale / 100,
        '--stx-body-lh': s.bodyLine / 100,

        '--stx-bh-d': `${s.bannerH}px`,
        '--stx-bh-m': `${s.bannerHMobile}px`,
        '--stx-fade': `${s.bannerFade}px`,
        '--stx-b-pos': `${s.bannerPos}%`,
        '--stx-dim': s.bannerDim / 100,
        '--stx-scrim': s.bannerScrim / 100,
        '--stx-b-blur': `${s.bannerBlur}px`,
        '--stx-av': `${s.avatarSize}px`,
        '--stx-av-radius': avRadius,
    };
    if (s.chatWidth > 0) vars['--sheldWidth'] = `min(${s.chatWidth}vw, 100vw)`;

    const names = Object.keys(vars);
    for (const old of appliedVars) if (!names.includes(old)) body.style.removeProperty(old);
    for (const [k, v] of Object.entries(vars)) body.style.setProperty(k, String(v));
    appliedVars = names;

    document.getElementById('stx-mode-icon')?.classList.toggle('fa-moon', dark);
    document.getElementById('stx-mode-icon')?.classList.toggle('fa-sun', !dark);
    decorate();
}

/* ───────────────────────── avatar → banner ───────────────────────── */

function bannerUrls(src) {
    let full = 'none';
    try {
        const u = new URL(src, location.origin);
        const file = u.searchParams.get('file');
        const type = u.searchParams.get('type');
        if (file && type === 'avatar') full = `url("/characters/${encodeURIComponent(file)}")`;
        else if (file && type === 'persona') full = `url("/User%20Avatars/${encodeURIComponent(file)}")`;
    } catch { /* keep thumbnail only */ }
    return { full, thumb: `url("${src.replace(/"/g, '%22')}")` };
}

function decorate() {
    const s = settings();
    const active = s.enabled && s.banner;
    document.querySelectorAll('#chat .mes').forEach((mes) => {
        const img = (mes.querySelector('.mesAvatarWrapper .avatar img') || mes.querySelector('.avatar img'));
        const isUser = mes.getAttribute('is_user') === 'true';
        const wants = active && img && (!isUser || s.bannerUser);
        if (!wants) {
            if (mes.hasAttribute('data-stx-banner')) {
                mes.removeAttribute('data-stx-banner');
                mes.style.removeProperty('--stx-b-full');
                mes.style.removeProperty('--stx-b-thumb');
                delete mes.dataset.stxSrc;
            }
            return;
        }
        const src = img.getAttribute('src') || '';
        if (mes.dataset.stxSrc !== src) {
            const { full, thumb } = bannerUrls(src);
            mes.style.setProperty('--stx-b-full', full);
            mes.style.setProperty('--stx-b-thumb', thumb);
            mes.dataset.stxSrc = src;
        }
        mes.setAttribute('data-stx-banner', '');
    });
}

function watchChat() {
    const chat = document.getElementById('chat');
    if (!chat) return;
    let raf = 0;
    new MutationObserver((muts) => {
        // Ignore streaming text updates inside message bodies.
        if (muts.every((m) => m.target.nodeType === 1 && m.target.closest?.('.mes_text'))) return;
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; decorate(); });
    }).observe(chat, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'is_user'] });
}

/* ───────────────────────── settings panel ───────────────────────── */

const esc = (t) => String(t).replace(/"/g, '&quot;');
const row = (label, control, attrs = '') => `<div class="stx-row" ${attrs}><label>${label}</label>${control}</div>`;
const range = (k, min, max, step = 1, unit = '') =>
    `<div class="stx-range"><input type="range" data-stx="${k}" min="${min}" max="${max}" step="${step}"><output data-out="${k}" data-unit="${unit}"></output></div>`;
const check = (k, label, attrs = '') =>
    `<label class="checkbox_label stx-check" ${attrs}><input type="checkbox" data-stx="${k}"><span>${label}</span></label>`;
const select = (k, opts) =>
    `<select data-stx="${k}">${opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>`;
const text = (k, ph) => `<input type="text" class="text_pole" data-stx="${k}" placeholder="${esc(ph)}">`;
const color = (k) => `<input type="color" class="stx-color" data-stx="${k}">`;
const drawer = (title, body, open = false) => `
<div class="inline-drawer">
  <div class="inline-drawer-toggle inline-drawer-header"><b>${title}</b>
    <div class="inline-drawer-icon fa-solid ${open ? 'fa-circle-chevron-up up' : 'fa-circle-chevron-down down'}"></div></div>
  <div class="inline-drawer-content" ${open ? 'style="display:block;"' : ''}>${body}</div>
</div>`;

function fontControls(r, head) {
    const presets = Object.entries(FONTS).map(([v, f]) => [v, f.label]);
    let h = `
    ${row('Font source', select(`${r}Source`, [['preset', 'Curated list'], ['google', 'Any Google Font (by name)'], ['url', 'Font file or stylesheet URL'], ['file', 'Upload a font file']]))}
    ${row('Font', select(`${r}Preset`, presets), `data-if="${r}Source=preset"`)}
    ${row('Google Font name', text(`${r}Google`, 'e.g. Playfair Display'), `data-if="${r}Source=google"`)}
    ${row('Font family name', text(`${r}UrlFamily`, 'Name used by the stylesheet, or any name for a font file'), `data-if="${r}Source=url"`)}
    ${row('URL', text(`${r}Url`, 'https://…  (.css, .woff2, .woff, .ttf or .otf)'), `data-if="${r}Source=url"`)}
    <div class="stx-row" data-if="${r}Source=file">
      <label>Font file (.woff2, .woff, .ttf, .otf · up to 3 MB)</label>
      <input type="file" class="stx-file" data-role="${r}" accept=".woff2,.woff,.ttf,.otf">
      <small class="stx-filestatus" data-role="${r}"></small>
      <div class="menu_button stx-clearfile" data-role="${r}">Remove font file</div>
    </div>`;
    if (head) {
        h += `
    ${row('Weight', select('headWeight', [['300', 'Light'], ['400', 'Regular'], ['500', 'Medium'], ['600', 'Semibold'], ['700', 'Bold'], ['900', 'Black']]))}
    ${check('headItalic', 'Italic')}
    ${row('Size', range('headSize', 16, 80, 1, 'px'))}
    ${row('Letter spacing', range('headSpacing', -5, 30, 1, '%'))}
    ${row('Capitalisation', select('headCase', [['none', 'As typed'], ['uppercase', 'UPPERCASE'], ['lowercase', 'lowercase'], ['capitalize', 'Capitalise Each Word']]))}
    ${check('headShadow', 'Soft shadow behind the name')}
    ${row('Name colour', select('headColorMode', [['auto', 'Auto (white on banners)'], ['accent', 'Accent'], ['custom', 'Custom']]))}
    ${row('Custom name colour', color('headColor'), 'data-if="headColorMode=custom"')}
    <div class="stx-preview"><span>Character Name</span></div>`;
    } else {
        h += `
    ${row('Text size', range('bodyScale', 80, 140, 1, '%'))}
    ${row('Line height', range('bodyLine', 120, 220, 5, '%'))}
    ${check('bodyAll', 'Use this font for the whole interface, not just messages')}`;
    }
    return h;
}

function buildPanel() {
    const pal = Object.entries(PALETTES).map(([v, p]) => [v, p.label]);

    const appearance = `
    ${check('enabled', 'Enable Atelier theme')}
    ${row('Mode', select('mode', [['auto', 'Match my device'], ['dark', 'Dark'], ['light', 'Light']]))}
    ${row('Palette', select('palette', pal))}
    ${check('useCustomAccent', 'Use my own accent colour')}
    ${row('Accent colour', color('accent'), 'data-if="useCustomAccent=true"')}
    ${row('Dialogue colour', select('quoteMode', [['accent', 'Accent'], ['custom', 'Custom'], ['st', 'SillyTavern setting']]))}
    ${row('Custom dialogue colour', color('quoteColor'), 'data-if="quoteMode=custom"')}
    ${row('Message cards', select('cardStyle', [['outline', 'Accent outline'], ['soft', 'Soft shadow'], ['flat', 'Flat']]))}
    ${row('Corner roundness', range('radius', 0, 32, 1, 'px'))}
    ${row('Glass blur', range('blur', 0, 40, 1, 'px'))}
    ${row('Panel opacity', range('opacity', 30, 100, 1, '%'))}`;

    const banner = `
    ${check('banner', 'Show avatar banners on messages')}
    <div data-if="banner=true">
      ${check('bannerUser', 'Also on my own messages')}
      ${row('Banner height (desktop)', range('bannerH', 70, 280, 2, 'px'))}
      ${row('Banner height (mobile)', range('bannerHMobile', 56, 220, 2, 'px'))}
      ${row('Image focus (up ↔ down)', range('bannerPos', 0, 100, 1, '%'))}
      ${row('Fade into card', range('bannerFade', 0, 120, 1, 'px'))}
      ${row('Image brightness', range('bannerDim', 30, 120, 1, '%'))}
      ${row('Shade behind name', range('bannerScrim', 0, 90, 1, '%'))}
      ${row('Image blur', range('bannerBlur', 0, 12, 1, 'px'))}
    </div>
    ${row('Avatar', select('avatarMode', [['circle', 'Circle'], ['rounded', 'Rounded square'], ['square', 'Square'], ['hidden', 'Hidden']]))}
    ${row('Avatar size', range('avatarSize', 28, 80, 1, 'px'), 'data-if="avatarMode!=hidden"')}`;

    const layout = `
    ${check('tuck', 'Tuck message buttons away until hover (faint on touch screens)')}
    ${check('hideMeta', 'Hide message numbers, timers and token counts')}
    ${check('tidy', 'Style panels and reasoning blocks as tidy dropdowns')}
    ${check('glassTop', 'Frosted top bar')}
    ${check('shell', 'Restyle the whole app (home, tabs, dialogs, buttons, nav bars)')}
    ${check('floatSend', 'Rounded floating send bar')}
    ${row('Chat width', range('chatWidth', 0, 100, 1, 'vw'))}
    ${row('Space between messages', range('gap', 0, 36, 1, 'px'))}`;

    const advanced = `
    ${row('Your own CSS (applied last)', '<textarea class="text_pole" rows="8" data-stx="customCss" spellcheck="false" placeholder="/* e.g. .some-class { border-radius: 30px; } */"></textarea>')}
    <div class="stx-buttons"><div class="menu_button" id="stx_uimap">Copy UI map</div></div>
    <small class="stx-filestatus">Copy UI map lists the visible interface elements (ids and classes) so you can target them in your own CSS or send them to me.</small>`;

    const backup = `
    <div class="stx-buttons">
      <div class="menu_button" id="stx_export">Export settings</div>
      <div class="menu_button" id="stx_import">Import settings</div>
      <div class="menu_button" id="stx_reset">Reset to defaults</div>
    </div>
    <input type="file" id="stx_import_file" accept=".json,application/json" hidden>`;

    return `
<div class="stx-panel">
  <div class="inline-drawer">
    <div class="inline-drawer-toggle inline-drawer-header"><b>Atelier Theme</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
    <div class="inline-drawer-content">
      ${drawer('Colour & style', appearance, true)}
      ${drawer('Avatar banner', banner)}
      ${drawer('Header font (names)', fontControls('head', true))}
      ${drawer('Message text font', fontControls('body', false))}
      ${drawer('Layout & tucking', layout)}
      ${drawer('Custom CSS & helpers', advanced)}
      ${drawer('Backup', backup)}
    </div>
  </div>
</div>`;
}

function readEl(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'range' || el.type === 'number') return Number(el.value);
    return el.value;
}

function refreshOutputs() {
    const s = settings();
    document.querySelectorAll('.stx-panel output[data-out]').forEach((o) => {
        const k = o.dataset.out;
        o.textContent = k === 'chatWidth' && !s[k] ? 'Default' : `${s[k]}${o.dataset.unit || ''}`;
    });
    document.querySelectorAll('.stx-panel [data-if]').forEach((el) => {
        const m = el.dataset.if.match(/^(\w+)(!?=)(.+)$/);
        if (!m) return;
        const eq = String(s[m[1]]) === m[3];
        el.classList.toggle('stx-hide', m[2] === '=' ? !eq : eq);
    });
    for (const role of ['head', 'body']) {
        const f = s[`${role}File`];
        const st = document.querySelector(`.stx-filestatus[data-role="${role}"]`);
        if (st) st.textContent = f ? `Loaded: ${f.name}` : 'No file loaded yet.';
    }
}

function syncUI() {
    const s = settings();
    document.querySelectorAll('.stx-panel [data-stx]').forEach((el) => {
        const v = s[el.dataset.stx];
        if (el.type === 'checkbox') el.checked = !!v;
        else el.value = v ?? '';
    });
    refreshOutputs();
}

function bindPanel() {
    $(document).on('input change', '.stx-panel [data-stx]', function () {
        const s = settings();
        s[this.dataset.stx] = readEl(this);
        save();
        apply();
        refreshOutputs();
    });

    $(document).on('change', '.stx-panel .stx-file', function () {
        const role = this.dataset.role;
        const f = this.files?.[0];
        if (!f) return;
        if (f.size > 3 * 1024 * 1024) {
            toastr.warning('That font file is over 3 MB. Try a .woff2 version, which is much smaller.');
            this.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            settings()[`${role}File`] = { name: f.name, data: reader.result };
            save(); apply(); refreshOutputs();
        };
        reader.readAsDataURL(f);
    });

    $(document).on('click', '.stx-panel .stx-clearfile', function () {
        settings()[`${this.dataset.role}File`] = null;
        const input = document.querySelector(`.stx-file[data-role="${this.dataset.role}"]`);
        if (input) input.value = '';
        save(); apply(); refreshOutputs();
    });

    $(document).on('click', '#stx_uimap', async () => {
        const out = []; const seen = new Set();
        const kw = /tile|card|tab|nav|dock|sheet|chip|pill|header|footer|menu|drawer|panel|home|recent|list|item|btn|button/i;
        document.querySelectorAll('body *').forEach((el) => {
            if (out.length >= 320) return;
            const cls = typeof el.className === 'string' ? el.className.trim() : '';
            const role = el.getAttribute('role') || '';
            if (!el.id && !cls && !role) return;
            const r = el.getBoundingClientRect();
            if (r.width < 8 || r.height < 8) return;
            const pos = getComputedStyle(el).position;
            const major = el.id || role || pos === 'fixed' || pos === 'sticky' || kw.test(cls) || /^(NAV|HEADER|FOOTER|ASIDE|DIALOG|MAIN)$/.test(el.tagName);
            if (!major) return;
            const sel = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls.split(/\s+/).slice(0, 3).join('.') : ''}${role ? `[role=${role}]` : ''}`;
            if (seen.has(sel)) return;
            seen.add(sel); out.push(sel);
        });
        const txt = `UI map (${navigator.userAgent})\n` + out.join('\n');
        try { await navigator.clipboard.writeText(txt); toastr.success(`Copied ${out.length} elements. Paste them into the chat.`); }
        catch { window.prompt('Copy this UI map:', txt.slice(0, 6000)); }
    });

    $(document).on('click', '#stx_export', () => {
        const blob = new Blob([JSON.stringify(settings(), null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'atelier-theme-settings.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });

    $(document).on('click', '#stx_import', () => document.getElementById('stx_import_file')?.click());
    $(document).on('change', '#stx_import_file', function () {
        const f = this.files?.[0];
        if (!f) return;
        f.text().then((t) => {
            try {
                const data = JSON.parse(t);
                const s = settings();
                for (const k of Object.keys(DEFAULTS)) if (k in data) s[k] = data[k];
                save(); apply(); syncUI();
                toastr.success('Atelier settings imported.');
            } catch {
                toastr.error('That file is not a valid Atelier settings export.');
            }
        });
        this.value = '';
    });

    $(document).on('click', '#stx_reset', () => {
        if (!confirm('Reset all Atelier settings to their defaults?')) return;
        extension_settings[MODULE] = structuredClone(DEFAULTS);
        save(); apply(); syncUI();
    });
}

function addModeButton() {
    if (document.getElementById('stx-mode-btn')) return;
    const holder = document.getElementById('top-settings-holder');
    if (!holder) return;
    holder.insertAdjacentHTML('beforeend',
        `<div id="stx-mode-btn" class="drawer"><div class="drawer-toggle"><div id="stx-mode-icon" class="drawer-icon fa-solid fa-moon interactable" tabindex="0" title="Atelier: switch light / dark"></div></div></div>`);
    $(document).on('click', '#stx-mode-icon', () => {
        const s = settings();
        s.mode = resolveMode(s) === 'dark' ? 'light' : 'dark';
        save(); apply(); syncUI();
    });
}

/* ───────────────────────── init ───────────────────────── */

jQuery(() => {
    settings();
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    host?.insertAdjacentHTML('beforeend', buildPanel());
    bindPanel();
    addModeButton();
    syncUI();
    apply();
    watchChat();
    mq.addEventListener?.('change', () => { if (settings().mode === 'auto') apply(); });
    eventSource.on(event_types.CHAT_CHANGED, () => requestAnimationFrame(decorate));
});
