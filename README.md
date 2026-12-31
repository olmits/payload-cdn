# payload-cms

This document describes what the product is for, how it should work and why it exists as a business. It is the
starting point for a new implementation: the repository contains no code yet.

## The product in short

A platform that runs several independent websites from one public application. The address a visitor opens decides
which site they see. The content of all sites is managed in one separate administration area, built on
[Payload](https://payloadcms.com).

The first site offers tax calculators for sole proprietors (JDG, *jednoosobowa działalność gospodarcza*) in
Poland. A separate invoicing application is planned later.

## Business intention

### The problem

Sole proprietors in Poland have to choose between forms of taxation and understand what they will owe. A wrong
choice costs them money, and errors in a calculation are hard to notice. The rules apply to everyone who runs a
business in Poland, including people who are not fluent in Polish.

### Who it is for

- **Visitors**: sole proprietors in Poland, and people planning to become one. The first site addresses them in
  Polish and Ukrainian.
- **Administrator**: the owner, who runs all sites alone.

### What it offers them

- Simple tools that help compare forms of taxation.
- Results they can check: each one states its tax year, and the rates behind it come from official sources.
- Privacy: the income and tax details they enter never leave their browser.
- Their own language, on every page.

### How it reaches people and earns money

- **Search engines** are the main source of visitors. Pages therefore have to be fast, useful and easy to index.
- **Affiliate links** are the expected source of income. They are always labelled, never change a result and are
  never presented as a neutral ranking. Visitors return to a calculator only if they trust it.
- **More sites** can be added at little extra cost, because they share one application and one administration area.
- **Invoicing** is a later product for a similar audience. It can reuse the tax rules.

### What limits it

One person develops, runs and pays for everything. So:

- Every feature must give a visitor something useful. Platform work waits until a site needs it.
- Fewer moving parts are better than more.
- Features must not cause AI costs while running.

## How it should work

### For visitors

1. A visitor opens a site's address, such as `example.pl`, and is redirected to its default language, such as
   `example.pl/pl`. Every page address starts with a language.
2. They see that site's start page and can switch between the languages the page is available in.
3. They open a calculator, enter their figures and see the result at once. It shows the tax year it applies to and
   a notice that it is not tax advice.

Rules:

- A site never shows content or drafts of another site.
- An address that belongs to no site returns "not found" and reveals nothing about existing sites.
- If a page isn't translated into a language, that language isn't offered. Text from another language is never
  shown in its place.
- Public sites keep working while the administration area is down.

### For the administrator

1. They sign in to the administration area, which has its own address and can't be reached through a public site.
2. They add a site with a name, one or more addresses, its languages and a default language. This needs no new
   release.
3. They write the site's start page in each language, save drafts and publish when ready. Visitors see the change
   within a minute.
4. A new site can be opened by anyone who has the address, but asks search engines to ignore it. When it is ready,
   the administrator marks it as launched.

Rules:

- There is one role, the administrator, who manages users and all sites.
- An address can belong to only one site.
- A page can be published only when its text in the site's default language is complete.
- Sign-ins and changes are recorded with a user ID and no other personal data.
- A stranger must never be able to create the first administrator account.

### Main concepts

| Concept | Meaning |
|---|---|
| Site | An independent public website with a name, addresses, languages, a default language and a launch status |
| Start page | The home page of one site: a title, a description and body text per language, as a draft or published |
| Calculator | A tool on a site that turns a visitor's figures into a result, using versioned tax rules |
| Tax rule | A rate, threshold or limit with the date it takes effect and its official source |
| Administrator | A person who signs in and manages users and all sites |
| Audit record | Who did what, and when |

## Principles to keep

**Correct calculations**

- Tax rates, thresholds and limits live in code, not in the CMS. Each has an effective date and an official source.
- Formulas are tested before they are written, and don't depend on any framework.
- Money is never calculated with floating-point numbers.

**Privacy**

- What visitors enter into a calculator stays in the browser. It never reaches analytics or logs.
- Personal data is collected only when necessary, with a documented GDPR legal basis.

**Security**

- Public sites and the administration area are separate applications on separate hosts. The public one can read
  site content but can't change anything or see administrator accounts.
- Access is denied unless it is explicitly allowed.
- Invoicing will be a separate application with its own database.

**Quality for every visitor**

- Public pages meet WCAG 2.2 AA.
- Polish, Ukrainian, English, Spanish and German are supported. Each site chooses which of them it offers, and
  every feature ships in all languages of its site.
- Main content appears within 2.5 seconds, and the layout doesn't jump.

## Scope

| Stage | Contents |
|---|---|
| First | One site for sole proprietors in Poland, in Polish and Ukrainian, with its first tax calculator |
| Later | More calculators, articles, affiliate links, analytics, more sites, invoicing |
| Not planned yet | Visitor accounts, editors limited to certain sites, contact forms |

Before the first public release, the platform also needs multi-factor sign-in or an equivalent protection for the
administration area, limits on sign-in attempts, encryption, tested backups and a plan for security incidents.

## Open questions

- Which calculator comes first, and which forms of taxation does it compare?
- Which domain and brand does the first site use?
- Which affiliate partners fit the audience?
- How is success measured, for example by visitors, completed calculations or affiliate income?
- Where will the platform be hosted?
- Which sites follow the first one?

## Earlier implementation

A first version existed before this reset: sites, start pages, the administration area and automated checks, but no
calculator. Its code, specification and technical decisions are in the Git history at commit `7d87f75`, on the
branch `001-project-skeleton`.
