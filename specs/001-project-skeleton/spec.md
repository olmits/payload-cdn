# Feature Specification: Project Skeleton

**Feature Branch**: `001-project-skeleton`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "initiate the skeleton of the project, no specific feature required"

## Clarifications

### Session 2026-12-27

- Q: Who will sign in to the administration area in this first version: only you, or also editors who are
  limited to certain sites? → A: Only administrators, who manage all sites. No editor role yet.
- Q: How should another site be added later: by changing the code and releasing a new version, or by
  filling in a form in the administration area? → A: In the administration area. An administrator can add
  a site, its addresses and its languages without a release.
- Q: What should the web addresses of a site's language versions look like? → A: Every language has a
  prefix, such as `example.pl/pl/` and `example.pl/uk/`. The bare address redirects to the default
  language.
- Q: What should the public see at a new site's address before you decide it's ready to launch? → A: The
  site is reachable by anyone with the address but hidden from search engines, until an administrator
  marks it as launched.
- Q: Should the public sites and the administration area run as one application? → A: No. They are separate
  applications, deployed as separate instances on different hosts.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run the platform from a clean checkout (Priority: P1)

The developer checks out the repository, follows the README and gets a running platform. Opening the
first site's local address shows a simple start page in that site's languages. This proves that every
part is connected, and gives the first real feature a place to go.

**Why this priority**: Nothing else can be built or checked until the platform runs.

**Independent Test**: Follow the README on a machine that has only the listed prerequisites, then open
the first site's local address.

**Acceptance Scenarios**:

1. **Given** a clean checkout and the listed prerequisites, **When** the developer follows the README,
   **Then** the platform starts without any undocumented step.
2. **Given** a running platform with sample content, **When** someone opens the first site's address,
   **Then** they are redirected to the default language's address and see the start page there.
3. **Given** the start page, **When** the visitor switches language, **Then** the same page appears in
   the chosen language, with no text left in the previous one.
4. **Given** a running platform, **When** a request arrives for an address that belongs to no site,
   **Then** the response is "not found" and reveals nothing about existing sites.

---

### User Story 2 - Get told when a change breaks a rule (Priority: P2)

The developer proposes a change, and automated checks report whether it meets the constitution's quality
gates. A change that breaks a gate is reported as failed, with the reason.

**Why this priority**: There is no second reviewer. Checks are cheapest to add while there is almost no
code to correct.

**Independent Test**: Propose one compliant change and a series of changes that each break one gate, then
compare the results.

**Acceptance Scenarios**:

1. **Given** a compliant change, **When** it is proposed, **Then** every quality gate runs and passes.
2. **Given** a change that crosses a forbidden layer boundary, **When** the checks run, **Then** they
   fail and name the offending dependency.
3. **Given** a change that lets one site read another site's content, **When** the checks run, **Then**
   the isolation tests fail.
4. **Given** the developer's own machine, **When** they run the documented check command, **Then** type,
   lint, boundary, test and build results match those from the automated run.

---

### User Story 3 - Manage sites and their start pages (Priority: P3)

An administrator signs in to the administration area, adds a site or changes a site's start page, and
publishes it. Visitors see the change on that site only, and never see drafts.

**Why this priority**: It proves the content path and tenant isolation end to end. The platform can
already run on sample content without it.

**Independent Test**: With two sites set up in a test environment, edit and publish one start page, then
view both sites.

**Acceptance Scenarios**:

1. **Given** a signed-in administrator, **When** they publish a change to a site's start page, **Then**
   visitors to that site see it.
2. **Given** an unpublished draft, **When** a visitor opens the page, **Then** they see the last
   published version.
3. **Given** two sites, **When** one start page changes, **Then** the other site is unaffected.
4. **Given** someone who is not signed in, **When** they try to view or change content through the
   administration area, **Then** access is refused.
5. **Given** a public site's address, **When** someone tries to open the administration area there,
   **Then** the response is "not found".
6. **Given** a signed-in administrator, **When** they add a site with an address, its languages and a
   published start page, **Then** that address shows the new site without a new release.
7. **Given** an existing site, **When** an administrator tries to give its address to another site,
   **Then** the change is refused with a clear message.
8. **Given** a site that is not launched, **When** an administrator marks it as launched, **Then** its pages
   stop asking search engines not to index them.

### Edge Cases

- A site has no published start page: visitors get a "not found" page in the site's language, not a
  technical error.
- A start page is missing a translation: that language is not offered for the page and its address returns
  "not found". Text from another language is not substituted.
- An address uses a language prefix the site does not offer, or has no prefix and is not the bare address:
  visitors get "not found".
- The administration area is unavailable: public sites are not affected.
- The content store is unavailable: visitors see a generic error page with no technical details.
- A required setting is missing or invalid: the platform refuses to start and names the setting, without
  printing any secret value.
- An administrator enters the administration area's own address, or a malformed address, for a site: the
  change is refused with a clear message.
- A language is removed from a site: its pages in that language return "not found", and the text is kept in
  case the language is added again.
- The site address arrives with different letter case or a port number: it resolves to the same site.

## Requirements *(mandatory)*

### Functional Requirements

**Foundation**

- **FR-001**: The repository MUST follow the layered structure and dependency rules in Principle IV of the
  constitution.
