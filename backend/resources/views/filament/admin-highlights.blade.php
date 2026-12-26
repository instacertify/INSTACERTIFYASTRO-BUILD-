<style>
    /* Instacertify admin: brand tokens and restrained visual polish. Structure and SEO screens stay as they are. */
    :root {
        --ic-ocean: #075477;
        --ic-orange: #F36B21;
        --ic-teal: #2C9B91;
        --ic-ivory: #F6F5F0;
        --ic-white: #FFFFFF;
        --ic-ink: #28333B;
        --ic-line: #DFE5E8;
        --ic-draft: #667085;
        --ic-scheduled: #075477;
        --ic-review: #6941C6;
        --ic-published: #1F7A4D;
        --ic-changes: #F36B21;
        --ic-error: #B42318;
    }

    html:not(.dark) {
        --ic-tint: color-mix(in oklab, var(--ic-ocean) 8%, white);
        --ic-tint-strong: color-mix(in oklab, var(--ic-ocean) 14%, white);
    }

    html:not(.dark) .fi-body,
    html:not(.dark) .fi-simple-layout {
        background-color: var(--ic-ivory);
        color: var(--ic-ink);
    }

    html:not(.dark) .fi-main,
    html:not(.dark) .fi-simple-main {
        color: var(--ic-ink);
    }

    html:not(.dark) .fi-sidebar {
        background-color: var(--ic-white);
        border-right: 1px solid var(--ic-line);
    }

    html:not(.dark) .fi-sidebar-group-label {
        color: var(--ic-ocean);
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: .06em;
        text-transform: uppercase;
    }

    html:not(.dark) .fi-sidebar-item-btn {
        border-radius: 0.4rem;
        color: var(--ic-ink);
    }

    html:not(.dark) .fi-sidebar-item-btn:hover {
        background-color: var(--ic-tint);
    }

    html:not(.dark) .fi-sidebar-item.fi-active > .fi-sidebar-item-btn {
        background-color: var(--ic-tint-strong);
        box-shadow: inset 3px 0 0 var(--ic-orange);
    }

    html:not(.dark) .fi-sidebar-item.fi-active > .fi-sidebar-item-btn :is(.fi-sidebar-item-label, .fi-icon) {
        color: var(--ic-ocean);
        font-weight: 650;
    }

    html:not(.dark) .fi-topbar {
        background-color: var(--ic-white);
        box-shadow: 0 1px 0 var(--ic-line);
    }

    html:not(.dark) .fi-header-heading,
    html:not(.dark) .fi-simple-header-heading,
    html:not(.dark) .fi-simple-main h1,
    html:not(.dark) .fi-section-header-heading,
    html:not(.dark) .fi-ta-header-heading {
        color: var(--ic-ocean);
    }

    html:not(.dark) .fi-section:not(.fi-section-not-contained),
    html:not(.dark) .fi-ta-ctn,
    html:not(.dark) .fi-wi-stats-overview-stat,
    html:not(.dark) .fi-simple-main-ctn {
        background-color: var(--ic-white);
        border-color: var(--ic-line);
    }

    html:not(.dark) .fi-section:not(.fi-section-not-contained) > .fi-section-header {
        background-color: var(--ic-tint);
        border-bottom: 1px solid var(--ic-line);
        border-top-left-radius: inherit;
        border-top-right-radius: inherit;
    }

    html:not(.dark) .fi-ta-header-cell {
        background-color: var(--ic-ivory);
        color: var(--ic-ocean);
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: .02em;
    }

    html:not(.dark) .fi-ta-row:nth-child(even) {
        background-color: color-mix(in oklab, var(--ic-ivory) 70%, white);
    }

    html:not(.dark) .fi-ta-row:hover {
        background-color: var(--ic-tint);
    }

    html:not(.dark) .fi-tabs-item.fi-active {
        background-color: var(--ic-tint-strong);
        color: var(--ic-ocean);
    }

    html:not(.dark) .fi-fo-repeater-item-header {
        background-color: var(--ic-tint);
        border-top-left-radius: inherit;
        border-top-right-radius: inherit;
    }

    html:not(.dark) .fi-badge {
        font-weight: 650;
    }

    html:not(.dark) .fi-ta-empty-state,
    html:not(.dark) .fi-empty-state {
        background-color: var(--ic-white);
        color: var(--ic-ink);
    }

    html:not(.dark) .fi-ta-empty-state-heading,
    html:not(.dark) .fi-empty-state-heading {
        color: var(--ic-ocean);
    }

    html:not(.dark) .fi-input-wrp,
    html:not(.dark) .fi-fo-field-wrp {
        --tw-ring-color: var(--ic-line);
    }

    html:not(.dark) .fi-btn.fi-color-primary {
        background-color: var(--ic-ocean);
        color: #fff;
    }

    html:not(.dark) .fi-ac-btn-action.fi-color-primary:not(.fi-btn),
    html:not(.dark) a.fi-link {
        color: var(--ic-ocean);
    }

    /* Auth screens: split brand panel and a clearer sign-in card. */
    .ic-login-brand {
        display: none;
    }

    body:has(.ic-login-brand) .fi-simple-layout {
        min-height: 100dvh;
        background: var(--ic-ivory);
    }

    @media (min-width: 64rem) {
        body:has(.ic-login-brand) .fi-simple-layout {
            display: grid;
            grid-template-columns: minmax(22rem, 1.05fr) minmax(24rem, 0.95fr);
        }

        .ic-login-brand {
            display: flex;
        }

        body:has(.ic-login-brand) .fi-simple-main-ctn {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 2.5rem 1.5rem;
            background: var(--ic-ivory);
        }
    }

    .ic-login-brand {
        position: relative;
        isolation: isolate;
        overflow: hidden;
        min-height: 100%;
        color: #fff;
        background:
            linear-gradient(165deg, rgb(7 84 119 / 0.88) 0%, rgb(7 84 119 / 0.72) 48%, rgb(44 155 145 / 0.55) 100%),
            url('/images/admin/login-hero.jpg') center / cover no-repeat;
    }

    .ic-login-brand-inner {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        gap: 0.85rem;
        width: 100%;
        min-height: 100%;
        padding: 2.5rem 2.75rem 3rem;
    }

    .ic-login-brand-logo {
        align-self: flex-start;
        width: auto;
        max-width: 13.5rem;
        height: 2.4rem;
        margin-bottom: auto;
        object-fit: contain;
        object-position: left center;
    }

    .ic-login-kicker {
        margin: 0;
        color: #f6f5f0;
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
    }

    .ic-login-brand h2 {
        margin: 0;
        max-width: 12ch;
        color: #fff;
        font-size: clamp(2rem, 3vw, 3rem);
        font-weight: 700;
        line-height: 1.1;
    }

    .ic-login-lead {
        margin: 0;
        max-width: 32rem;
        color: rgb(255 255 255 / 0.9);
        font-size: 1.02rem;
        line-height: 1.55;
    }

    .ic-login-points {
        margin: 0.4rem 0 0;
        padding: 0;
        list-style: none;
        color: #fff;
    }

    .ic-login-points li {
        position: relative;
        padding: 0.28rem 0 0.28rem 1.15rem;
    }

    .ic-login-points li::before {
        content: "";
        position: absolute;
        top: 0.72rem;
        left: 0;
        width: 0.45rem;
        height: 0.45rem;
        border-radius: 999px;
        background: var(--ic-orange);
    }

    .ic-login-site {
        display: inline-flex;
        align-self: flex-start;
        align-items: center;
        min-height: 2.75rem;
        margin-top: 0.55rem;
        padding: 0.45rem 0.95rem;
        border: 1px solid rgb(255 255 255 / 0.55);
        border-radius: 999px;
        color: #fff;
        font-weight: 650;
        text-decoration: none;
        background: rgb(7 84 119 / 0.28);
    }

    .ic-login-site:hover,
    .ic-login-site:focus-visible {
        background: rgb(255 255 255 / 0.16);
        outline: 2px solid #fff;
        outline-offset: 2px;
    }

    body:has(.ic-login-brand) .fi-simple-main {
        width: min(100%, 28rem);
        padding: 2rem 1.6rem 1.7rem;
        border: 1px solid var(--ic-line);
        border-radius: 0.85rem;
        box-shadow: 0 18px 40px rgb(7 84 119 / 0.08);
    }

    body:has(.ic-login-brand) .fi-simple-header-heading,
    body:has(.ic-login-brand) .fi-simple-main h1 {
        font-size: 1.7rem;
        line-height: 1.2;
    }

    body:has(.ic-login-brand) .fi-simple-header-subheading {
        margin-top: 0.45rem;
        color: #4b5961;
        font-size: 0.95rem;
        line-height: 1.5;
    }

    body:has(.ic-login-brand) .fi-input-wrp,
    body:has(.ic-login-brand) .fi-fo-text-input input {
        min-height: 2.85rem;
    }

    body:has(.ic-login-brand) .fi-btn {
        min-height: 2.85rem;
        font-weight: 700;
    }

    body:has(.ic-login-brand) .fi-btn.fi-color-primary:hover {
        background-color: #064863;
        color: #fff;
    }

    body:has(.ic-login-brand) .fi-input-wrp:focus-within {
        outline: 2px solid var(--ic-ocean);
        outline-offset: 2px;
    }

    body:has(.ic-login-brand) a:focus-visible,
    body:has(.ic-login-brand) button:focus-visible,
    body:has(.ic-login-brand) input:focus-visible {
        outline: 2px solid var(--ic-ocean);
        outline-offset: 2px;
    }

    /* Every admin section stays in the same column, and long lists scroll instead of clipping. */
    .fi-main,
    .fi-page,
    .fi-page-content,
    .fi-sc-form,
    .fi-sc-tabs,
    .fi-sc-tabs-tab,
    .fi-section,
    .fi-fo-repeater,
    .fi-ta-ctn,
    .fi-ta-main {
        min-width: 0;
        max-width: 100%;
    }

    .fi-main {
        overflow-x: auto;
        overflow-y: visible;
    }

    .fi-page-content,
    .fi-sc-form,
    .fi-sc-tabs-tab.fi-active {
        overflow: visible;
    }

    .fi-section,
    .fi-fo-repeater-item,
    .fi-ta-ctn {
        width: 100%;
    }

    .fi-section-header,
    .fi-fo-repeater-item-header {
        align-items: center;
    }

    .fi-section-header-heading,
    .fi-fo-repeater-item-header-label,
    .fi-tabs-item-label {
        overflow-wrap: anywhere;
    }

    .fi-sc-tabs > .fi-tabs:not(.fi-vertical) {
        position: sticky;
        top: var(--topbar-height, 4rem);
        z-index: 15;
        display: flex;
        flex-wrap: nowrap;
        justify-content: flex-start;
        align-items: stretch;
        width: 100%;
        max-width: 100%;
        margin-inline: 0;
        overflow-x: auto;
        overflow-y: hidden;
        overscroll-behavior-x: contain;
        scrollbar-width: thin;
        -webkit-overflow-scrolling: touch;
    }

    .fi-sc-tabs > .fi-tabs:not(.fi-vertical) .fi-tabs-item {
        flex: 0 0 auto;
        justify-content: center;
        white-space: nowrap;
    }

    .fi-sc-tabs.fi-vertical {
        align-items: flex-start;
        gap: 1rem;
    }

    .fi-sc-tabs.fi-vertical > .fi-tabs.fi-vertical {
        position: sticky;
        top: calc(var(--topbar-height, 4rem) + 0.75rem);
        z-index: 14;
        flex: 0 0 16.5rem;
        align-self: flex-start;
        width: 16.5rem;
        max-width: 16.5rem;
        max-height: calc(100dvh - var(--topbar-height, 4rem) - 1.5rem);
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        scrollbar-width: thin;
    }

    .fi-sc-tabs.fi-vertical > .fi-tabs.fi-vertical .fi-tabs-item {
        justify-content: flex-start;
        width: 100%;
        white-space: normal;
        text-align: start;
    }

    .fi-sc-tabs.fi-vertical > .fi-sc-tabs-tab.fi-active {
        flex: 1 1 auto;
        min-width: 0;
        margin-inline-start: 0;
    }

    /* The inner table container scrolls; keep toolbar dropdowns outside the outer container visible. */
    .fi-ta-ctn,
    .fi-ta-ctn:not(.fi-ta-ctn-with-header) {
        overflow: visible;
    }

    .fi-ta-content-ctn {
        max-width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
    }

    .fi-fo-file-upload,
    .fi-fo-file-upload .filepond--root,
    .fi-fo-rich-editor,
    .fi-input-wrp {
        max-width: 100%;
    }

    .fi-fo-repeater-items {
        width: 100%;
    }

    .fi-sc-form .fi-sc-actions.fi-sticky .fi-ac {
        z-index: 16;
    }

    .fi-page-content {
        padding-bottom: 4.5rem;
    }

    .fi-modal-window {
        max-height: calc(100dvh - 2rem);
        overflow-y: auto;
    }

    .fi-dropdown-panel,
    .fi-select-dropdown {
        max-height: min(36rem, calc(100dvh - 6rem));
        overflow-y: auto;
    }

    @media (max-width: 63.99rem) {
        .fi-sc-tabs.fi-vertical {
            flex-direction: column;
        }

        .fi-sc-tabs.fi-vertical > .fi-tabs.fi-vertical {
            position: sticky;
            top: var(--topbar-height, 4rem);
            flex: 1 1 auto;
            flex-direction: row;
            width: 100%;
            max-width: 100%;
            max-height: none;
            overflow-x: auto;
            overflow-y: hidden;
        }

        .fi-sc-tabs.fi-vertical > .fi-tabs.fi-vertical .fi-tabs-item {
            flex: 0 0 auto;
            width: auto;
            white-space: nowrap;
        }

        .fi-main {
            padding-inline: 0.85rem;
        }
    }

    .ic-login-back {
        margin-top: 0.55rem;
    }

    .fi-header,
    .fi-header-actions-ctn,
    .fi-ac,
    .fi-fo-field-wrp,
    .fi-sc-component {
        min-width: 0;
        max-width: 100%;
    }

    .fi-header {
        flex-wrap: wrap;
        gap: 0.75rem;
    }

    .fi-header-actions-ctn,
    .fi-ac {
        flex-wrap: wrap;
    }

    .fi-ta-table {
        min-width: 40rem;
    }

    @media (max-width: 47.99rem) {
        .fi-ta-table.fi-ta-table-stacked-on-mobile {
            min-width: 0;
            width: 100%;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-cell:not(.fi-ta-selection-cell) {
            padding-inline: .875rem;
            overflow-wrap: anywhere;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-cell:has(+ .fi-ta-cell) {
            min-width: 0;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile .fi-ta-cell-label {
            display: block;
            padding-top: .5rem;
            font-size: .75rem;
            line-height: 1.25rem;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr:has(> .fi-ta-selection-cell) > .fi-ta-cell:not(.fi-ta-selection-cell) {
            padding-inline-end: 2.75rem;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile .fi-ta-table-stacked-sorting {
            min-width: 0;
            flex-wrap: wrap;
            gap: .5rem;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile .fi-ta-table-stacked-sorting > label {
            min-width: 0;
            max-width: 100%;
            flex: 1 1 9rem;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile .fi-ta-text,
        .fi-ta-table.fi-ta-table-stacked-on-mobile .fi-ta-cell-content {
            max-width: 100%;
            overflow-wrap: anywhere;
        }
    }

    @media (max-width: 79.99rem) {
        .fi-main {
            padding-inline: 1rem;
        }

        .fi-header-heading {
            font-size: 1.45rem;
            line-height: 1.25;
        }
    }

    @media (max-width: 63.99rem) {
        body:has(.ic-login-brand) .fi-simple-layout {
            align-items: stretch;
        }

        .ic-login-brand {
            display: flex;
            width: 100%;
            min-height: 0;
        }

        .ic-login-brand-inner {
            justify-content: flex-end;
            gap: 0.45rem;
            padding: 1.1rem 1.15rem 1.15rem;
        }

        .ic-login-brand-logo {
            height: 2rem;
            max-width: 11.5rem;
        }

        .ic-login-brand h2 {
            max-width: none;
            font-size: 1.45rem;
        }

        .ic-login-lead {
            font-size: 0.92rem;
        }

        .ic-login-points,
        .ic-login-site {
            display: none;
        }

        body:has(.ic-login-brand) .fi-simple-main-ctn {
            display: flex;
            justify-content: center;
            padding: 0.9rem 0.85rem 1.4rem;
        }

        body:has(.ic-login-brand) .fi-simple-main {
            width: min(100%, 28rem);
            padding: 1.25rem 1.1rem 1.2rem;
        }

        body:has(.ic-login-brand) .fi-logo {
            height: 2.35rem !important;
        }
    }

    /* Keep editing controls and long content inside narrow screens. */
    @media (max-width: 63.99rem) {
        .fi-main-ctn,
        .fi-page-header-main-ctn,
        .fi-header > *,
        .fi-grid-col,
        .fi-sc-section,
        .fi-fo-repeater-item,
        .fi-fo-builder-item,
        .fi-fo-field-content-col,
        .fi-input-wrp,
        .fi-input-wrp-content-ctn {
            min-width: 0;
            max-width: 100%;
        }

        .fi-main :is(.fi-sc-text, .fi-header-heading, .fi-header-subheading, .fi-header-description,
            .fi-section-header-description, .fi-fo-field-wrp-helper-text, .fi-fo-field-wrp-error-message,
            .fi-fo-field-label, .fi-breadcrumbs, .fi-in-entry-content, .fi-callout-text),
        .fi-modal-window :is(.fi-sc-text, .fi-modal-heading, .fi-modal-description, .fi-fo-field-wrp-helper-text) {
            max-width: 100%;
            overflow-wrap: anywhere;
        }

        :is(.fi-main, .fi-modal-window) :is(.fi-sc-text, .fi-header-subheading, .fi-header-description,
            .fi-section-header-description, .fi-fo-field-wrp-helper-text, .fi-in-entry-content) code {
            white-space: normal;
            overflow-wrap: anywhere;
        }

        :is(.fi-main, .fi-modal-window) img,
        :is(.fi-main, .fi-modal-window) video {
            max-width: 100%;
        }

        .fi-modal-window {
            width: 100%;
            max-width: calc(100vw - 1rem);
            overflow-x: hidden;
        }

        html body .fi-dropdown-panel {
            max-width: min(14rem, calc(100vw - 1rem)) !important;
            box-sizing: border-box;
        }

        html body .fi-dropdown-panel.fi-width-3xs { max-width: min(var(--container-3xs), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-2xs { max-width: min(var(--container-2xs), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-xs { max-width: min(var(--container-xs), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-sm { max-width: min(var(--container-sm), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-md { max-width: min(var(--container-md), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-lg { max-width: min(var(--container-lg), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-xl { max-width: min(var(--container-xl), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-2xl { max-width: min(var(--container-2xl), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-3xl { max-width: min(var(--container-3xl), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-4xl { max-width: min(var(--container-4xl), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-5xl { max-width: min(var(--container-5xl), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-6xl { max-width: min(var(--container-6xl), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel.fi-width-7xl { max-width: min(var(--container-7xl), calc(100vw - 1rem)) !important; }
        html body .fi-dropdown-panel:is(.fi-width-none, .fi-width-container) { max-width: calc(100vw - 1rem) !important; }
        html body .fi-select-input .fi-dropdown-panel { max-width: min(100%, calc(100vw - 1rem)) !important; }
        html body .fi-sidebar .fi-user-menu .fi-dropdown-panel { max-width: min(max(14rem, 100% - 1.5rem), calc(100vw - 1rem)) !important; }

        .fi-sidebar {
            max-width: calc(100vw - 2.5rem);
        }

        .fi-topbar {
            gap: .5rem;
        }

        .fi-topbar .fi-global-search-ctn {
            min-width: 0;
            flex: 1 1 auto;
        }

        .fi-breadcrumbs ol li {
            min-width: 0;
            max-width: 100%;
            flex-wrap: wrap;
        }

        .fi-sc-tabs > .fi-tabs {
            background-color: var(--ic-ivory);
        }

        .dark .fi-sc-tabs > .fi-tabs {
            background-color: var(--gray-950, #030712);
        }

        .fi-ta-ctn .fi-ta-header-toolbar {
            gap: .75rem;
        }

        .fi-ta-ctn .fi-ta-header-toolbar > * {
            min-width: 0;
            max-width: 100%;
            flex-shrink: 1;
            flex-wrap: wrap;
            gap: .5rem;
        }

        .fi-ta-ctn .fi-ta-header-toolbar :is(.fi-icon-btn) {
            flex-shrink: 0;
            margin: 0;
        }

        .fi-ta-ctn .fi-ta-header-toolbar > div > .fi-dropdown {
            display: flex;
            align-items: center;
            flex: 0 0 auto;
        }

        .fi-ta-pagination {
            flex-wrap: wrap;
            gap: .75rem;
        }

        .fi-fo-rich-editor-toolbar,
        .fi-fo-markdown-editor-toolbar {
            max-width: 100%;
            flex-wrap: wrap;
        }

        .fi-fo-rich-editor table {
            display: block;
            max-width: 100%;
            overflow-x: auto;
        }
    }

    @media (max-width: 47.99rem) {
        html {
            scroll-padding-top: calc(var(--topbar-height, 4rem) + 3.5rem);
            scroll-padding-bottom: calc(7rem + env(safe-area-inset-bottom));
        }

        .fi-main {
            padding-inline: .625rem;
        }

        .fi-page-content {
            padding-bottom: calc(7rem + env(safe-area-inset-bottom));
        }

        .fi-header > *,
        .fi-header-heading-ctn {
            min-width: 0;
        }

        .fi-header-heading {
            font-size: 1.35rem;
            line-height: 1.3;
        }

        .fi-header-actions-ctn {
            width: 100%;
        }

        .fi-btn {
            max-width: 100%;
            white-space: normal;
            text-align: center;
        }

        .fi-section:not(.fi-aside) > .fi-section-header {
            padding: .75rem;
            flex-wrap: wrap;
        }

        .fi-section:not(.fi-aside) > .fi-section-content-ctn > .fi-section-content {
            padding: .75rem;
        }

        .fi-section .fi-section:not(.fi-aside) > .fi-section-header,
        .fi-fo-repeater .fi-section:not(.fi-aside) > .fi-section-header {
            padding: .625rem;
        }

        .fi-section .fi-section:not(.fi-aside) > .fi-section-content-ctn > .fi-section-content,
        .fi-fo-repeater .fi-section:not(.fi-aside) > .fi-section-content-ctn > .fi-section-content {
            padding: .625rem;
        }

        .fi-section-header-text-ctn {
            min-width: 0;
            flex: 1 1 10rem;
        }

        .fi-grid.fi-sc {
            grid-template-columns: minmax(0, 1fr);
        }

        .fi-grid.fi-sc > .fi-grid-col {
            grid-column: 1 / -1;
            grid-row: auto;
        }

        .fi-sc-tabs.fi-contained > .fi-sc-tabs-content > .fi-sc-tabs-tab.fi-active,
        .fi-sc-tabs.fi-contained .fi-sc-tabs-tab.fi-active {
            padding: .75rem;
        }

        .fi-fo-repeater .fi-fo-repeater-item-header {
            padding: .625rem;
            gap: .5rem;
        }

        .fi-fo-repeater .fi-fo-repeater-item-header-label {
            flex: 1 1 auto;
            min-width: 0;
            white-space: normal;
            overflow: visible;
            overflow-wrap: anywhere;
        }

        .fi-fo-repeater .fi-fo-repeater-item-header-end-actions {
            flex-shrink: 0;
            max-width: 100%;
            flex-wrap: wrap;
        }

        .fi-fo-repeater .fi-fo-repeater-item-content {
            padding: .625rem;
        }

        .fi-fo-toggle-buttons.fi-btn-group {
            display: flex;
            flex-wrap: wrap;
            width: 100%;
            max-width: 100%;
        }

        .fi-fo-toggle-buttons.fi-btn-group > .fi-btn {
            flex: 1 1 auto;
            min-width: 0;
            white-space: normal;
        }

        .fi-input-wrp:has(> .fi-input-wrp-prefix:not(.fi-inline) .fi-input-wrp-label) {
            flex-wrap: wrap;
        }

        .fi-input-wrp > .fi-input-wrp-prefix:not(.fi-inline):has(.fi-input-wrp-label) {
            flex: 0 0 100%;
            padding-block: .375rem;
            border-inline-end: 0;
            border-bottom: 1px solid var(--ic-line);
        }

        .fi-input-wrp:has(> .fi-input-wrp-prefix:not(.fi-inline) .fi-input-wrp-label) > .fi-input-wrp-content-ctn {
            flex: 1 1 100%;
        }

        .fi-select-input-value-ctn,
        .fi-select-input-value-label {
            min-width: 0;
            max-width: 100%;
            overflow-wrap: anywhere;
        }

        .fi-fo-field-wrp-label,
        .fi-fo-field-label-col {
            min-width: 0;
            max-width: 100%;
        }

        .fi-fo-field-wrp-label {
            flex-wrap: wrap;
        }

        .fi-fo-file-upload .filepond--root,
        .fi-fo-file-upload .filepond--wrapper,
        .fi-fo-file-upload .fi-fo-file-upload-input-ctn {
            min-width: 0;
            max-width: 100%;
        }

        .fi-fo-key-value {
            max-width: 100%;
            overflow-x: auto;
        }

        .fi-fo-file-upload-input-ctn > input[type="file"] {
            box-sizing: border-box;
            width: 100%;
            max-width: 100%;
            min-width: 0;
        }

        .fi-account-widget-logout-form .fi-icon-btn {
            margin: 0;
        }

        .fi-ta-ctn .fi-ta-header,
        .fi-ta-ctn .fi-ta-header-toolbar {
            padding-inline: .75rem;
        }

        .fi-ta-ctn .fi-ta-header.fi-ta-header-adaptive-actions-position {
            flex-wrap: wrap;
        }

        .fi-ta-ctn .fi-ta-header-toolbar > div:has(> .fi-ta-search-field) {
            flex: 1 1 100%;
            width: 100%;
        }

        .fi-ta-ctn .fi-ta-header-toolbar .fi-ta-search-field {
            flex: 0 0 100%;
            width: 100%;
            min-width: 0;
            max-width: 100%;
            margin-bottom: .5rem;
        }

        .fi-sc-actions.fi-sticky .fi-ac {
            margin-inline: 0;
            width: 100%;
            max-width: calc(100vw - 1.25rem);
            padding: .625rem .75rem calc(.625rem + env(safe-area-inset-bottom));
            gap: .5rem;
        }

        .fi-modal:not(.fi-modal-slide-over):not(.fi-width-screen) > .fi-modal-window-ctn {
            padding: .5rem;
        }

        .fi-modal > .fi-modal-window-ctn > .fi-modal-window .fi-modal-header {
            padding: 1rem 3rem 0 1rem;
        }

        .fi-modal > .fi-modal-window-ctn > .fi-modal-window :is(.fi-modal-content, .fi-modal-footer) {
            padding-inline: 1rem;
        }

        .fi-modal-footer {
            flex-wrap: wrap;
            gap: .5rem;
        }

        .fi-modal-footer .fi-ac {
            flex-wrap: wrap;
        }

        html body .fi-dropdown-panel:has(> .fi-ta-filters, > .fi-ta-col-manager, > .fi-ta-grouping-settings-fields) {
            position: fixed !important;
            inset: auto .75rem calc(.75rem + env(safe-area-inset-bottom)) .75rem !important;
            transform: none !important;
            width: auto !important;
            max-width: none !important;
            max-height: calc(100dvh - var(--topbar-height, 4rem) - 1.5rem - env(safe-area-inset-bottom));
            overflow-x: hidden;
            overflow-y: auto;
            z-index: 60;
        }

        .fi-ta-filters,
        .fi-ta-col-manager {
            padding: 1rem !important;
        }

        .fi-no-notification {
            max-width: 100%;
        }

        .fi-callout {
            max-width: 100%;
        }

        .fi-callout-main,
        .fi-callout-text {
            min-width: 0;
        }
    }

    /* Tablets and smaller laptops: show each record as a two-column card. */
    @media (min-width: 48rem) and (max-width: 79.99rem) {
        .fi-ta-table.fi-ta-table-stacked-on-mobile {
            display: block;
            min-width: 0;
            width: 100%;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > thead,
        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody,
        .fi-ta-table.fi-ta-table-stacked-on-mobile > tfoot {
            display: block;
            white-space: normal;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > thead:not(:has(.fi-ta-table-stacked-header-row)),
        .fi-ta-table.fi-ta-table-stacked-on-mobile > thead > tr:not(.fi-ta-table-stacked-header-row) {
            display: none;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile .fi-ta-table-stacked-header-row {
            display: block;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr:not(.fi-collapsed) {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            position: relative;
            padding: .5rem 2.5rem .5rem 0;
            gap: 0 .5rem;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-selection-cell {
            position: absolute;
            inset-inline-end: 1rem;
            top: .75rem;
            width: auto;
            padding: 0;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-cell:not(.fi-ta-selection-cell) {
            min-width: 0;
            padding: .25rem 1rem;
            overflow-wrap: break-word;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr:not(.fi-ta-group-header-row, .fi-ta-summary-row, .fi-ta-summary-header-row) > .fi-ta-cell:not(.fi-ta-selection-cell) {
            display: block;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-cell > .fi-ta-cell-label {
            display: block;
            padding-top: .25rem;
            font-size: .75rem;
            line-height: 1.25rem;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-cell:nth-child(-n + 2):has(.fi-ta-text),
        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-cell:has(.fi-ta-actions),
        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > :is(.fi-ta-group-header-row, .fi-ta-summary-row, .fi-ta-summary-header-row) > td {
            grid-column: 1 / -1;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile .fi-ta-text {
            white-space: normal;
            overflow-wrap: anywhere;
        }

        .fi-ta-table.fi-ta-table-stacked-on-mobile > tbody > tr > .fi-ta-cell > .fi-ta-actions {
            flex-wrap: wrap;
            justify-content: flex-start;
            gap: .375rem .75rem;
        }

        .fi-ta-table:not(.fi-ta-table-stacked-on-mobile) {
            min-width: 0;
            width: 100%;
        }
    }

    /* Avoid automatic zoom when editing form fields on touch devices. */
    @media (max-width: 47.99rem) and (pointer: coarse) {
        .fi-input,
        .fi-select-input-btn,
        textarea,
        select,
        .fi-prose[contenteditable="true"] {
            font-size: 16px;
        }
    }
</style>
