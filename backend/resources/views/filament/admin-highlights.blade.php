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

    .ic-login-back {
        margin-top: 0.55rem;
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
</style>