- **FR-002**: The skeleton MUST contain only the parts its own scenarios need. Empty or placeholder
  packages MUST NOT be created.
- **FR-003**: The README MUST list the prerequisites and every step needed to run the platform and its
  checks locally.
- **FR-004**: The project MUST provide sample content for the first site, so that a new checkout shows a
  working start page.
- **FR-005**: The platform MUST validate its settings at startup and stop with a clear message when one is
  missing or invalid.

**Sites and content**

- **FR-006**: The platform MUST choose the site from the requested address, using only the addresses that
  administrators have registered.
- **FR-007**: Requests for unknown addresses MUST return "not found".
- **FR-008**: Each site MUST declare at least one language and a default language, chosen from the
  constitution's first-class languages.
- **FR-009**: Each site MUST have a start page with a title, a short description and body text in each of
  its languages.
- **FR-010**: Visitors MUST be able to switch between a page's available languages.
- **FR-026**: Every public page address MUST start with a language prefix, including pages in the default
  language. A site's bare address MUST redirect to its default language, and the redirect MUST follow a
  later change of default language.
- **FR-011**: Visitors MUST only receive published content that belongs to the requested site.
- **FR-012**: Public pages MUST provide a title, description, canonical address and links to their other
  language versions.
- **FR-013**: Each site MUST have a launch status, "not launched" by default, that administrators can change
  in either direction. A site that is not launched MUST be reachable at its address, and all its pages MUST
  tell search engines not to index them. A launched site MUST allow indexing.

**Administration**

- **FR-014**: The administration area MUST be available only at its own dedicated address and only to
  signed-in users.
- **FR-027**: The public sites and the administration area MUST run as separate applications. Public sites
  MUST keep working while the administration area is unavailable, and MUST NOT be able to change content or
  read administrator accounts.
- **FR-015**: The platform MUST have a single administration role, the administrator, who manages users and
  all sites. Anyone else MUST be refused.
- **FR-016**: Administrators MUST be able to save drafts and publish start pages.
- **FR-024**: Administrators MUST be able to add and change sites, including their names, addresses,
  languages and default language, without a release.
- **FR-025**: The platform MUST refuse a site address that is malformed, already used by another site, or
  the same as the administration area's address.
- **FR-017**: Repeated failed sign-in attempts MUST be limited.
- **FR-018**: Sign-ins, account and permission changes, and administrative actions MUST be recorded,
  with no personal data beyond a user ID.

**Quality and security**

- **FR-019**: Every quality gate in the constitution MUST run automatically on each proposed change, and
  a failed gate MUST mark the change as failed.
- **FR-020**: Automated tests MUST cover site isolation, draft visibility, unknown addresses and
  refusal of administration access to anyone not signed in.
- **FR-021**: Dependency updates MUST be proposed automatically.
- **FR-022**: The browser protections in Principle X of the constitution MUST be active from the first
  version. Those that need a secure connection apply outside local development.
- **FR-023**: Secrets MUST stay out of the repository. An example settings file MUST list every setting
  without real values.

### Key Entities

- **Site (tenant)**: An independent public website, with a name, unique addresses, offered languages, a
  default language and a launch status.
- **Start page**: A site's home page. It belongs to exactly one site, has text per language and is either
  a draft or published.
- **Administrator**: A person who signs in to the administration area and manages users and all sites.
- **Audit record**: An entry stating which user ID did what, and when.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A developer with the prerequisites installed goes from a clean checkout to a visible start
  page in under 15 minutes, using only the README.
- **SC-002**: For each quality gate, a deliberately non-compliant change is reported as failed.
- **SC-003**: In automated tests with two sites, no request returns the other site's content or a draft.
- **SC-004**: The start page has no known WCAG 2.2 AA failures in an automated audit and a manual
  keyboard check, in every language offered.
- **SC-005**: In a lab test with a mobile profile, the start page's main content appears within 2.5
  seconds and the layout shift score is at most 0.1.
- **SC-006**: A published change to a start page, or a saved change to a site's settings, is visible to visitors within 1 minute.
- **SC-007**: Every part of the repository is used by at least one scenario in this specification.

## Assumptions

- **Exception to Principle I**: The skeleton gives the public nothing useful yet, which departs from "Every
  feature MUST deliver something a visitor can use". It was requested explicitly. The plan must record the
  exception, including the rejected alternative of building the skeleton together with the first
  calculator.
- **First site**: The JDG tax calculator site is the only real site. It offers Polish (default) and
  Ukrainian. The second site exists only as test data.
- **No public release**: The skeleton runs locally and in automated checks. Hosting, domains and public
  launch are out of scope.
- **Before any public release**: The constitution also requires multi-factor sign-in or an identity-aware
  proxy, encryption at rest, tested backups, secret rotation and an incident response procedure. They
  depend on the hosting choice, so they are deferred and block the first release.
- **New site addresses**: Adding a site makes the platform answer at its address. Pointing the domain there
  and securing the connection remain hosting tasks.
- **Out of scope**: Editor roles and per-site permissions, calculators, invoicing, articles, analytics,
  affiliate links, visitor accounts, contact forms and final visual design.
- **Personal data**: The skeleton collects none from visitors. Administration accounts hold only what
  sign-in needs.
