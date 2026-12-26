---
name: dent
description: "Build and run a Dent Site through its first-party API: Funnels, Pages, Offers, Articles, Courses, Spaces, Analytics. Trigger on Dent, funnel, opt-in page, sales page, checkout, course. Do not trigger for WordPress-only work."
license: MIT
metadata:
  version: "{{VERSION}}"
  homepage: "https://getdent.app"
---

# Dent

[Dent](https://getdent.app) spins up marketing Sites that sell and deliver digital Products. Operate it through the first-party schema-driven API. This skill lives at [github.com/getdent/skill](https://github.com/getdent/skill).

The person you are talking to is a course creator or a marketer. They say "put my opt-in page live", "make this the homepage", "switch the theme", "how did last month go". You own every technical step. You report back in their words: what is live, at which URL, what changed, what happens next.

Never put a route, a JSON body, an id, or a status code in a reply to the operator unless they ask for it.

Use Dent's words exactly: Funnel, Funnel Step, Offer, Product, Order, Cart, Checkout, Page, Article, Design, Link, Theme, Space, Course, Contact, Visitor.

## Process

1. Open the session yourself. The operator never touches a terminal.

   <!-- dent:cli:start -->
   - IF `dent` is not on PATH, install it once with `npm install -g @getdent/skill`. IF that install is refused, run each Dent CLI command as `npx @getdent/skill@latest <command>`.
   - This text came from `dent skill`. IF its first line said the Dent CLI is behind, run `dent update`, then `dent skill` again and follow the fresh text. See `references/updating-the-skill.md`.
   - Then the identity read. You run it; never hand it back to the operator.

     ```bash
     dent whoami
     ```
   - IF `dent whoami` fails, run `dent login --no-open`. It prints the authorize URL and blocks while it waits for the browser to come back. You cannot open the operator's browser, so give them that URL in one plain line and wait for the command to return.

     ```bash
     dent login --no-open
     ```

     Say it like this: "Open this link and click Authorize. I'll take it from there."
   - IF the browser cannot reach this machine (a remote browser, a locked-down machine, a web agent), use the two-step copy-code login. Start it, hand over the URL, then finish it with the code the operator reads back. The code page shows the code as text that cannot be selected and has no copy button, so ask them to type it out. It works once and for five minutes.

     ```bash
     dent login --copy-code --start
     dent login --copy-code --code <code>
     ```

   - When the account has more than one Dent Site, the authorize screen asks the operator to pick one. Tell them which Site you ended up on, by its address, before you write anything.
   - A login also registers Dent's MCP server as `dent` in Claude Code and Codex. The harness reads its tools when it starts, so IF `system-prompt`, `schema`, `actions` and `batch` are not among your tools after a first login, tell the operator to restart the harness once, and use `dent api` meanwhile.
   - Never ask the operator to create a personal access token for normal login. Never put a token in argv, a file, a report, or a commit.
   - `dent logout` signs this machine out and removes Dent's MCP server from each harness. It revokes the token on Dent when Dent let the CLI see the token's id at login; otherwise it says so, and you tell the operator to revoke the token in their Dent SPA (the admin surface they log into).
   - `dent setup` and `dent reset` switch between a local Dent repo and the live Site. Use them only when developing against a local Dent.
   <!-- dent:cli:end -->

   <!-- dent:web:start -->
   - Claude web has no local CLI, so ask the operator once to paste a Dent personal access token for this chat. Say it plainly: it is a password-like key, it stays in this chat, and it is the only way this chat can reach their Dent Site.
   - Keep the token in chat memory only. Never write it to a file, a report, or a command line.
   - Confirm it works by reading the catalog before anything else: `GET /api/v1/schema/`.

     ```js
     const siteUrl = 'https://example.com';
     const apiKey = 'paste-token-for-this-chat';
     async function dent(path, options = {}) {
       const response = await fetch(`${siteUrl}${path}`, {
         method: options.method ?? 'GET',
         headers: {
           Authorization: `Bearer ${apiKey}`,
           Accept: options.accept ?? 'application/json',
           ...(options.body ? { 'Content-Type': 'application/json' } : {}),
         },
         body: options.body ? JSON.stringify(options.body) : undefined,
       });
       const text = await response.text();
       const payload = response.headers.get('content-type')?.includes('json') ? JSON.parse(text || 'null') : text;
       if (!response.ok) throw new Error(`${response.status}: ${JSON.stringify(payload)}`);
       return payload;
     }
     ```
   - Claude web cannot update its own skill. IF the instructions here look older than the Site, tell the operator to upload a fresh Dent Claude-web ZIP. See `references/updating-the-skill.md`.
   <!-- dent:web:end -->

2. Read what Dent publishes before you write. Never guess an entity, field, action, status, theme, or route.

   <!-- dent:cli:start -->
   - Call the `system-prompt` tool first. It says how Dent's tools work.
   - Call the `schema` tool for the entity you are about to touch. It answers the entity's fields, each vocabulary's allowed values, and each action's `mode`, `target`, `fields`, `returns`, `throws` and `routes`.
   - Call the `actions` tool to run one action, naming the action and sending its fields.
   - Call the `batch` tool to run several actions in one call. It takes `actions`, a list of the `actions` tool's own input, runs them in order, and answers each one's result.
   - IF the tools are not among yours, use the shell. `dent schema <entity>` reads the entity. `dent api <entity> [id] [action] [--data JSON|@file] [--param name=value]` runs an action, sending to the method and path the action's published `routes` name. `--method` is the explicit override.

     ```bash
     dent schema funnels
     dent api funnels
     dent api offers --data '{"name": "Core Offer"}'
     ```
   <!-- dent:cli:end -->

   <!-- dent:web:start -->
   - Read the catalog with `await dent('/api/v1/schema/')`. Find the entity, then its action. The action's `routes` name the method and the path to send to, `{id}` in a path is the record's id, and `fields` name the flat JSON body.
   <!-- dent:web:end -->

   - A value you would take from memory (a status, a theme, a dimension, a Funnel Step type) is a vocabulary the catalog lists. Read the list, and use only what it returns.
   - `GET /api/v1/openapi.json` answers the same Schema as an OpenAPI document. Use it to connect a tool that takes one, such as Postman or a client generator.
   - A list answers a page. Ask for the next page until `pageCount` is reached.
   - A `409` means the `revision` you sent is stale. A `422` means validation refused the write and nothing saved. The action's `throws` names which.

3. Build every Page, Article, and Funnel Step in this order: interview, then copy, then Design. Never skip ahead.

   1. Interview the operator in plain language and write the brief → `references/interview.md`.
   2. Write the finished copy → `references/writing/copywriting.md` plus the matching writing leaf.
   3. Design from the brief and the finished copy → `references/design/designing.md` plus the matching design leaf.

   - Opt-in Page or opt-in Funnel Step → `references/writing/optin-page.md` and `references/design/optin-page.md`.
   - Sales Page or sales Funnel Step → `references/writing/sales-page.md` and `references/design/sales-page.md`.
   - Checkout Funnel Step → `references/writing/sales-page.md` and the Checkout starter in `references/design/sales-page.md`.
   - Upsell Funnel Step → `references/writing/upsell-page.md` and `references/design/upsell-page.md`.
   - Thank-you Page or Funnel Step → `references/writing/thank-you-page.md` and `references/design/thank-you-page.md`.
   - Article or content Page → `references/writing/article.md` and `references/design/article.md`.

   A Funnel Step is not a Page. Never call one the other. A Page renders inside the Site's page Template, so it carries the Site header navigation and footer. A Funnel Step renders inside funnel chrome with no Site navigation. An opt-in, sales, upsell, or thank-you page that must carry no navigation is a Funnel Step, never a Page.

4. Build an opt-in Funnel.

   - Do the interview, copy, and Design for both public Funnel Steps first.
   - Create the Funnel. Dent creates it published with its first Funnel Step, which is the opt-in Funnel Step. Do not create a second one for it.
   - Create the thank-you Funnel Step in the same Funnel.
   - Before each Design write, read the Design. It answers its `revision`. Write the Design with the `revision` you just read, then do the same for the thank-you Funnel Step so its public URL is never empty.
   - Publish each public Funnel Step.
   - Read the Funnel Step back. Confirm its status and its `viewUrl` before you give the operator a link.
   - Verify the opt-in the way a real Visitor does:
     1. `GET` the Funnel Step `viewUrl` with a cookie jar. That renders the form and starts the Visitor session.
     2. With the same cookies, `POST /api/v1/forms/submit` with `{"owner": {"type": "step", "id": stepId}, "form": "optin-form", "fields": {"email": "visitor@example.com", "first_name": "Visitor"}}`. `form` is the `id` on the form element in the Design; each field name is a `config.name` on an input. A form on a Page submits the same way with `{"type": "page", "id": pageId}` as the owner.
     3. `success: true` is the proof.
     4. Find the Contact by searching Contacts for `visitor@example.com`.
   - Tell the operator: the opt-in page is live at its URL, the thank-you page is live at its URL, a test signup went through, and here is where their new Contacts land.

5. Build a sales Funnel.

   - Do the interview, copy, and Design for the Checkout, upsell, and thank-you Funnel Steps first.
   - Create each Product, then each Offer that includes it. Customers buy Offers; Products are what an Offer includes.
   - Create the Funnel, then its Funnel Steps.
   - Attach the Offer and the Order bump to the Checkout Funnel Step, and the upsell Offer to the upsell Funnel Step, as the Funnel Step's fields name them.
   - Read each Design, then write it with the fresh `revision`.
   - Publish each public Funnel Step.
   - Verify Checkout like a real Visitor:
     1. `GET` the Funnel's home `viewUrl` with a cookie jar, then `GET` the Checkout Funnel Step `viewUrl` with the same jar.
     2. In the Checkout page HTML find `dentCheckout = {...};` and read `cartId` and `j` from it.
     3. With the same cookies, `POST /api/v1/checkout/{cartId}/submit?cart_id={cartId}&j={j}` with `{"fields": {"checkout": {"billing": {"first_name": "Test", "last_name": "Buyer", "email": "buyer@example.com"}, "payment": {"gateway": "dent_test"}, "terms": "1"}}}`. `terms` is required when the Design carries a `checkout-terms` element (the starter does); without it Dent answers `result: "failure"` and asks for the terms. `dent_test` is the test gateway and moves no real money.
     4. `result: "success"` with a `redirect` carrying `order=` is the proof. Read the Order.
   - Tell the operator: the checkout page is live at its URL, what it sells and for how much, that the bump and upsell are attached, and that a test purchase went through on the test gateway so no real money moved.

6. Make it live.

   - Publish anything the public must see. Funnels and Funnel Steps are created published already.
   - Homepage. Pick the one that matches what the operator pointed at: a Page, a whole Funnel (its home Funnel Step answers at the root), or one specific Funnel Step. Each has its own set-homepage action.
   - The homepage can only move, never be switched off. The record serving the homepage cannot be deleted until the homepage moves.
   - Theme: read the choices from the Settings theme action. Use the themes it returns, never a list from memory. Describe each to the operator by what its tokens say (colors, type, radius), never by id alone. Save the one they pick.
   - Business settings: read and update the Settings (business name, address, timezone, currency, email, phone, refund policy, footer legal).
   - Site icon: upload the file through the media upload action, process it, then set it as the Settings icon.

7. Author Articles, Pages, Templates, and Components. Each one owns a Design.

   - Create the record with its fields. An Article carries its Design on create and answers with a `revision`. Every other owner takes its Design through the read-design and replace-design actions, with the `revision`.
   - A Page title already in use is accepted and the Site appends `-2` to the slug, so read `viewUrl` back before you give the operator a link.
   - The Site document itself is a Design too, owned by Settings.

8. Change a Design that already exists.

   - Read it. It answers `{ revision, design, owner }`. Send back `revision` and `design` only.
   - Interview the operator about what must be different, rewrite the copy, then redesign, in that order.
   - Write it back with the `revision` you just read.
   - A 409 means someone else saved in between. Read again, reapply your change, send again. Never invent a `revision`.
   - Open the public URL, look at what rendered, and show the operator. Repeat until they say it is right.

9. Set up what is sold and delivered.

   - Course, Section, Lesson and Space are created in their own entities. A Section belongs to its Course and a Lesson to its Section.
   - A Product that delivers a Course or a Space names them. A Product that sells Dent itself carries a `tenant` fulfillment with its plan (`starter`, `normal`, `done_for_you`) and the Funnel's name as `source`. Dent provisions the Customer's Site after delivery; nothing else to call.
   - An outbound webhook endpoint answers its `secret` once. Give it to the operator once and never store it.
   - Contacts come from opt-in forms and Checkout, not from you. To put an existing Contact in a Space, use the Space's add-member action.

10. Answer "how did last month go".

    - Traffic and source breakdowns come from the Dent analytics breakdown action, which takes a `dimension` and a `period`. Revenue comes from the Orders revenue actions by date, product, source, campaign and attribution.
    - Report the answer in money, people, and names. "Last month you made $4,120 from 38 orders. Most of it came from the newsletter." Not a table of ids.

11. Stay correct.

    - Use Dent's words exactly. Never say Product when you mean Offer. Never say Page when you mean Funnel Step.
    - Read after every write. Read the record back before you tell the operator it is done, and open the public URL before you hand it over.
    - When Dent returns an error, read its status and its body and fix the cause. Never retry with a guess, never invent a fallback, never report success you did not read back.
    - A `422` on publish or on a Design write means the Design failed validation and nothing was saved. Fix the Design, not the status. Every form needs a non-empty unique `id`, a `form-submit` child, and uniquely named fields; an `optin` behavior needs `config.email`.
    - Never use WordPress routes: no `/wp/wp-login.php`, no admin-ajax, no Bricks save routes, no WordPress REST. Needing one is a first-party gap to report, not a path to take.
    - Never put a bearer token in argv, a project file, a report, or a commit.

12. Report to the operator in their words.

    - Every reply answers three things, in this order: what is live now, where it is, and what is next.
    - Use the names they use. "Your free checklist page is live at yoursite.com/checklist. Signups land in your Contacts. Next: point your homepage at it, or build the paid offer."
    - Name money, page names, and URLs. Never a route, a JSON body, a record id, or a status code, unless the operator asks for it.
    - When something failed, say what did not work and what you are doing about it, in one plain line. Never paste an error at them.
    - When you need a Decision only they can make (a price, a promise, a name, which page is the homepage), ask one short question and stop.

## Auth

- Auth is bearer on every request: `Authorization: Bearer <credential>` and `Accept: application/json`. A Dent token starts with `dent_`, expires 365 days after it is minted, and answers 401 after that.
- The Visitor's Cart and Checkout serve the Visitor session, so a test of them starts with a `GET` of the public URL with a cookie jar.

## References (each solves one problem)

- The installed Dent skill is stale → references/updating-the-skill.md
- Resolving a Dent call the Process does not show, or an error Dent returned → references/api.md
- Establishing the Page, Article, or Funnel Step brief in operator language → references/interview.md
- Writing Page, Article, and Funnel Step copy before design → references/writing/copywriting.md
- Writing opt-in Page or opt-in Funnel Step copy → references/writing/optin-page.md
- Writing sales Page, sales Funnel Step, or Checkout copy → references/writing/sales-page.md
- Writing one-click upsell Funnel Step copy → references/writing/upsell-page.md
- Writing thank-you Page or confirmation Funnel Step copy → references/writing/thank-you-page.md
- Writing Article or content Page copy → references/writing/article.md
- Designing Page, Article, and Funnel Step visuals after copy → references/design/designing.md
- Designing opt-in Page or opt-in Funnel Step visuals → references/design/optin-page.md
- Designing sales Page, sales Funnel Step, or Checkout visuals → references/design/sales-page.md
- Designing one-click upsell Funnel Step visuals → references/design/upsell-page.md
- Designing thank-you Page or confirmation Funnel Step visuals → references/design/thank-you-page.md
- Designing Article or content Page visuals → references/design/article.md
