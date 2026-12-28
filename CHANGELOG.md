# Changelog

What changes for whoever uses Cronum Work, version by version. Versions follow
[semantic versioning](https://semver.org/); while in `0.x`, a minor version may change an
interface and a patch never does. Each module keeps its own version (`/<module>/version`).

A change that only moves modules is listed under **Unreleased** (one line per module whose version
changed): it ships as soon as it is merged, and Work's next release of its own takes
those lines under its number.

## Unreleased

## 0.172.4 — 2026-12-28

- **Copies of the data are lighter:** downloading one's own data or the whole install's no longer holds every row in memory (a million rows took 2.5 GB, now some 160 MB) nor makes everybody else wait while it is made, and the files are smaller. A copy made before still comes in, and a Work before this one reads the new ones.
- **suite-core 0.364.0** (was 0.359.1): the above. 0.360.0 to 0.363.0 are about groups and a plan catalog Work doesn't use.

## 0.172.3 — 2026-12-18

- **Nothing slides a module's views sideways:** on a phone, a script that centred something near the edge (a test driver's click does) slid every view sideways by 42 px, with no way back but reloading. Nothing a person does by touch, wheel or keyboard did it, and nothing on screen changes.
- **suite-core 0.359.1** (was 0.358.1): the above. 0.359.0 only adds keys to a plan catalog Work doesn't use.

## 0.172.2 — 2026-12-14

- **Cronum Work's icon at /favicon.ico:** browsers, bookmarks and the AI assistants' connector directories that ask for /favicon.ico now get the icon (it answered 404).

## 0.172.1 — 2026-12-14

- **Claude's steps name what Claude shows:** in Settings › Your AI and on the first start, open Plugins, search for Cronum Work and open it, then Add, sign in and Allow access (it said Customize › Connectors and Connect).
- **suite-core 0.358.1** (was 0.358.0): the above.

## 0.172.0 — 2026-12-14

- **Connect Claude from its connectors directory:** in Settings › Your AI and on the first start, Claude's steps now open Cronum Work in Claude's connectors directory (search for it and choose Connect), with a button to the listing and nothing to paste. A self-hosted Work keeps the steps that add its address by hand.
- **suite-core 0.358.0** (was 0.357.0): the above.
- **Tasks 1.195.2** (was 1.195.1): the To Do import writes links and lists in notes as plain text, and the import screens say where the lists are once done.

## 0.171.1 — 2026-12-07

- **suite-core** at its latest main (still 0.357.0): only its contributor agreement check changed; nothing changes for whoever uses Work.

## 0.171.0 — 2026-12-07

- **Tasks 1.195.1** (was 1.195.0): importers read zip names from Windows, trashed tasks and plain staples, with smaller fixes.
- **Notes 0.138.5** (was 0.138.1): imports read zip names as Windows writes them; a folder's files and refs keep their names; Bear's size comments, underline and untitled notes come over; an import brought again counts and brings only what is new.
- **Next 0.119.3** and **Projects 0.148.2**: no change for whoever uses Work (the contributor agreement check).
- The image runs Node 24.23.0 (was 24.22.3).

## 0.170.0 — 2026-12-04

- **The first administrator's email counts as confirmed**, so a forgotten password can be reset by email; an install whose administrator was made before is put right once at the next start.
- **An address only typed into a profile reserves nothing and receives nothing:** it neither blocks someone who confirms it nor gets offers by email; a sign-in through a provider links to an account here only through a confirmed address.
- **Administrators:** making someone an administrator, or an import that would make one, asks the acting administrator to confirm again. An administrator changes their own email and password in Settings.
- **Brakes:** wrong codes while turning on two-step sign-in count like sign-in ones, and a setup left halfway expires; asking for a reset link answers at once whether or not the account exists.
- **suite-core 0.357.0** (was 0.356.0): the above, and account-deletion links that last until the server restarts.
- **Projects 0.148.2** (was 0.148.1): a place offered by email reaches only an account that confirmed the address; the import matches teammates by name.
- **Next 0.119.3** (was 0.119.2): a project order is checked against the projects it places.
- **Tasks and Notes** move to their latest main: suite-core 0.355.2 in their own tests and docs that say what the code does.

## 0.169.1 — 2026-12-04

- **Self-hosting: building the image from a clone without suite-core and the modules stops**, with
  the `git submodule update --init …` command that checks them out, instead of making an image that
  can't start and that Compose would keep using.
- **Self-hosting guide:** signing in with your own OpenID Connect provider step by step
  (`ADMIN_EMAIL`, a verified email, what `SIGNUP` means there); running without Docker (`HOST`,
  `PORT`, `DATA_DIR`); and the settings `.env.example` lacked, among them `SOURCE_URL` for a changed
  copy's source link (AGPL section 13), the legal pages and `MICROSOFT_CLIENT_ID`. An empty
  `SECURITY_CONTACT` is `ADMIN_EMAIL`'s address, or no `security.txt`; the first administrator's
  password is printed once but stays valid until changed; `/admin` has no Data section in Work.
- **Notes 0.138.1** (was 0.138.0): Notion import: a flat export's database rows come once (0.138.1)
- **Projects 0.148.1** (was 0.148.0): Import: TeamGantt's project row names the project, and what doesn't come over names its columns (0.148.1)

## 0.169.0 — 2026-12-04

- **ChatGPT from its plugin directory.** Cronum Work is listed there now, so Settings › Your AI and
  the first start give ChatGPT's steps as the listing's: open Plugins, search for Cronum Work and
  choose Install plugin, with an "Open in ChatGPT" button to the listing; then Connect Cronum Work,
  sign in, and type @ in a chat. No address to paste and no custom connector. An install of one's
  own, at another address, keeps the steps that add it by hand. Claude and the coding agents
  change nothing.
- **suite-core 0.356.0** (was 0.355.2): the above.
- **Notes 0.138.0** (was 0.137.1): Import from Notion and from folders of Markdown
- **Projects 0.148.0** (was 0.147.0): Import: a spreadsheet (Excel or CSV) with its columns chosen (0.148.0)

## 0.168.2 — 2026-12-04

- **Two lines in a table's cell read as two lines** in a printed note, on its shared page, in what
  changed between its versions and in the words under its title in the list. Notes' editor writes
  a line break in a cell as `<br>`, and everywhere but the editor it showed as text
  ("Units<br>needed").
- **suite-core 0.355.2** (was 0.355.1): a `<br>` in a table's cell breaks its line.
- **Tasks 1.195.0** (was 1.194.0): File importers: paste your list, item by item into one list (1.195.0)

## 0.168.1 — 2026-12-04

- **A note that starts with a table reads well in the list.** The words under a note's title ran
  a table's cells together, so a note opening with a table of properties showed
  "PropertyValueAuthorAda…". Now its cells read apart: "Property · Value Author · Ada".
- **suite-core 0.355.1** (was 0.355.0): a table's cells read apart in a note's plain text.
- **Tasks 1.194.0** (was 1.193.3): File importers: TickTick, any spreadsheet (CSV or Excel) and Any.do (1.194.0)
- **Projects 0.147.0** (was 0.146.1): Import: GanttProject's own .gan file (0.147.0)

## 0.168.0 — 2026-12-04

- **A new email on an account with a password asks for that password**, and the link for a forgotten password goes only to a confirmed address; an address another account has is refused. Accounts that sign in through WorkOS or OIDC change nothing.
- **Sharing by email reaches only an account that confirmed that address**; otherwise the offer waits for the address, as for someone without an account.
- **A new password, a reset or signing out everywhere also turn off the calendar link and the administrator's connector.**
- **Importing a copy of the data** keeps to a limit on how much it may unpack, and two people's uploads can no longer pass the room set aside for copies together.
- **Two-step sign-in:** whoever is halfway through it while the server restarts types the password again.
- **OIDC sign-in** with `SIGNUP` other than `open` makes an account only for `ADMIN_EMAIL` or someone with an invitation. An install whose identity provider decided who gets in sets `SIGNUP=open`.
- **suite-core 0.355.0** (was 0.354.0): the above.
- **Tasks 1.193.3** (was 1.193.2): tasks are assigned by name, never by email; in French the template category reads "Pots de fleurs".
- **Notes 0.137.1** (was 0.137.0): the development compose listens on this machine only.
- **Next 0.119.2** (was 0.119.1): an editor may change the latest step of a branch as long as it stays the latest.
- **Projects 0.146.1** (was 0.146.0): every way of adding tasks keeps to the task ceilings, the Microsoft Project import included.
- **Projects 0.146.0** (was 0.145.2): Gantt: arrows keep apart, and go round the bars instead of over them (0.146.0)
- **Projects 0.145.2** (was 0.145.1): Gantt: linking dots outside the bar, so its ends stretch with a mouse; no kink in close arrows (0.145.2)
- **Projects 0.145.1** (was 0.145.0): Gantt: link arrows reach their bar from outside, with rounded turns (0.145.1)

## 0.167.0 — 2026-12-01

- **The founder's offer is titled "Founder price"**, in every language, instead of naming the season it ran in; the price and its dates stay as they were.
- **suite-core 0.354.0** (was 0.353.0): the above.
- **Tasks 1.193.2** (was 1.193.1): File importers: the import button says "Tasks" in every language (1.193.2)
- **Next 0.119.1** (was 0.119.0): Send what waits even when the shell asks with no notices

## 0.166.0 — 2026-12-01

- **"Open the project" from a module's Settings opens it.** After an import in Projects' Settings, "Open the project" (and a shared project's name in Settings › Shared) changed the address but the window stayed where it was: the step of the history that closed Settings was taken by the shell for a Back of its own, and it put the windows back as they were.
- **What was done offline goes up without opening that module again.** A change made without a signal in a module, with Work opened again on another one, waited in that module's queue until it was opened. Now each module's queue is sent on starting and every time the signal is back, without reading anything more (with Next 0.119.1).
- **Invitations: no "sign in with Google".** The invitation page offered Google, which this install's sign-in doesn't have, and the button led to an error page. Off (`affiliates.invitations.google: false`) until it has.
- **Tasks 1.193.1** (was 1.193.0): in the phone's app, a list's reminders no longer say the browser can't notify (`push.remindWarn.unsupported`): the warning follows the phone's own permission

## 0.165.0 — 2026-11-30

- **/admin › Usage: accounts left out by hand**. Besides administrators and test
  accounts, any account can be left out of the usage figures (your own, a store's reviewer…) and
  taken back in: a box in the new account's form, a box in each account's dialog, and in the Usage
  tab a fold with every account left out and why. What they do is still kept: counted again, their
  figures come back.
- **suite-core 0.353.0** (was 0.352.0): the above (suite migration 43, `metrics_ignored`).
- **Tasks 1.193.0** (was 1.192.1): Comments and test titles: public wording; Suggestions: "Only while typing" (1.193.0)
- **Projects 0.145.0** (was 0.145.0): Comments and test titles: public wording
- **Next 0.119.0** (was 0.119.0): Comments and test titles: public wording
- **Notes 0.137.0** (was 0.137.0): Comments and test titles: public wording
- **Notes 0.137.0** (was 0.136.0): Import fixes from real exports: Evernote tasks and nested tables, duplicates, hashtag titles (0.137.0)
- **Tasks 1.192.1** (was 1.192.0): File importers: what real Google, Todoist and Trello exports taught (1.192.1)
- **Tasks 1.192.0** (was 1.191.0): Usage metrics for the admin's Usage tab (1.192.0)
- **Notes 0.136.0** (was 0.135.0): Usage metrics for the admin Usage tab (0.136.0)
- **Projects 0.145.0** (was 0.144.1): Metrics: usage figures for a host's admin Usage tab
- **Next 0.119.0** (was 0.118.0): Usage metrics for the admin Usage tab

## 0.164.0 — 2026-11-30

- **/admin › Usage: how much Work is used, by week**. A new tab, second after
  Accounts, with the accounts made and active each week (on the web, in the phone app, through an
  assistant, signed in) and, for each module, who used it this week and the week before, how often
  and how long it was open, its assistants' calls and what was made in it; each module's fold has
  its weeks and the figures it gives of itself (Tasks, Notes, Projects, Next and Croc as each moves
  in). 4, 8, 12 or 26 weeks. Administrators and the test accounts of `ADMIN_MCP_TEST_EMAILS` are
  left out. The administrator's connector reads the same with `read_usage`.
- **The shell tells which module is in use** (`shell/work.js`, `modules.metrics` in
  `work.config.js`): the focused window, or the page over the desk (the day's, the calendar, Croc),
  each one brought into use counted as an opening, and its minutes while Work is in sight and
  someone is at it. Only the module's name, whether it was just opened, the seconds and web or app:
  nothing of what is in it. Counted from this version on; the rest of the figures go back as far
  as their data does.
- **suite-core 0.352.0** (was 0.351.0): the tab, the beat and `read_usage` above (`metrics.js`,
  `web/metrics-beat.js`; suite migration 42, `usage_days`).
- **Projects 0.144.1** (was 0.144.0): Import: the preview says only what the file has, and counts the planner's calendars

## 0.163.0 — 2026-11-30

- **Cronum Work updates itself, with no "Update" to press.** When a new version is out, it comes in
  the next time Work goes out of sight (another app, another tab, the phone locked), as long as
  nothing typed is unsaved: the field being written in, or a dialog with something in it, makes it
  wait for the next time. Back in Work, the new version is already there. The notice with its
  button shows only when asked for in Settings › About, or if a whole day goes by without such a
  moment.
- **No beta mark, and no Feedback button on the rail.** Work is out of the beta: the "Beta" under
  the brand is gone, and so is the Feedback button with its dialog and `/api/feedback`
  (`server/feedback.js`), which leaves the rail with fewer buttons. `FEEDBACK_LIST` does nothing
  now and can be taken out of an install's variables.
- **suite-core 0.351.0** (was 0.348.0): the quiet updates above (`watchAppVersion` `quietly`).
  With it come 0.349.0 (Settings › About says the code's licence and links to the source) and
  0.350.0 (new accounts accept the terms and privacy policy, only with `TERMS_URL` or
  `PRIVACY_URL` set; suite migration 41).
- **Tasks 1.191.0** (was 1.190.1): Import from Google Tasks, Todoist and Trello export files (1.191.0)
- **Notes 0.135.0** (was 0.134.0): Bring from other apps: Google Keep and Evernote (0.135.0)
- **Projects 0.144.0** (was 0.143.0): Import: bring a project from Microsoft Project's XML (0.144.0)
- **Notes 0.134.0** (was 0.133.0): Editor: tables look as on the public page, never squeezed letter by letter (0.134.0)
- **Tasks 1.190.1** (was 1.190.0): To Do import: go on without attachments, offer them with the wider permission (1.190.1)
- **Notes 0.133.0** (was 0.132.0): Public page: tables laid out to be read, never squeezed letter by letter (0.133.0)
- **Tasks 1.190.0** (was 1.189.0): Import from Microsoft To Do (1.190.0)

## 0.162.0 — 2026-11-26

- **The creators' default reward is set in /admin › Affiliates.** Under the tab's lead, the
  current default reward for each yearly subscription, with a Change button: what is saved is what
  new campaigns and creator invitations start with, and it can change at any time without a
  release. The ones already made keep theirs. `work.config.js` gives the starting reward; the
  buyer's discount on the first yearly payment doesn't change.
- **suite-core 0.348.0** (was 0.347.1): the setting above (`affiliate_settings`, suite migration 40).

## 0.161.1 — 2026-11-25

- **Writing a note no longer moves the screen.** At every save, a yellow banner "Sending a change made
  offline…" came and went at the top, pushing everything down and up again, although
  nothing had been made offline. Now a save made with a signal only says "Saving…" next to the
  note; the banner is for changes made without one, as before. The same in every module.
- **suite-core 0.347.1** (was 0.347.0): the offline banner says only changes made without a signal
  are being sent.

## 0.161.0 — 2026-11-25

- **The administrator's connector cleans up after trying its own invitation links.** The accounts made
  by entering through an invitation the connector made can now be deleted with it, as it already
  deleted the test accounts it made itself, when their email is a test one (or they have none and
  nobody ever signed in to them). Accounts from invitations made in /admin, or with a real email,
  are still refused.
- **suite-core 0.347.0** (was 0.346.0): that rule in `delete_test_account`, `get_account` and
  `find_accounts`. No migration.

## 0.160.0 — 2026-11-25

- **/admin › Origins**: what each place brings, by the week the accounts were made. A row per origin (the tag
  of the link, else the site they came from, else how the account was made; "not known" when none says) with
  that week's visits to the website, the accounts made, how many did something, how many ran into a limit of
  Free in their first 30 days, how many pay and what they have paid. All of it as a CSV too. Nobody is asked
  where they came from.
- **What an account does for the first time is noted, once**: the first thing it creates in any module, its
  first call from an assistant, and each limit of its plan it runs into (lists, projects, notebooks, storage,
  the week's calls from assistants).
- **Visits to the website are counted, never visitors**: with `ORIGIN_VISITS_TOKEN` set here and on the
  website, an arrival there adds one to its day and origin. Nothing of whoever visits is sent or kept.
- **The admin's daily summary says where the day's new accounts came from** ("Came from: producthunt 5,
  reddit.com 4"), unless its text was written by hand in /admin › Notifications: then add `{origins}` to it.
- **suite-core 0.346.0** (was 0.345.0): the figures by origin, `entitlements.whenLimit`, and a new migration
  (39: `account_marks`, `origin_visits`).

## 0.159.0 — 2026-11-25

- **Work knows where each account came from**: the tag of the link it followed (`?src=reddit-mcp`, or the
  `?ref=` that Product Hunt adds), the site it came from (its domain alone, never the page) and how the account
  was made: on the web, from the phone app, or by connecting an assistant first. Kept with the account when it
  is made and never written over. **Nothing stays on anyone's device for it**: no cookie of its own and no
  storage; the tag and the site ride in the address of the links and, while someone signs in, in the sign-in's
  own cookie (`work_auth`, 30 minutes at most). The tag and the site are known where the sign-in goes through
  an identity provider (WorkOS, or another by OIDC), as here; an install that keeps its own passwords
  (`AUTH_PROVIDER=local`) knows how each account was made and no more.
- **Every payment is noted with its account's origin**: Pro bought on the web with what was charged, and Pro
  bought in the App Store or Google Play with the store's price (an estimate: a store says no amount). A refund
  marks its payment, and an account that is deleted takes its origin and its payments' notes with it.
- **/admin › Users › an account › "Origin"** shows the link's tag, the site, how the account was made and what
  it has paid.
- **suite-core 0.345.0** (was 0.344.0): `origins.js`, with a new migration (38: `account_origins`,
  `origin_payments`).

## 0.158.0 — 2026-11-25

- **Signing out really signs you out.** Signing out of Work now also signs you out of the login
  that every Cronum product shares, and the next sign-in in that browser asks which account it is.
  Before, another open tab of Work went back to the sign-in page by itself, and a second later you
  were signed in again, sometimes as another account than the one you had just left. Now every
  tab stays on the "Sign in" card until you sign in.
- **suite-core 0.344.0** (was 0.342.0): `POST /api/auth/logout`
  revokes the AuthKit session from the server and no longer answers `logout_url` with WorkOS. It
  leaves the browser a `suite_signed_out` mark for a month, so `/auth/login` asks AuthKit again
  (`max_age=0`) and no tab goes to the provider's page by itself. Signing in clears it. No
  migration.

## 0.157.0 — 2026-11-24

- **An invitation link that names nobody signs you in to the account it just made.** You type your
  email, and the page now asks for the 6-digit code WorkOS sends to it, then opens Work in that new
  account. Before, it sent you to the sign-in page for the code. When someone else was still signed
  in there in the same browser, Work opened their account instead, and the new account was left
  with no email.
- **suite-core 0.342.0** (was 0.341.0): that confirmation (`POST /api/creator-invitations/:token/confirm`),
  with its texts in the five languages. No migration.

## 0.156.0 — 2026-11-24

- **"Continue" stays in sight while choosing the modules** (`/?modules`, the first start's first step): on a phone
  the five modules went below the fold and the button with them. It now stays at the bottom of the screen and the
  modules move under it, as in the tour's cards; the line under it comes after, at the end of the page.

## 0.153.0 — 2026-11-24

- **The first start asks nothing**: the two questions between choosing your modules and the rest (how you heard
  of Work, and whether you have a channel, blog or newsletter) are gone, from the page (`public/js/home.js`) and
  from the server. They were for the beta: Work is out, and where an account came from is told by its link and
  the site before it instead (next release).
- **What was answered is deleted**: the table that kept the answers goes (suite-core's host migration 14), and
  /admin no longer has "First time" in an account's card.
- **suite-core 0.341.0** (was 0.339.0): the host's first questions are gone, option, routes, table and texts;
  and 0.340.0, tests only.

## 0.152.0 — 2026-11-24

- **The steps to connect Claude end at signing in** (the first start and Settings › Your AI, in the five
  languages). They went on with a line about a Team or Enterprise plan: Claude's own plans, which read as
  Work's, and Work has none of that name.
- **suite-core 0.339.0** (was 0.334.0): that text. No migration.

## 0.148.0 — 2026-11-24

- **The administrator's connector makes invitations with Pro**: an assistant connected to /admin/mcp lists them,
  sees one with the accounts that entered by it, makes one with what /admin's dialog takes, and takes one back.
  It answers with the link, for the administrator to send in person; nothing is emailed. Each change is in
  Activity once, marked as the connector's.
- **A refused call from the connector names the account it was about** in Activity.
- **suite-core 0.334.0** (was 0.328.0): the connector's invitations. No migration.
## 0.144.0 — 2026-11-24

- **Invitations with Pro, before anyone has an account** (/admin › Affiliates › Invitations with Pro): with only
  what the admin knows. A name and an email, or neither; Pro for some months, until a day (the end of the year,
  say) or for good; a creator, with their code and its commission, or Pro alone; and, for a link that names
  nobody, how many accounts it makes (one link for the people of a forum, a month of Pro each). Work gives a link
  to send in person and sends no email of its own.
- **Nothing is made until someone opens it**: then, on one short page in their language that says the plan they
  get, they choose a password (or sign in with the account they have, or with Google), write their email when
  the link names none, keep or change a creator's code, and enter. Their account is born then, with Pro in every
  module, a creator's code with its discount at the payment provider on the creators' terms (`work.config.js`
  `affiliates.creator`) unless the admin set others, and, once Work has sample data, the example if they ask.
- **An invitation is gone after 30 days**, with the name and the email it held; only a hash of the email stays, so
  the admin sees "already invited" instead of inviting the same person twice. The list shows each one's state
  and uses, with the link to copy and a way to revoke it.
- **suite-core 0.328.0** (was 0.322.0): invitations with the plan, and a new migration (37: `creator_invitations`,
  `creator_invitation_uses`).

## 0.143.0 — 2026-11-24

- **Sample data** (Settings › Sample data): one button fills every module you use with an example to try
  Work or record it without typing anything in, chosen between two stories: **Café Alba**, a small café
  opening in five weeks, and **Ritmo**, a small team shipping version 1.0 of a habit app in a month. In
  your language, dated from today, with its things linked across modules and shown in the daily summary
  and the calendar. Another button takes all of it away, also what you added or changed inside it, after
  asking; what you have outside the example stays (`server/index.js` `sampleData`, the stories' names
  in the catalog's `samples.*`).
- **suite-core 0.322.0** (was 0.321.0): sample data (`sample-data.js`).
- **Tasks 1.189.0** (was 1.187.0): Tasks 1.188.0: new accounts start in their browser's language; Tasks 1.189.0: its part of the sample data
- **Notes 0.132.0** (was 0.131.0): Notes 0.132.0: its part of the sample data
- **Projects 0.143.0** (was 0.142.0): Projects 0.143.0: its part of the sample data
- **Next 0.118.0** (was 0.117.0): Next 0.118.0: its part of the sample data

## 0.142.0 — 2026-11-24

- **The first start as four steps to follow**. Choosing the modules is the first, and the page that chooses
  them says so. The other three are a tour, a card each, before the AI agent:
  **connect your AI** (Work and an assistant joined, every assistant Work connects to in its turn, both reading
  and writing what Work holds), **empty your head** (what is on someone's mind going into the modules they
  chose, each thing where it belongs) and **then just ask** (something to ask the assistant for each module).
  A card is a picture, a title and a line, and speaks only of the modules chosen. Skip is always there, the
  arrow keys and a swipe go both ways, the button stays in sight on a short screen, and with reduced motion
  each picture stands as it ends. The last card leads to the AI agent's page, which now asks what it is for:
  which agent to connect (`public/js/home-tour.js`, `tour-layout.js`).
- **The card that empties a head can show a picture from Croc**, the optional closed module the
  hosted image adds, asked for by name (`/croc/tour/`); a copy of Work without it shows the card
  without the picture.
- **The tour again at `/?tour`**, linked from the page that chooses the modules for whoever has chosen them
  before (`server/shell.js`: the home answers that address, as it answers `/?modules`).
- **Tasks 1.187.0** (was 1.186.0): Tasks 1.187.0: the Categories window keeps its rows in sight

- **Projects 0.142.0** (was 0.141.0): Projects 0.142.0: a manager picking by name gets the same answer whatever was typed for that person

- **Notes 0.131.0** (was 0.130.0): Notes 0.131.0: the format bar keeps even lines in a narrow head too

## 0.136.0 — 2026-11-24

- **suite-core 0.321.0** (was 0.316.0, with 0.317.0's plan catalogs' generic names, which Work's
  `PLANS=cronum-work` doesn't use): **the administrator's connector**, at `/admin/mcp`. An assistant
  connected there does what /admin does: finds and shows accounts (never what they keep in the
  modules), gives and takes back plans until a date, disables and enables accounts (never an
  administrator's), lists the affiliates and notes a payout, and makes test accounts with an email
  that `ADMIN_MCP_TEST_EMAILS` allows, which are the only ones it can delete. Only an administrator
  can connect it, giving their password again; /admin › Connector shows its address and what is
  connected, and disconnects it. Every call is in /admin › Activity, marked "via admin MCP". The one
  `/mcp`, its tools and its sign-in don't change.

## 0.131.0 — 2026-11-23

- **suite-core 0.316.0** (was 0.315.0): offers by email kept by the sharing engine for every module, with one
  rule that never tells the owner whose an address is (an offer under an address goes only with its own
  invitation answered, or taken back); grouped notices written once (`notice-groups.js`); a module's public page
  started by the kit (`startPublicPage`).
- **Tasks 1.186.0** (was 1.185.0): Tasks 1.186.0: dialogs that save once, offers by email on the engine, the suite's directory and plan names
- **Projects 0.141.0** (was 0.140.0): Projects 0.141.0: places picked and typed kept apart (migration 17), offers on the engine, no usernames under WorkOS
- **Notes 0.130.0** (was 0.129.0): Notes 0.130.0: pictures in the kit's viewer, dialogs as the kit's forms, offers by email on the engine
- **Next 0.117.0** (was 0.116.0): Next 0.117.0: offers by email on the engine, the consent screen's words, texts nobody read
- **The open modules copy less code from each other**: `test/copies.test.js` allows 17 runs of 8 lines (32 before),
  with every module's public page started by the kit (`startPublicPage`).
- **Tasks 1.185.0** (was 1.184.0): Tasks 1.185.0: the Cronum mark under a public page that can't be embedded
- **Notes 0.129.0** (was 0.128.0): Notes 0.129.0: the format bar never leaves one button alone; the Cronum mark under a page that can't be embedded
- **Projects 0.140.0** (was 0.139.0): Projects 0.140.0: a copy and update_task keep the app's limits; the Cronum mark under a page that can't be embedded

## 0.130.0 — 2026-11-20

- **suite-core 0.315.0** (was 0.314.0): **a module turned on or off without a signal leaves or joins
  the rail at once** (Settings › Modules sends the modules as they are now with its `kit-modules`
  event, the device's own while the change waits); **Settings › Notifications lists the phones with
  the app** next to the browsers, each with "Remove", and says "Cronum Work can notify you…";
  **"Replace" and "Erase my data" wait for the password** where the person signs in with one; and
  **back to a view, each window in its place** (from "one big and two stacked" to 2×2 and back, the
  two stacked ones no longer trade places).
- **The rail follows Settings › Modules without a signal** (`shell/work.js`): turning a module off
  or on with no connection said it was kept for later, but its button stayed on the rail (or stayed
  away) until the connection came back. The shell takes the modules that come with Settings' event at
  once (`takeModules`), keeps them for the next start without a signal, and asks the host after.

## 0.129.0 — 2026-11-20

- **A theme, look or language chosen on another device reaches an open Work at once**: when the account
  changes, the shell reads it again and applies them as it does at start. Until now it only arrived while
  Next was mounted (Next applied it itself), or after a reload.
- **The calendar, the day and the home start alike** (`public/js/page-start.js`): the language first, then
  the person, with the offline rule; the audit test checks those steps in the shared start.
- **The open modules copy no more code from each other than they do now** (`test/copies.test.js`): suite-core's
  `tools/dup-check.mjs` counts the runs of 8 lines two modules or more both wrote (31 with this release, 50
  before it), and the test fails on a new copy. A function two modules will have is written once, in
  suite-core; a copy that is meant raises the number on purpose.
- **The shell on the kit's pieces**: `rgbOf`, `paintLive`, `PAINT_ATTRIBUTES`, the version notice, the day's
  `/?open=` address and the calendar's days (`days.js`) are the kit's. CLAUDE.md says what runs only on a
  module's own page and who does it in the shell; no comment describes the split view any more.
- **suite-core 0.314.0** (was 0.312.0): what the modules wrote again, written once (`createPlace`,
  `app-start.js`, `days.js`, Settings' summary), what nobody used goes (the frame's account menu, the split
  view's last pieces), one's people wait for an answer in every module, and an affiliate payout's date on the
  admin's day.
- **Tasks 1.184.0** (was 1.183.0): Tasks 1.184.0: on the kit's pieces, the old localStorage adoption and ?app gone, migration 20 (remembered products keyed for every alphabet)
- **Projects 0.139.0** (was 0.138.0): Projects 0.139.0: the offline view on the person's day, and on the kit's pieces
- **Notes 0.128.0** (was 0.127.0): Notes 0.128.0: on the kit's pieces, and its theme left to Cronum Work's shell
- **Next 0.116.0** (was 0.115.0): Next 0.116.0: on the kit's pieces, and its theme left to Cronum Work's shell
- **Tasks 1.183.0** (was 1.182.0): Tasks 1.183.0: a list's trash takes its owner's storage, not the uploader's
- **Tasks 1.182.0** (was 1.180.0): Tasks 1.181.0: texts as every module writes them; Tasks 1.182.0: the look's sizes by name, logical sides, the kit's public hero
- **Notes 0.127.0** (was 0.123.0): Notes 0.124.0: texts as every module writes them; Notes 0.126.0: the offline queue sends nothing before the claim, and each change keeps whose it is; Notes 0.127.0: the look's sizes by name, the kit's stroke eraser
- **Projects 0.138.0** (was 0.136.0): Projects 0.137.0: texts as every module writes them; Projects 0.138.0: the look's sizes by name, logical sides, the kit's public hero
- **Next 0.115.0** (was 0.113.0): Next 0.114.0: texts as every module writes them; Next 0.115.0: the lines in the app's font, the kit's zoom icons, sizes by name

## 0.128.0 — 2026-11-20

- **suite-core 0.312.0** (was 0.310.0): **texts said the same way in every module** (0.311.0):
  one word for one thing (as "Notifications", "Due date", "Active / Paused / Finished" and
  "Sign in"), the language's own quotes and apostrophes, "Settings › Profile", notices with a full stop
  only when they are two sentences, the public page's and the shared push's words from the kit, and a
  dialog opened from a menu gives the focus back to its "…". **The look's sizes by name** (0.312.0):
  the Cronum look has its scale in `:root` (no more `var(--look-x, n)`), one family of corners,
  breakpoints at 640 and 960, logical sides, the public page's hero from the kit and Notes' stroke
  eraser. Work's own sheets drop their fallbacks too, with floors or a Clean rule where the scale
  differs, so Work looks as before in both looks; a test fails on a fallback.

## 0.127.0 — 2026-11-20

- **suite-core 0.310.0** (was 0.308.0): **code nothing called goes** (0.309.0): the per-domain MCP's
  audience and metadata, the partial "sign out everywhere" for a caller without revokeEverything,
  `POST /api/devices/push/test`, the old paths of tokens and apps (`alsoAt`), options no product
  passed, the built-in `remote` billing provider and `deleteAtProviders`; `requireUser`,
  `requireAdmin` and `iso` written once. **What the modules each wrote, written once** (0.310.0): the
  person's time zone for tools and routes, `suite.ownership`, one directory rule, copies that change
  only a module's own preferences (an import no longer overwrites another module's), a patience of
  1.5 s for IndexedDB in the device's copy (Notes and Next no longer wait for ever on a hung one),
  and small helpers.
- **Tasks 1.180.0** (was 1.178.0): Tasks 1.179.0: routes no page calls go, due dates checked as the assistant's, no standalone leftovers; Tasks 1.180.0: what suite-core 0.310.0 writes once, instead of its own copies
- **Projects 0.136.0** (was 0.134.0): Projects 0.135.0: routes no page calls, the trash counts against a task's files, no standalone leftovers; Projects 0.136.0: what suite-core 0.310.0 writes once, instead of its own copies
- **Notes 0.123.0** (was 0.121.0): Notes 0.122.0: mistyped tags don't stay, an unused column goes, unused code and routes go; Notes 0.123.0: what suite-core 0.310.0 writes once, instead of its own copies
- **Next 0.113.0** (was 0.109.0): Next 0.112.0: unused code and standalone leftovers go, migration 18 tested; Next 0.113.0: what suite-core 0.310.0 writes once, instead of its own copies

## 0.126.0 — 2026-11-20

- **The one-document shell is the only way Work starts**: `WORK_SHELL` is no longer read. A
  self-hosted install that left it empty now opens the shell at `/` too; `/?modules` stays the home
  that chooses the modules. Nothing changes for the hosted service. `.env.example` and the
  self-hosting guide no longer list it, and an `.env` can drop it.
- **`/split/` still works, as a redirect**: it opens the shell with the sections it showed last on
  the device. The split view's own code, styles and texts are gone, and `/css/split.css` leaves the
  offline copy.
- **The home, the calendar and the day** always open things in the shell's windows: the code for
  the mode without the shell goes.
- **Tests and the image check** start Work as production does.
- `accounts.deleteAtProviders: false` goes from `work.config.js`: it was the default, and suite-core
  0.309.0 no longer reads it.
- **Next 0.109.0** (was 0.106.0): Next 0.109.0: the overview's head never widens the pane at 390 px
- **Tasks 1.178.0** (was 1.170.0): Tasks 1.171.0: sharing reads as in every module (the kit's card, words, avatar, who has it); Tasks 1.172.0: the kit's sidebar entries, menus with icons, Sort in the list's "…", "n" and the search; Tasks 1.173.0: the kit's dialogs and fields, a detail like Projects', a first task to add; Tasks 1.174.0: the kit's add bar, open row, detail column, empty and loading states; Tasks 1.175.0: the kit's offline banner at once, its texts, and Undo of a delete made offline; Tasks 1.176.0: the kit's palette and icon picker; Tasks 1.177.0: the trash speaks the kit's words; Tasks 1.178.0: the kit's files, photo viewer, quantity editor placement, dates and search results
- **Notes 0.121.0** (was 0.113.0): Notes 0.114.0: the kit's invitation card and sharing words; Notes 0.115.0: the kit's sidebar entries and their menu, icons, "n", the search and ⌘ in shortcuts; Notes 0.116.0: one "New note" per screen, tags as the kit's chips; Notes 0.117.0: the kit's loading state and open row; Notes 0.118.0: the kit's offline banner at once, and a word when what waited arrived; Notes 0.119.0: the kit's palette for notebooks and groups; Notes 0.120.0: the trash speaks the kit's words and says what it did; Notes 0.121.0: the kit's short dates and search results screen
- **Projects 0.134.0** (was 0.126.0): Projects 0.127.0: the kit's invitation card, words and avatar; share_with_self; Projects 0.128.0: projects ordered by dragging, the kit's entries, Delete in the "…", the head's emoji; Projects 0.129.0: "Edit project", Delete in the project's "…", empty "Next" with its button, saved state and stamps in the detail; Projects 0.130.0: the kit's add bar, open row, rows as Tasks', empty and loading states; Projects 0.131.0: the kit's offline banner with a discreet Retry, its texts, the trash offline; Projects 0.132.0: the kit's palette and icons; states in words that read; Projects 0.133.0: the trash speaks the kit's words; Undo on a phase move; Projects 0.134.0: the kit's files and photo viewer, dates and search results
- **Next 0.106.0** (was 0.98.0): Next 0.99.0: invitations in the sidebar, Settings › Sharing, "Read only"; Next 0.100.0: the kit's sidebar entries and their menu, the head's emoji and sticky bars, "n"; Next 0.101.0: the kit's dialog look and small capitals; Next 0.102.0: the kit's empty and loading states, an honest empty "Open" board; Next 0.103.0: the kit's offline banner and texts, and a word when what waited arrived; Next 0.104.0: the kit's palette and icons by name; stalled and stuck in words that read; Next 0.105.0: "can't be undone" in the kit's words; Next 0.106.0: the kit's bubble placement, dates and search results

## 0.125.0 — 2026-11-20

- **suite-core 0.308.0** (was 0.300.0): **the four modules look and behave alike**, in eight
  releases: an invitation is the kit's card first in the sidebar, with a dot on
  ☰ (0.301.0); the sidebar's entries, counts, shared mark, right-click and long press, and the same
  keys everywhere (0.302.0); dialogs with no lines, the kit's fields, "Edit X" (0.303.0); empty and
  loading places, the add bar and the open row (0.304.0); one offline banner and its words (0.305.0);
  one palette of colours and an icon picker (0.306.0); one trash vocabulary (0.307.0); files, what
  floats inside a window, dates and the search results screen (0.308.0).

- **Tasks 1.170.0** (was 1.169.0): Performance round 2: recent completed with "Show more", lazy share dialog, fewer start trips (1.170.0)
- **Notes 0.113.0** (was 0.112.0): Performance round 2: lazy share dialog, fewer start trips (0.113.0)

## 0.123.0 — 2026-11-20

- **suite-core 0.300.0** (was 0.299.0): **Settings › Sharing without a signal**: accept, decline,
  leave, what each person may do and taking it back are greyed out while offline, with the line
  that says why, as the modules' invitation cards have it; when the signal is back they turn on
  again and the page loads anew, so an invitation that went meanwhile leaves it too.
- **Tasks 1.169.0** (was 1.168.0): Tasks 1.169.0: pending invitees hear when the owner's account goes
- **Notes 0.112.0** (was 0.111.0): Notes 0.112.0: pending invitees hear when the owner's account goes
- **Next 0.98.0** (was 0.97.0): Performance round 2: lazy share dialog, fewer start trips (0.98.0)
- **Projects 0.126.0** (was 0.125.0): Performance round 2: lazy share dialog, fewer start trips (0.126.0)
- **Projects 0.125.0** (was 0.124.0): Projects 0.125.0: a gone offer leaves the sidebar; offline its buttons are greyed out

## 0.122.0 — 2026-11-19

- **suite-core 0.299.0** (was 0.298.0): **affiliates and creators**. One program, two kinds of
  code, with the amounts and limits in `work.config.js` (`affiliates`). A creator's campaign is made in
  **/admin › Affiliates**: a discount on the first year of the yearly plan only, a reward to the
  creator for each one paid, paid out from a minimum. Every account's own referral code gives
  a discount on the first payment and a month of Pro to whoever brought them, up to a yearly
  limit. Everything counts once a refund can no longer take it back. Each person's panel is at **/afiliados**, with the Cronum
  account they already have: their code and link, their sales pending and confirmed, what they
  earned and were paid, the rules and the press kit. A code arrives typed at Paddle's checkout or
  with a link (`/r/<code>`, `?codigo=<code>`, kept for the visit in the `cw_ref` cookie).
  **Referrals start closed** (`affiliates.enabled: false`); creators' campaigns work already. The
  discounts and payments at the payment provider come from the hosted service's own registration.

## 0.121.0 — 2026-11-19

- **On a phone, a sideways swipe no longer changes module**: in most views a sideways finger already does something of its own, a task or a note to
  the trash or its star or pin, Next's line, the Gantt, so the swipe between modules served almost
  nowhere and came in by mistake. The tabs at the bottom change module; a sideways finger is always
  the module's (suite-core 0.298.0).

## 0.120.0 — 2026-11-19

- **suite-core 0.297.0** (was 0.296.0): **/admin › Notifications** in cards, one screen where it
  was three. How things stand, the last delivery, a test and a pause menu in its head; where notices
  go folded into one line once set; one row per group with At once · Summary · No and how it will
  read, its words behind a pencil that starts from the default text, the variables as buttons; the
  daily summary's hour beside its title. Nothing changes in what is sent.
- **Notes 0.111.0** (was 0.110.0): Notes 0.111.0: a gone invitation leaves the sidebar; offline its buttons are greyed out
- **Tasks 1.168.0** (was 1.167.0): Tasks 1.168.0: a gone invitation leaves the sidebar; offline its buttons are greyed out
- **Projects 0.124.0** (was 0.122.0): Projects 0.124.0: unique tool titles in Cronum Work
- **Next 0.97.0** (was 0.95.0): Next 0.96.0: a gone invitation leaves the board; offline its buttons are greyed out; Next 0.97.0: unique tool titles in Cronum Work

## 0.119.0 — 2026-11-18

- **suite-core 0.296.0** (was 0.295.0): **/admin › Notifications**. The admin hears of new accounts,
  purchases, renewals and ends on an ntfy topic (the ntfy app on a phone, with no account of Work on
  it) or by email: each group at once, in a daily summary at its hour, or not at all; a run of five
  within ten minutes gathered into one; a pause; a test. The words are the admin's, a template per
  group with the country, the total of accounts, the plan and the amount, and parts left out when
  unknown. Never who. The country of a new account comes from Cloudflare (`TRUST_PROXY=cloudflare`,
  only from its addresses); a purchase's from Paddle. Suite migration 34.
- **Tasks 1.167.0** (was 1.166.0): Tasks 1.167.0: fixes to inheritance, copies and sharing
- **Projects 0.122.0** (was 0.121.0): Projects 0.122.0: fixes to inheritance, copies and sharing
- **Notes 0.110.0** (was 0.109.0): Notes 0.110.0: fixes to inheritance, copies and sharing
- **Next 0.95.0** (was 0.94.0): Next 0.95.0: fixes to inheritance, copies and sharing

## 0.118.0 — 2026-11-17

- **suite-core 0.295.0** (was 0.294.0): what someone leaving shared passes to
  its heir the same way in every module (dated from then, its public page off, an account in use
  before a disabled one); a deletion's notice goes once a day per sender and person; an heir sees the
  addresses the former owner invited masked; one limit on invitations for all of Work; one pending
  import per person, and a copy carrying anything its rows don't name is refused; the install's copy
  keeps the addresses that asked for no more invitations, and an account's language and time zone
  are no longer changed by importing a module's copy. Migrations 32 and 33 of the suite (tried on a
  copy of a full database). The modules take it up in their own releases.

## 0.117.0 — 2026-11-16

- **An account deleted takes its payment records with it** (`billing.forgetOnRemove`):
  once what the person paid has ended at Paddle, Work deletes its link to them at Paddle, their
  subscriptions and their Pro, whether they deleted the account themselves or an admin did. Before, those
  rows stayed for good. Paddle keeps its own records.
- **Tasks 1.166.0** (was 1.165.0): Tasks 1.166.0: room to type on a phone, reminders that wait, the kit's notices and signal
- **Notes 0.109.0** (was 0.108.0): Notes 0.109.0: narrow heads that fit, one window from the icon, no late code
- **Projects 0.121.0** (was 0.120.0): Projects 0.121.0: the name reads on a phone, a way to create one, one window from the icon
- **Next 0.94.0** (was 0.93.1): Next 0.94.0: the project's name reads on a phone, one window from the icon

## 0.116.0 — 2026-11-15

- **Each module in its own colour inside Work**: the shell is in Work's ultramarine and every window in its
  module's accent (its buttons, Tasks' star), in light and dark; before, everything was ink, or pale yellow in
  the dark, and the calendar and the day had a second blue of their own.
- **Any link to a module opens Work**: an invitation's mail, a bookmark, an old domain or the way back from
  paying open that module's window in Work, in a browser and in the installed app, instead of the module alone
  with no way back. "Open … on its own" and Settings' installing still open it alone (`?alone`), and its mark
  goes back to Work.
- **Android's Back closes the calendar, the day and Settings** (in the app and installed), instead of changing
  the window under them or leaving the app; on a phone, from a Settings section to the list first.
- **The icon's shortcuts open in Work** ("New task", "New note"), and opening Work again from its icon with it
  open brings the open window to the front; the start screen is the shell's cream.
- **The language is yours everywhere**: the shell, the calendar, the day and the home follow the language you
  chose (on any device), not the browser's, and no longer write the browser's over your choice; changing it
  reaches the calendar and the day too.
- **A phone's keyboard no longer covers Work** in a browser or installed: the page fits above it, sheets'
  buttons and notices included. Feedback's sheet rides on the keyboard in the iPhone app from the kit now.
- **On an iPhone on its side** the rail and the windows keep clear of the notch.
- **Without a signal or during a deploy**: the calendar and the day open from what they kept on a 5xx too, and a
  page that couldn't start says so with Retry and tries again by itself; a start of Work that failed tries again
  by itself, later each time, and as soon as the signal is back.
- **Links to Work open the phone app at that page**: work.config.js declares
  `appLinks` (the shell `/`, `/w/*` and the four modules' pages; com.cronumstudio.work), served by suite-core's
  appLinks. On in production once `ANDROID_CERT_SHA256` (Play's app-signing certificate) and `APPLE_TEAM_ID` (or
  the existing `APNS_TEAM_ID`) are set; until then Work warns at the start and links open the browser.
- **Work's notices carry its badge** on Android's status bar.
- **The calendar and the home follow the look** (Clean's sizes and corners), as the day does.
- Under the hood: the windows a narrow start doesn't show are no longer mounted beside the one it does; a
  module's sheet that didn't come is asked again; a module turned off while it mounted no longer stays mounted;
  a module's Settings never load newer code into an older page, and modules get `ctx.lateCode()` for their own
  late imports and `resume({ resizing: true })` when only the size changed; what came for the modules' copies
  without a signal is read when it is back; the shell asks the language, the person and the modules at once;
  the shell's live channel reuses the kit's; main.js is no longer read before it is imported; leftovers from
  before the shell are gone. With suite-core 0.294.0 (`server/suite` at v0.294.0).

## 0.115.0 — 2026-11-15

- **suite-core 0.290.0 → 0.293.0** (`server/suite` at v0.293.0), fixes in the kit:
  - **The daily summary's notices** read only the people with a device, once every five minutes (from about
    1.2 s to a few ms per check with 10 000 accounts); with 200 overdue or more, today's things stay in the
    summary and the morning notice says the real count. Host migration 12: an index on the notices' day.
  - **Links** say when they were there already (the desk shows "Already linked"), and what was deleted for
    good no longer keeps its title in them.
  - **The assistant's connector**: arguments arrive as their schema says (`"false"` is false), a GET to
    `/mcp` answers 405, unexpected errors are plain sentences, work_calendar and work_link_item explain what's
    wrong, answers name tools with their prefix, and Settings › Your AI offers Grok and Perplexity as the
    web does (no Gemini).
  - **The host**: a module whose start fails no longer stops the others, and its jobs' failures reach the
    alerts; mail and iPhone notices no longer hang on a server that goes quiet; `/health` notices a broken
    database file; the way back from a payment opens the desk on Settings › Plan; a payment stays its
    owner's when their WorkOS id changes; an empty group that is archived stops renewing.

## 0.114.0 — 2026-11-15

- **The calendar follows the day**: left open past midnight (a window of the desk, an installed app that
  isn't closed), "Today", its mark and the Today button move to the new day the next time the calendar is in
  sight, as the daily summary already did; both pages now share how they stay fresh (`public/js/page-fresh.js`).
- **A task of a list shared to look at only**, opened from the calendar, is read-only in its card, as
  Projects' and Notes' are: no tick, no editing, no Delete (with Tasks' `permission` in GET /api/tasks/:id).
- **Dragging onto a link that was there already** says "Already linked", with no Undo that would remove the
  old link (with suite-core's `existed`); a thing dropped on a window's head is created with the whole title
  of what was carried, not the first 80 characters.
- **Feedback** no longer goes to a list whose owner's account is switched off or waiting to be deleted: the
  button goes away.
- **The calendar and the day draw no time**: no module gives one.
- Under the hood: the image's base pinned by version and digest (node 24.22.3, Alpine 3.24), so Dependabot
  can move it; the image no longer holds the modules' `scripts/` nor suite-core's `tools/` (`scripts/data.js`,
  kept since 0.63.0 for exports inside the container, opened a database of its own and never saw
  `work.db`); its check starts it with `WORK_SHELL=1` and wants the shell at `/`; a start in production
  without `WORK_SHELL=1`, or without one of the four apps and no `MODULES`, says so (the first) or stops (the
  second). `scripts/merge-apps.mjs`, done, is gone (it stays in git's history). The assistant's instruction
  writes tool names with suite-core's `prefixNames`. `/health` reads the database
  once suite-core's fix is in (0.63.0's line said so too early); `.env.example` names mail, alerts, Web Push,
  the default language and PUID/PGID, and says what `EARLY_ACCESS_UNTIL` means as suite-core reads it.

- **Next 0.93.1** (was 0.93.0): A reader sees no empty Linked row; 0.93.1

- **Next 0.93.0** (was 0.92.0): Project view: latest entries and "See earlier steps"; own echoes let go

- **Next 0.92.0** (was 0.91.0): Public page through suite-core's one piece (0.92.0)
- **Projects 0.120.0** (was 0.119.0): Public page through suite-core's one piece (0.120.0)

- **Tasks 1.165.0** (was 1.163.0): Tasks 1.165.0: update_list and apply_category_template are destructive
- **Notes 0.108.0** (was 0.106.0): Public page through suite-core's one piece (0.107.0); Notes 0.108.0: tag_note is destructive

- **Tasks 1.163.0** (was 1.162.0): see its pull requests
- **Projects 0.119.0** (was 0.118.0): see its pull requests

- **Tasks 1.162.0** (was 1.161.0): Tasks 1.162.0: sharing writes to Activity
- **Notes 0.106.0** (was 0.105.0): Notes 0.106.0: sharing writes to Activity
- **Next 0.91.0** (was 0.90.0): Next 0.91.0: sharing writes to Activity

- **suite-core 0.290.0** (was 0.283.0), security fixes: one sign-in cookie per attempt, kept 30 minutes;
  the password minimum Work asks for (10) also in Settings; erasing or replacing a module's data asks for the
  password; Activity reads actions as sentences and has an index; unknown addresses answer 404 instead of the app,
  /.well-known/security.txt, /sw.js answers 304, an import over 95 MB is refused with a clear message, and sharing and
  public pages are written to Activity. On the way: lighter module start and server performance (0.284.0, 0.285.0).
- **Tasks 1.161.0** (was 1.154.2): Sharing: a chip offers by name, an invitation hears only of itself, taking back tells only who had it, and share_list names one's people only (1.154.3); Accounts: Tasks' old route to delete one answers 410, so nobody goes still paying (1.155.0); In Work's app, the phone's reminders and badge follow the tasks whichever module is open (1.156.0); Fixes: Tasks' own (1.157.0); MCP and daily summary: fixes for Tasks (1.158.0); Public page through suite-core's one piece (1.158.0); Performance: workspace queries, reminders index, lighter list reads (1.159.0); Security fixes: create_list, deletion audit, image builds (1.161.0)
- **Notes 0.105.0** (was 0.98.3): Sharing: everyone by their name, also to the owner, an address only while its offer waits, and a change made again counts (0.98.4); Fixes: Notes' own (0.99.0); Performance: reachable-first note lists and search, fewer queries (0.102.0); Cross-module fixes: ask before giving, reachable empty search, one share notice (0.103.0); Security fixes: deletion audit, image builds (0.105.0)
- **Next 0.90.0** (was 0.83.1): Sharing: picked by a chip, by their name, to whoever offers or inherits; never their email; a change made again counts (0.83.2); Fixes: Next's own (0.85.0); The share push says what every module says, one notice per project (0.86.0); Performance: owner index, lighter notices (0.88.0); Security fixes: owner-only rename, set_status destructive, deletion audit (0.90.0)
- **Projects 0.118.0** (was 0.112.0): Cross-module fixes: safe jobs, today's first, who finished it, one "mine", one share notice (0.114.0); Gantt: draw only the visible stretch (0.116.0); Security fixes: plan barriers, team audit, image builds (0.118.0)

## 0.113.0 — 2026-11-14

- **On an iPhone or iPad, Work added to the Home Screen gets its own icon**: the shell
  names the three apple-touch icons. iOS took the manifest's, whose transparent corners it fills with black.

## 0.110.0 — 2026-11-14

- **Projects 0.112.0: a release of fixes**.
  - A "Milestone" switch in a task's details makes a one-day milestone, without an assistant.
  - Projects offers to turn its notices on, and says what they are.
  - Back and Forward walk through the projects and tasks you opened in Projects' window.
  - Settings › Shared lists your projects with their three roles, and everyone in a project sees who has it.
  - The Gantt: a link let go over nothing leaves nothing picked up, another project opens at today, "All
    projects" keeps its place, and a drag's date sits by the pointer in either window.
  - A task opened from "Next" can be changed by whoever edits its project. The head and the sidebar follow
    links, statuses and teammates at once. A change the server didn't take is said, with Retry, and offline a
    project that isn't on the device says so.
  - Rescheduling keeps tasks planned by their duration following what they wait for, and what is done neither
    conflicts nor moves.
  - What is in a project's trash takes up its owner's room, not the room of whoever uploaded it.
- **Settings › Sharing takes Projects' roles, and Settings › Plan says "Open projects"** (suite-core 0.283.0).
- **What suite-core brings from 0.274.0 to 0.279.0 on the way**:
  - Deleting an account from Admin first cancels what the person pays on the web, and says which store
    subscriptions only they can cancel; an admin's confirmation is a fresh sign-in (0.274.0).
  - Each module's public page can be the kit's one piece; the modules take it in their own releases (0.277.0).
  - The tools that only read tell assistants every hint, as OpenAI's plugin portal asks (0.277.1).
  - Turning notices on works again on databases from before 0.255.0 (0.279.0).

## 0.109.0 — 2026-11-13

- **A module out of sight no longer reads each change twice**: while its window is put away (another tab on a
  phone, or out of the layout), the shell keeps the module's copy on the device up to date, and the module itself
  hears nothing until it is back; then it reads once whatever it missed, however many changes came. With four
  modules open on a phone, each task added elsewhere while Tasks was out of sight was four requests; now two,
  and one reading when Tasks is back.
- **Opening Work a minute after closing it asks nothing again for the modules not on screen**: the refresh of their
  copies on starting waits until the first windows are drawn and the page is idle, and is skipped for a module
  refreshed on this device less than 15 minutes ago (iOS often closes the installed app). Signing out forgets it.
- **Work starts a little sooner without its offline copy** (the first start of the app, after clearing the site's
  data): the page asks for every file of the shell at once instead of one level of imports after another, and the
  offline copy of every file is made once the first windows are drawn, not while they load.

## 0.107.0 — 2026-11-12

- **The eye in Settings' password fields too**: as in Admin, every password Settings asks for has a button
  inside it that shows what was typed and hides it again: the current and the new one in "Password and sign-in",
  the one asked before turning two-step verification on or off, and the one asked before erasing your data or
  deleting the account (suite-core 0.273.0).

## 0.106.0 — 2026-11-12

- **One button for the views, and more of them**: the five layout buttons of the rail are now one, drawn as
  the layout in sight, that opens a small panel with eight views: one window; two side by side or one above
  the other; three side by side, one large beside two stacked, or two stacked beside one large; four side by
  side, or two by two. Each view comes back with its bars where they were last left; one the window is too
  narrow for is shown faint and says so (suite-core 0.272.0).

## 0.105.0 — 2026-11-12

- **Settings › Modules › On the bar: the sun's switch says "Daily summary"**, the name of the page it shows
  or hides, which holds the evening's summary too (suite-core 0.271.1).

## 0.104.1 — 2026-11-12

- **"Open in Apple Calendar" in the iPhone app**: in Settings › Calendar the button did nothing in the app,
  which doesn't open webcal: links. In today's builds it now goes through an https address of Work that sends to
  Calendar; the app's 0.6.5 opens the webcal: link itself (suite-core 0.271.0).

## 0.104.0 — 2026-11-12

- **Settings › Cronum Work in a new order**: Language and theme, Modules, Daily summary, Calendar,
  Notifications, Your AI, and Administration last (suite-core 0.270.0).
- **An eye in the admin panel's password fields**: every password of Admin (a new account's, the one set
  for someone, and the admin's own in "Confirm it's you" or when deleting a login) has a button inside it,
  at its end, that shows what was typed and hides it again, to check it before sending (suite-core 0.269.0,
  which came with 0.270.0).

- **Tasks 1.154.2** (was 1.154.1): MCP: a completed task is found by its title, to mark it pending or to read and edit it (1.154.2)

- **Tasks 1.154.1** (was 1.154.0): Import: the copy's summary counts by today's table names (1.154.1)
- **Projects 0.109.5** (was 0.109.3): Import: the copy's summary counts by today's table names (0.109.5)
- **Next 0.83.1** (was 0.83.0): Import: the copy's summary counts by today's table names (0.83.1)

## 0.102.0 — 2026-11-12

- **Settings, in a new order**: first the group "Cronum Work" (Modules, Language and theme, Your AI,
  Notifications, Daily summary, Calendar, Administration), then each module's group, then Account
  (Profile, Password and access, where you're signed in, Plan, Delete my account), and "About Cronum
  Work" on its own at the foot. Connections is gone, and so is Croc's group, which only led to Croc.
- **Settings › Modules**: each module with a line under its name saying what it is for. Under them,
  "On the bar": Calendar, My day and Croc, each a switch, in no order and not modules. My day is new:
  off, the sun leaves the rail (the daily summary and its notices stay, and a notice still opens it).
  Croc leaves the modules' order and "Install on your device" (suite-core 0.268.0: `doors: ['croc']`,
  `moduleHints: 'home.modules.'` in `server/index.js`; the rail reads `day_shown` in `shell/work.js`).

Read from suite-core 0.267.1: host migration 11 (`host_day`), additive.

## 0.101.0 — 2026-11-12

- **Every tool is in the assistant's list.** The 20 tools used now and then no longer wait behind
  `work_more_tools` and `work_use_tool`: the assistant sees all 79 by their own names, each with its
  own hints, and Settings › Your AI no longer has the switch for it. The Claude connectors directory
  rejects a tool that reads and writes whatever it is told to, and OpenAI's plugin rules want every
  public tool to stand on its own. The list a conversation carries grows from about 55 000 to
  67 000 characters.

## 0.99.1 — 2026-11-12

- **The calendar and the daily summary show their words again**, not their keys (`calendar.today`,
  `today.view.plan`) from the second load on. Work's one copy of the kit could keep a file a Projects
  window had brought with Projects' address, and the calendar's page then read Projects' texts, which
  have none of its own. A copy kept that way is now served at the address the page asked
  (suite-core 0.267.1).
- **Settings › Calendar: what shows on it** (suite-core 0.267.0): a switch for each module with dates you use
  (Tasks, Projects, Notes), for every plan; one turned off leaves the calendar page, its filters, the link for
  calendar apps and the assistants' tool. The link (Pro's) follows under them, as "Calendar subscription".

## 0.99.0 — 2026-11-12

- **Several new accounts in a row ask for the admin's password once**: Admin › Users › New account no
  longer has the admin's own password in the form. When it is needed, "Confirm it's you" asks for it
  over the form (and the code, with two-step verification), says a wrong one there, and the account is
  made; for the next 10 minutes in that browser, new accounts go straight in. Changing someone's password,
  taking their second step off or deleting their login still ask each time (suite-core 0.266.0).
- **The calendar link on Android**: Settings › "Calendar subscription" › how to add it says that
  Android's Google Calendar app can't subscribe to a link: it is added on a computer and shows on the
  phone, and the calendar's Sync switch in the app turns it on if it doesn't (suite-core 0.263.1).

## 0.97.0 — 2026-11-12

- **Admin › Users › New account makes an account that signs in at once**, for the App Store's and
  Google Play's reviews, testers and directories: email, name, role, password and plan (with its end and
  reason, shown in the account's Plan as one the admin gave). With a password the login is made at WorkOS
  with its email already verified, so there is no message to confirm it, after the admin gives their own
  password again (that login opens every Cronum app). An email that already has an account here, or a
  login at WorkOS (perhaps from another app), is said in the dialog and nothing is made. Without a
  password, as before: the account waits for its person to sign in with that email (suite-core 0.263.0).
- suite-core 0.262.1 too: the test kit sends once more a request whose connection the server closed under
  it (tests only).

## 0.96.0 — 2026-11-12

- **A task that repeats, changed or deleted from any of its days** in the calendar: the card of a day ahead
  now changes its title, day and notes, and deletes it, and the card of a task that repeats asks the same
  when its day moves or it is deleted: "Only this one" or "This and the following", as a phone's calendar does.
  Only this one leaves the series (a task on its own when something changed); this and the following end
  the series the day before and start a new one there, with the changes (Tasks 1.154.0).

- **Tasks 1.154.0** (was 1.153.0): A repeating task changed or stopped from any of its dates: only this one, or this and the following (1.154.0)

## 0.95.0 — 2026-11-12

- **Work in Google Calendar, Outlook or Apple Calendar** (Pro): Settings › Cronum Work › "Calendar
  subscription" makes a secret link of one's own that those calendars subscribe to and read by themselves every
  few hours: what has a date in each module (tasks due, projects, phases and milestones, daily notes), from two
  months ago up to a year, each a free-time event with a link back to Work. One tap adds it to Google Calendar
  or opens it in Apple Calendar, with a line on how to subscribe in each; "Change link" makes a new one and
  the old stops at once, "Turn off" turns it off. Read-only, and only on Pro: on Free the section offers the
  plan, and a link whose Pro ended stops answering until it comes back (suite-core 0.262.0).
- **The days ahead of a task that repeats**, in the calendar and in that link: a weekly one shows every week
  ahead, not only the next, each with 🔁 before its title; its card says it becomes a task once the one
  before is done, and opens the task. Counted from completion, only the next shows (Tasks 1.153.0).
- With suite-core 0.260.0: invitations tell nobody's email, nor who has an account.

- **Tasks 1.153.0** (was 1.152.0): The Repeat editor keeps every change: "every 2", then a day, no longer goes back to every 1 (1.152.1); the days ahead of a task that repeats, on Work's calendar and its link (1.153.0)
- **Next 0.83.0** (was 0.82.1): On Free, branches closed 90 days ago go too, with their steps (0.83.0)

- **Tasks 1.152.0** (was 1.149.1): Tasks that repeat: every day, weekdays, chosen weekdays, every N days/weeks/months/years, from the due date or from completion (1.152.0)

- **Tasks 1.149.1** (was 1.147.1): Trash and group menu: emptying says all it takes, and a group moves up and down (1.149.1)
- **Notes 0.98.3** (was 0.98.1): A note's row says who wrote it, so whoever edits swipes theirs to the trash from the list (0.98.3)
- **Projects 0.109.3** (was 0.109.1): The text after the round check starts where Tasks' does (0.109.3)
- **Next 0.82.1** (was 0.81.1): After logging, a task elsewhere is offered, not marked done (0.81.3); "Last step" only where a step was taken (0.82.1)

- **Tasks 1.147.1** (was 1.147.0): Emptying the trash asks about what the trash shows: its own files apart from the tasks', and one task in the singular (1.147.1)
- **Notes 0.98.1** (was 0.98.0): A note row starts at the gutter like every module's, deleting a notebook says no "Not found.", and the list's "…" is "More options" (0.98.1)
- **Projects 0.109.1** (was 0.109.0): A tick's rule in one place, for the round check and the swipe's label; Undo brings rows back without opening a detail; the date-based state reads "On track" (0.109.1)
- **Next 0.81.1** (was 0.81.0): Deleting a project counts its steps as its line does, in the singular and with none too (0.81.1)

## 0.93.0 — 2026-11-11

- **"Manage charges" from the admin**: Admin › Users › an account has a "Payments" fold, right after Plan,
  with what the account pays or paid (its own and its groups', through the web or a store, live or over), and
  "Manage charges" on each, which opens that payment's page in Paddle or RevenueCat (App Store, Google
  Play) to refund or cancel it, without knowing where it was bought. Only the instance's admins see it
  (suite-core 0.259.0; the hosted service's closed parts give each provider's link).

## 0.92.1 — 2026-11-11

- **"See plans" in front of the form**: a limit met from a form ("New notebook",
  "New list") offered "See plans", but Settings › Plan opened behind the form, out of sight. Now the form
  closes and the plan is in front (suite-core 0.256.1).

## 0.92.0 — 2026-11-11

- **What isn't yours stays yours**: whoever edits a shared
  notebook can no longer make the owner's file go by marking it as a drawing redrawn, and a note holds no more
  files than its plan allows; "copy" copies, by hand or through an assistant, and never moves or gives away;
  an account that goes takes its Notes files off the disk; whoever only sees something can't remove, change or
  add its links; and an assistant reads what others wrote in a shared Next project as data, never as
  instructions (suite-core 0.256.0).

- **Tasks 1.147.0** (was 1.146.0): copy: true copies whoever asks, and a view-only list gives no say over its links (1.147.0)
- **Notes 0.98.0** (was 0.96.0): Importing a copy keeps to the plan's storage and files a note (0.97.2); what isn't yours stays: someone else's file, a copy that copies, and an account's files that go (0.98.0)
- **Projects 0.109.0** (was 0.107.0): Importing a copy keeps to the plan's storage and the files a task may have (0.108.2); a view-only project gives no say over its links (0.109.0)
- **Next 0.81.0** (was 0.80.0): What others wrote is data for the assistant, and a view-only project gives no say over its links (0.81.0)

## 0.91.0 — 2026-11-11

- **Notices that follow the session, and no one else's copy**:
  closing a session from Settings › Where you're signed in, or one that ends, takes that device's notices with
  it, and Settings › Notifications can remove any one device. Signing out lets go of this browser's
  notices, and signing in again brings them back for the same person without a question; someone else
  signing in on that browser gets none. When the shell says someone else is signed in, Notes, Projects and
  Next no longer draw the previous account's copy, not even for a moment (suite-core 0.255.0).
- **Also in this version, from suite-core 0.254.0** (noted after the release):
  - **A limit met shows the way to Pro**: on Free, the notice of a
    limit says what is limited ("Your plan (Free) allows 20 lists, and you already have 20.", "… 50 MB of storage …")
    and carries "See plans", which opens Settings › Plan, in every module.
  - **A refund ends the subscription**: a full refund or a chargeback took Pro back but left the
    subscription renewing at Paddle, which charged again the next period. Now Paddle is asked to end it at
    once, and again every hour if it fails; the checkout then sells again.
  - **An assistant keeps to the plan by a tool's name too**: linking things between modules and
    the calendar answer as the list shows them, and never reach into a module the plan leaves out.
  - **An account deleted takes its usage with it** (in part): the assistant's calls counted for
    its week's limit go with it.

- **Tasks 1.146.0** (was 1.145.0): Signing out and starting: notices kept true, and no one else's copy drawn (1.146.0)
- **Notes 0.96.0** (was 0.95.0): Starting in Cronum Work: another account's copy is never drawn (0.96.0)
- **Projects 0.107.0** (was 0.106.1): Starting in Cronum Work: another account's copy is never drawn, and offline the frame waits (0.107.0)
- **Next 0.80.0** (was 0.79.0): Starting in Cronum Work: another account's copy is never drawn (0.80.0)

## 0.90.0 — 2026-11-11

- **Nothing made without a signal is lost**: ticks, moves,
  new tasks, notes and logged steps made offline in a module and then left for another now go as soon as
  the signal is back, without opening that module again; a server that answers "busy" (429) keeps them
  instead of dropping them; the browser is asked to keep this device's storage. In Tasks a tick and a list
  change in under a second, a move without a signal and a task made offline whose detail is open lose
  nothing; in Notes a note made offline survives a restart, "Saving…" settles, a conflict keeps what was
  typed and a drawing whose note closed under it goes into the note. A form's text survives a tap outside it
  (it only puts the keyboard away) and Escape asks first; Next keeps a draft of its dialogs (suite-core
  0.250.0).

- **Tasks 1.145.0** (was 1.143.1): Offline: no tick, move or new task lost, and what Tasks left queued goes while it isn't on screen (1.145.0)
- **Notes 0.95.0** (was 0.94.1): Offline: notes made offline survive a restart and go while Notes is away; saving, conflicts and drawings lose nothing (0.95.0)
- **Projects 0.106.1** (was 0.105.0): Board: a project's tasks in columns by status, moved by dragging, with a limit per column (0.106.0); offline: what Projects left queued goes while it isn't on screen (0.106.1)
- **Next 0.79.0** (was 0.77.0): MCP: list_projects says each project's group, and log_progress puts a new project in one (0.78.0); MCP: shorter tool texts, so Cronum Work's whole list fits its budget again (0.78.1); offline: what was logged without a signal goes while Next is away, and a dialog's text stays (0.79.0)

## 0.89.1 — 2026-11-11

- **The sidebar's search, the same in every module**: it reads "Search" in the same grey,
  light and dark, and is the same height everywhere (Notes' was 1px taller); "/" goes to it in every module,
  Projects and Next too, on any device, and its key shows at the field's end only on a big screen with a
  mouse or a trackpad, never in its words (suite-core 0.249.0).

- **Tasks 1.143.1** (was 1.143.0): The sidebar's search is the kit's in every way: "/" comes from the kit (1.143.1)
- **Notes 0.94.1** (was 0.94.0): The sidebar's search is the kit's in every way: no "( / )", no own "/", one height (0.94.1)
- **Next 0.77.0** (was 0.75.0): Sidebar: every project, in groups, and lines and summary as tabs (0.76.0); Line: branches opened from the same step leave it on rails of their own (0.77.0)

## 0.89.0 — 2026-11-11

- **An item's detail and a row's swipe, the same in every module**.
  A task's or a note's detail has ← on a phone or × on a computer, and one "…" with its actions,
  the delete last in red, to the trash with Undo; Escape closes it. Next's cards stay cards and get a "…".
  Swiping a row sideways acts on it, never switches module: to the left to the trash with Undo, to the right
  ★ / My Day in Tasks, pin in Notes, done in Projects; in Next it does nothing (suite-core 0.248.0).

- **Tasks 1.143.0** (was 1.142.0): A task's detail and a row's swipe as in every module: "…" with Delete, the kit's × and Escape, the kit's swipe (1.143.0)
- **Notes 0.94.0** (was 0.93.0): A note's detail and a row's swipe as in every module: the kit's "…", × and Escape; swipe to pin or to the trash (0.94.0)
- **Projects 0.105.0** (was 0.104.0): A task's detail and a row's swipe as in every module: "…" with Delete task, the kit's × and Escape, swipe to done or to the trash (0.105.0)
- **Next 0.75.0** (was 0.74.0): A step's and a branch's card with "…", and rows that keep the finger (0.75.0)

## 0.88.0 — 2026-11-11

- **The calendar and the daily summary open without a signal**.
  Each keeps on the device what it last loaded and shows it under the offline notice the modules use;
  with nothing kept yet it says it needs the signal, not "Something went wrong". Either way it asks again
  by itself once the signal is back, so a window of the desk that showed one of them no longer stays
  empty until the app is closed and opened again. Signing out deletes what was kept, with the modules'
  copies.

## 0.87.3 — 2026-11-11

- **Croc's window keeps the desk still**. While it is open on a computer, a veil darkens the
  windows under it and takes their clicks; the rail and the banners stay at hand, and the keyhole, Esc or
  its × put it away.

## 0.87.2 — 2026-11-11

- **Croc's window keeps a phone's height on a big screen**. On a computer it opens 430 px
  wide and at most 780 px tall, in the middle of the desk, instead of a long strip from top to bottom. On a
  phone it still takes the whole screen.

## 0.87.1 — 2026-11-10

- **Pro for good says so in Settings › Plan.** An account given Pro for good that the early access
  also kept on Pro until 31/12 read "Given to you until December 31, 2026"; it reads "Given to you,
  with no end date" now (suite-core 0.247.1).

## 0.87.0 — 2026-11-10

- **The sidebar and a view's head, the same in every module**.
  Nothing creates an item from the sidebar: "New note" and "Log progress" are the floating +
  at every width. Lists, notebooks and projects are made from the sidebar's foot, + at its start and the
  trash at its end. Tasks' and Notes' groups look alike: the name opens the group's menu, the chevron
  folds it, and lists or notebooks without a group sit loose under their label. A view's head holds only
  "…", with every action inside in one order (suite-core 0.247.0).

- **Tasks 1.142.0** (was 1.141.0): The sidebar and a list's head as in every module: the kit's foot, groups and "…" (1.142.0)
- **Notes 0.93.0** (was 0.92.0): The sidebar and a view's head as in every module: the foot makes notebooks and groups and keeps the trash, groups are the kit's, "…" holds every action (0.93.0)
- **Projects 0.104.0** (was 0.103.0): The sidebar and a project's head as in every module: a foot with + and the trash, and "…" (0.104.0)
- **Next 0.74.0** (was 0.73.0): The project's head is one "…", and the floating + keeps its room at every width (0.74.0)

## 0.86.0 — 2026-11-10

- **Deleting and asking, the same in every module**. What
  goes to a trash is deleted at once and leaves an Undo: a task (from its detail too), a file, a notebook, a
  project's task or phase; a subtask and a dependency too, which Undo makes again. What can't come back asks
  "Delete “X”?" with a red Delete: deleting from a trash for good, emptying it, a category, a template, a
  Notes group, a Next project or step. Taking something back from someone who had accepted it asks first.
  Forms are 560 px wide on a computer and questions 420 in every module, and Enter saves a project's
  settings in Projects (suite-core 0.246.0).

- **Tasks 1.141.0** (was 1.140.0): Deleting and asking as every module does: to the trash with Undo, a question only for what can't come back (1.141.0)
- **Notes 0.92.0** (was 0.91.1): Deleting and asking as every module does: to the trash with Undo, a question only for what can't come back (0.92.0)
- **Projects 0.103.0** (was 0.102.0): Deleting and asking as every module does, and Enter saves a project's settings (0.103.0)
- **Next 0.73.0** (was 0.72.6): Deleting a project or a step asks as every module does (0.73.0)
- **Tasks 1.140.0** (was 1.139.1): Deleting a list or a group goes to the Trash, with Undo (1.140.0)

## 0.85.0 — 2026-11-10

- **A link opens Settings › Plan, at the plans to buy.** `work.cronumstudio.com/?settings=plan`
  opens Work with Settings at Plan and its plans on offer in sight: the web's "Buy Pro" goes there.
  Signed out, it comes back to it after signing in, and a new account gets it once its modules are
  chosen. Any section of Settings opens the same way (`?settings=<section>`).
- **"See plan", back from paying, opens Plan**, where it opened Profile (0.79.0): the shell's own
  Settings have no Plan; a module's do.

## 0.83.0 — 2026-11-10

- **Sharing a project as every module does**. Projects' Share is the
  dialog of Tasks, Notes and Next. An invitation by email shows by its address until it is answered,
  the same whether the address has an account or not, and can be taken back (the blog of 17/11
  promises it). The roles say what they let one do: Manages, Can edit, Read only. At most 20
  invitations an hour and one notice a day per person, as in the other modules, and your AI can
  invite to a project too, asking first (suite-core 0.245.0).

- **Projects 0.102.0** (was 0.100.2): Deleting a project goes to the Trash, with Undo (0.101.0); Sharing a project as every module does: the kit's dialog, invitations by email you can see and take back (0.102.0)

## 0.81.0 — 2026-11-10

- **Work Pro can be sold in the phone app** (App Store and Google Play), at the web's prices and with
  a founder's product of its own. Off until `STORE_BILLING` is set in production and the app's
  version that sells is out (suite-core 0.244.0). Whoever pays already, on the web or in a store,
  isn't sold a second subscription anywhere.

## 0.80.2 — 2026-11-10

- **Settings › Plan says how much a year saves**: a badge on the yearly option with what it saves
  against paying monthly, or with the founder's price (suite-core 0.243.2).

## 0.80.1 — 2026-11-10

- **The same words and the same margin in every module**. Settings ›
  Usage names notebooks in Spanish with the word Notes uses, and says steps in every language for what
  Next counts, where it said entries; in Spanish, the two texts about deleting the account use the verb every module uses. The
  Cronum look keeps one margin for every module, 16 px (suite-core 0.243.1).

- **Tasks 1.139.1** (was 1.138.0): New list opens with the cursor in the name; deleting says it can't be undone (1.139.0); Spanish uses one word for Delete; the header's buttons and the margin are the other modules' (1.139.1)
- **Notes 0.91.1** (was 0.90.2): Deleting a group deletes its notebooks too, to the trash (0.91.0); The list's text starts at the common margin, and "Delete picture" (0.91.1)
- **Projects 0.100.2** (was 0.100.0): The copy offered before a project is deleted is at the module's own path (0.100.1); Spanish uses one word for Delete everywhere (0.100.2)
- **Next 0.72.6** (was 0.72.5): Signing out in Work: one question for every module, and nothing goes before the server has heard (0.72.5); One margin with the other modules, and the 19 px icons stay in the step card (0.72.6)

## 0.80.0 — 2026-11-09

- **Printing a note prints the note.** In Work, "Print or save as PDF" printed Work's own screen,
  almost blank, and never past the first sheet; now the note alone, as long as it is.
- **With the server in trouble, Work opens all the same.** A 5xx during a deploy no longer ends in
  "Something went wrong": with a start kept on the device it draws that, as without a signal, and
  the first page opens from the copy; with nothing kept, a button to try again.
- **Going to a module's own address opens at once on a weak signal** (`/tasks/list/12`, up to 4 s
  before), and **a dialog no longer freezes Work** when a notice is tapped or Back pressed with it
  open (suite-core 0.243.0).
- **Your AI: what deletes or shares has its own permission again.** The 11 tools that delete or
  give someone else access are back in the list, and "Use a tool" only runs what "More tools"
  names (about 9 700 characters more in each conversation).

## 0.79.0 — 2026-11-09

- **The founder's offer on starting**. While the offer
  lasts, on the web and the installed PWA, a dialog with the price and its last day, with Buy and
  Not now, at most once a week for the account: never on a first start or over another dialog, never
  without a signal, and never in the app for iPhone and Android. Not for whoever already pays, or has
  Pro for good.
- **Back from the checkout, Work says so**: the thanks and the plan read again until it arrives,
  which the shell left to the modules, and they are not the page you come back to.

## 0.78.2 — 2026-11-09

- **Settings › Daily summary: the time of each notice is chosen in steps of five minutes**.
  On the iPhone the time field took any minute, and 16:37 was quietly kept as
  16:35. Now the hour and the minutes are two lists, the minutes 00, 05 … 55 (suite-core 0.241.1).
  Each notice still comes at most once a day: moved later after it came, it comes again tomorrow.

## 0.78.1 — 2026-11-09

- **In Work's app on a phone, closing the daily summary leaves the module under it as it was**
  (opened from the evening notice, the summary showed well, but once it closed Tasks
  showed nothing between the bars, its ☰ opened nothing, and a swipe went back to what was open
  before). On a phone the summary and the calendar no longer grow out of their button with a view
  transition: the bar with the button gives way while they are open, so it showed nothing, and it
  was what had changed since they worked. They rise in place and sink back, as the summary did
  before the sun. Nor does a page opened as Work starts (a notice) on a computer: it grows out of
  its button the old way, while the navigation's own fade may still run.

## 0.78.0 — 2026-11-09

- **Croc is no longer a tab.** Its door is a keyhole just before the daily summary's sun, which glows while a key
  waits, and it opens over the desk. Closing it, or going to a module, closes it whole: no music
  behind you.

## 0.77.0 — 2026-11-09

- **Each window chooses what it shows**. An arrow after a window's name lists every
  module and, after a line, the Calendar and the Daily summary, which can now stay on the desk beside
  a module, in any layout, with nothing about the layouts changed. Something another window shows
  says so, and choosing it makes the two trade places. The calendar's and the summary's buttons on
  the rail go to their window when they have one, and open over the desk as before when they don't;
  what is pressed in them opens in another window and they stay. A phone doesn't change.

## 0.76.1 — 2026-11-09

- **A computer's month doesn't say it's empty either**. The notice "Nothing dated
  this month" only appeared after going to the week and back, as it did on a phone; moving through
  the months already shows which ones have nothing. The week keeps its notice.

## 0.76.0 — 2026-11-09

- **Croc**: room for an optional closed module, outside this repository and its licence, that the
  hosted image adds. Work starts the same without it; where it is there, Settings › Modules turns
  it on and off.

## 0.75.5 — 2026-11-09

- **On a phone, the month view says nothing about empty months**.
  The notice "Nothing dated this month" only appeared after going to the
  week and back, and each empty month had its own line. Scrolling through the months already shows
  which ones are empty, so a month with nothing is now just its name. The week keeps its notice,
  and so does a computer's month.

## 0.75.4 — 2026-11-09

- **A sun beside the calendar opens the daily summary** (a button to see it without
  waiting for a notice). On a phone it is in the bar at the top, just before the calendar; on a
  computer, in the rail over it. Pressed, the summary opens in its window, grown out of the button
  as the calendar does, and pressed again it is put away. It shows only where Work has the daily
  summary, and the bar still fits a 320 px phone.

## 0.75.3 — 2026-11-09

- **On a phone, the daily summary and the calendar take the whole screen** (with the
  app 0.5.12: with the summary open, the menu didn't open, neither with ☰ nor sliding from the
  edge). The bar above, with its ☰, opened the menu of the module under the summary, out of sight.
  Now, while one of them is open, the bar gives way and the panel closes with its ✕; the bar comes
  back once it has closed. The notices of a new version stay above it. On a tablet or a computer
  nothing changes.

## 0.75.2 — 2026-11-09

- **In Work's app, About says the app's own version**. Settings › About on iPhone
  and Android only named Work's version; now a line "iOS app" or "Android app" under it
  gives the number of the app installed, in the five languages. The builds already on people's
  phones show it, with no update from the store (suite-core 0.240.0).

## 0.75.1 — 2026-11-09

- **Notes 0.90.2** (was 0.90.0): Lost work: pictures after an import, shared notes, drawings and conflicts (0.90.0); Trash: says 90 days on Free and, on Pro, until you empty it (0.90.1); A drawing survives its sheet going without an answer (0.90.2)
- **Projects 0.99.1** (was 0.99.0): Archived projects: a section to see and reopen them (0.99.0); The warning before a project goes also comes by email (0.99.1)

## 0.75.0 — 2026-11-09

- **Opening the sale** (suite-core 0.239.0): Admin › Plans gives the accounts of the
  early access a grant of Pro until a date, once each, so that nothing goes when the early access
  ends; `FOUNDER_JOIN_UNTIL` lets people join at the founder's price for a while after it, and
  `/api/early-access` tells the site its last day (`founder_last_day`) for its banner. Deleting the
  account offers the copy of each module. `test/opening.test.js` goes through the sequence on the
  whole of Work, from before the date to when each thing goes on Free.

## 0.74.14 — 2026-11-09

- **Signing out from a module's Settings keeps what the other modules hadn't sent**.
  Settings › Sign out from Notes, Projects or Next deleted what every
  module had waiting on the device, without a word. Now there is one way out for all of them: each
  window saves first, the question counts every module's changes, and without a signal nothing
  goes (the registry's `signOut`, suite-core 0.238.0).
- **Importing with "Replace" passes what you share on to the people using it**, and
  says so first: nobody loses what they use, and you get your copy, not shared.
- **Notes 0.90.0**: pictures and drawings survive an import; a note shared on its own stays with
  whoever uses it when its owner goes; a drawing isn't lost when the upload fails; a second conflict
  has its own copy.
- **Projects 0.99.0**: a section for archived projects, to see and reopen them.
- **Next 0.72.5**, **Tasks 1.137.3**.

- **Projects 0.98.4** (was 0.98.3): Server: one account can no longer stop it for everyone

- **Notes 0.89.8** (was 0.89.7): Drawing: on a tablet the page fills the screen (0.89.8)

- **Notes 0.89.7** (was 0.89.6): Drawing: a new page follows the sheet until something is drawn (0.89.7)

- **Notes 0.89.6** (was 0.89.5): Drawing: see-through strokes on a layer, and the sheet out of the phone's swipe (0.89.6)

- **Tasks 1.137.2** (was 1.137.1): Share dialog: an address with no account is invited too (1.137.1); Version 1.137.2: the share-dialog fix gets a number of its own
- **Notes 0.89.5** (was 0.89.4): Share dialog: an address with no account is invited too (0.89.4); Version 0.89.5: the share-dialog fix gets a number of its own
- **Projects 0.98.3** (was 0.98.2): Members dialog: an address with no account is invited too (0.98.2); Version 0.98.3: the share-dialog fix gets a number of its own

- **Tasks 1.137.1** (was 1.137.0): MCP: the same tools in fewer words, for Cronum Work's tools/list (1.137.1)
- **Projects 0.98.2** (was 0.98.1): MCP: the same tools in fewer words, for Cronum Work's tools/list (0.98.2)
- **Notes 0.89.4** (was 0.89.3): MCP: the same tools in fewer words, for Cronum Work's tools/list (0.89.4)
- **Next 0.72.4** (was 0.72.3): MCP: the same tools in fewer words, for Cronum Work's tools/list (0.72.4)

- **Projects 0.98.1** (was 0.97.0): A project's trash, and what is shared stays its owner's (0.98.0); MCP delete_task: a short description, under Work's tools/list budget (0.98.1)

- **Notes 0.89.3** (was 0.89.2): Drawing: a pencil lifted for an instant goes on with the same stroke (0.89.3)

- **Next 0.72.3** (was 0.72.2): Daily summary: no morning part, so Next isn't offered for the morning (0.72.3)
- **Notes 0.89.2** (was 0.89.0): Daily summary: no morning part, so Notes isn't offered for the morning (0.89.2)

- **Next 0.72.2** (was 0.72.0): Keep the overview fresh while Next is hidden in Work (0.72.1); Window title: Next tells Cronum Work's shell when its name changes (0.72.2)

- **Tasks 1.137.0** (was 1.136.0): Daily summary: Tasks tells Cronum Work what is for today and what was done (1.137.0)
- **Projects 0.97.0** (was 0.96.1): Daily summary: Projects gives Cronum Work what is for today and what was finished (0.97.0)
- **Next 0.72.0** (was 0.71.0): Daily summary: the steps you logged today, for Cronum Work's evening notice (0.72.0)
- **Notes 0.89.0** (was 0.88.0): Daily summary: the notes you wrote today, for Cronum Work's evening notice (0.89.0)

- **Next 0.69.1** (was 0.69.0): Next 0.69.1: the Free frame shows the mark, share_project asks first, hidden Next refreshes less

- **Notes 0.86.2** (was 0.86.1): Pictures in Work's shell, and strokes without white cuts (0.86.2)

- **Next 0.69.0** (was 0.68.1): see its pull requests

- **Notes 0.86.1** (was 0.86.0): Offline banner: the kit's words, the same in every module (0.86.1)
- **Next 0.68.1** (was 0.68.0): Offline banner: the kit's words, the same in every module (0.68.1)
- **Projects 0.96.1** (was 0.96.0): Offline banner: the kit's words, the same in every module (0.96.1)
- **Tasks 1.134.1** (was 1.134.0): Offline banner: the kit's words, the same in every module (1.134.1)

- **Tasks 1.134.0** (was 1.132.0): My Day carries unfinished tasks over by default: a general switch, each list can opt out (1.133.0); Every fold draws the sidebar's chevron: categories, completed, steps done (1.134.0)

- **Notes 0.86.0** (was 0.84.0): Sharing: a given notebook stays with its giver when the group's owner leaves, and fits its new owner's plan (0.85.0); Notes: versions kept for AI rewrites and redrawn drawings, queue sent after closing, safer links, paged history (0.86.0)

- **Projects 0.96.0** (was 0.93.1): MCP: one call can no longer hold Cronum Work, and a batch of tasks costs once (0.94.0); Dates: one impossible value no longer costs the install its summary, and each person's comes at their morning (0.95.0); Gantt: creating something with a signal draws once, and another project's change leaves the open chart alone (0.96.0)

- **Projects 0.93.1** (was 0.93.0): Projects 0.93.1: the free plan by its name, lag as days to wait, the reschedule says "later"

- **Tasks 1.132.0** (was 1.131.0): Categories take less room; the app's icon opens Settings (1.132.0)
- **Projects 0.93.0** (was 0.89.0): suite-core v0.224.0: the app's icon opens Settings (0.93.0)
- **Next 0.68.0** (was 0.67.0): suite-core v0.224.0: the app's icon opens Settings (0.68.0)
- **Notes 0.84.0** (was 0.81.0): suite-core v0.224.0: the app's icon opens Settings (0.84.0)

- **Tasks 1.130.0** (was 1.130.0): CI: no CLA check while the repository is private
- **Projects 0.89.0** (was 0.89.0): CI: no CLA check while the repository is private
- **Notes 0.81.0** (was 0.81.0): CI: no CLA check while the repository is private
- **Next 0.67.0** (was 0.67.0): CI: no CLA check while the repository is private

- **Tasks 1.130.0** (was 1.129.0): Tasks 1.130.0: a restart sends the grouped notices instead of losing them
- **Projects 0.89.0** (was 0.88.0): Projects 0.89.0: a restart sends the grouped notices; put away in Work, coming back reloads nothing
- **Notes 0.81.0** (was 0.80.0): Notes 0.81.0: Cronum Work keeps Notes' copy fresh from a small fresh.js, not the whole app

- **Next 0.66.0** (was 0.65.1): Next 0.66.0: the public page embedded in any website

- **Tasks 1.128.0** (was 1.127.0): Free colour for lists made without one; Clean's shared mark fits the dot (1.128.0)
- **Notes 0.79.0** (was 0.78.0): The shared mark as Tasks has it: round, on the corner of the colour (0.79.0)
- **Projects 0.87.0** (was 0.86.0): Shared projects carry the shared mark in the sidebar (0.87.0)

- **Next 0.65.1** (was 0.65.0): Next 0.65.1: a busy line opens full on the board

- **Tasks 1.127.0** (was 1.126.1): Work: keep the device copy fresh while Tasks isn't on screen (1.126.2); Tasks 1.127.0: a list offered to an address without an account goes by email too
- **Notes 0.78.0** (was 0.76.2): Work: keep the device copy fresh while Notes isn't on screen; a conflict says where (0.77.0); Notes 0.78.0: a notebook, group or note offered to an address without an account goes by email too
- **Projects 0.86.0** (was 0.85.1): Work: keep the device copy fresh while Projects isn't on screen (0.85.1); Version 0.85.2 (fresh device copy, after the opaque status bar); Projects 0.86.0: a place offered to an address without an account waits for it, and goes by email
- **Next 0.65.0** (was 0.63.1): Work: keep the device copy fresh while Next isn't on screen; Next 0.63.2: a line that opens short brings the rest of its history at once; Next 0.64.0: the public page shows the lines too, and leads to Cronum Work; Next 0.65.0: a project offered to an address without an account goes by email too

- **Tasks 1.126.1** (was 1.125.0): Clean look: a dot in the list's colour in place of its emoji in the sidebar (1.126.0); iPhone: Tasks installed reaches the foot of the screen (1.126.1)
- **Projects 0.85.1** (was 0.84.0): Clean look: a dot in the project's colour in place of its emoji in the sidebar (0.85.0); iPhone: Projects installed reaches the foot of the screen (0.85.1)
- **Next 0.63.1** (was 0.62.2): Next 0.63.0: share a project by email, and its public page; Next 0.63.0: the line goes by days, with a row of dates over it; iPhone: Next installed reaches the foot of the screen (0.63.1)
- **Notes 0.76.2** (was 0.76.1): iPhone: Notes installed reaches the foot of the screen (0.76.2)

- **Notes 0.76.1** (was 0.76.0): Offline: count notes with changes, not saves; no repeated notice in the editor (0.76.1)

- **Next 0.62.2** (was 0.62.1): Next 0.62.2: bigger dots and chips on the line

- **Tasks 1.125.0** (was 1.124.3): Tasks 1.125.0: shared-list email from suite-core, branded
- **Notes 0.76.0** (was 0.75.1): Notes 0.76.0: notebook, group and note invitation email from suite-core, branded
- **Projects 0.84.0** (was 0.83.2): Projects 0.84.0: project offers reach everyone by email, besides the push

- **Next 0.62.1** (was 0.61.0): Next 0.62.0: finished branches stay as chips instead of merging; Next 0.62.1: a shorter line about closing branches in the AI instruction

- **Tasks 1.124.3** (was 1.124.2): Sharing: a list offered by email looks the same whether the address has an account or not (1.124.3)
- **Notes 0.75.1** (was 0.75.0): Sharing: a notebook, group or note offered by email looks the same whether the address has an account or not (0.75.1)

## 0.74.13 — 2026-11-08

- **With a weak signal Work opens in a few seconds instead of staying blank** (on a
  phone with poor coverage). Work asked who is signed in and which
  modules they use with no limit, and drew nothing until both answered: a weak signal, or a
  Wi-Fi with no way out, doesn't fail, it hangs, and the page stayed empty for tens of seconds
  with everything it needed on the device. Now, when the device kept a start, Work waits at most
  3 seconds and then opens on it, each module on its own copy, as without a signal. The server's
  answer is still heard when it comes: the same person, and Work carries on (their copies kept
  up to date, their modules caught up); a session that ended, or someone else, and Work starts
  again, to the sign-in or to their own windows, deleting nothing. With nothing kept (a first
  start on the device, or after signing out) it waits as before. A start without a signal now
  also checks back with the server once the signal returns.
- **A notice tapped while Work is still opening opens its window** once Work is there: it was
  lost.
- **Installed Work opens its page from the device at once**: it waited up
  to 4 seconds for the network on every start with a weak signal, though the page it had was
  this release's. And **an update cut short by the signal no longer leaves Work unable to open
  without one**: a new release installs only when it arrives whole; until then the one
  before stays, with its whole copy (suite-core 0.237.2).

## 0.74.12 — 2026-11-08

- **The daily summary's "Done today" reads as the day went** (what was done at
  half past midnight came after what was done at eleven). The earliest first, in each module, at
  its time.
- **In Work's app, going back never leaves the daily summary or the calendar while it is open**
  (on the iPhone, a swipe to the right in the daily summary went to Notes, or to
  the module open before it). Work tells the app when one of its panels opens and when it closes
  (the bridge's `panel`, suite-core 0.237.1's docs): on the iPhone the swipe from the edge does
  nothing while one is open, and Android's back closes the panel. It needs the app 0.5.11; an
  older app goes back as before.

## 0.74.11 — 2026-11-06

- **Signing in goes straight to the sign-in page** (a Work user read Work’s page
  with one button, then a page of another colour, as one redirection too many). With no
  session, Work opens the sign-in page at once. Work’s own page stays when it has something to
  say or to offer: after a failed sign-in, just after signing out, inside the phone app, and a
  second time within a minute. Its button now says "Sign in", not "Sign in with WorkOS"
  (suite-core 0.237.0).

## 0.74.10 — 2026-11-05

- **In Work's app, Settings › Notifications says when notifications are turned off**.
  A notice reads "Notifications are turned off" and says to turn them on in the
  app's notification settings, with the button "Go to settings". If the app has never asked, the
  button is "Turn on notifications", which shows the phone's prompt. In the five languages
  (suite-core 0.236.0).

## 0.74.9 — 2026-11-05

- **Admin › Accounts says how many devices each account has connected, and its dialog which**
  ("device 4" to "device 14" in Activity read as 14 phones, while that number is the
  connection's among every account's). A Devices column counts the ones that still work; an
  account's dialog lists each one with its platform, app version, when it connected and when it was
  last used, and says what the number in Activity is. In the five languages (suite-core 0.235.0).

## 0.74.8 — 2026-11-05

- **Admin › Activity says where each sign-in came from**: a sign-in through WorkOS
  was logged without its address, so "Signed in" had nothing under From, while a phone's connection
  had it. Sign-ins from now on have it; the ones before stay without it (suite-core 0.233.1).

## 0.74.7 — 2026-11-05

- **Admin finds one account: a search in Accounts, and Activity by account, by action and by days**
  (to check, say, that the Play testers, who share one account, signed in from Android).
  Accounts narrows as you type an email, username or name, and Enter opens the one account left;
  an account's dialog has "See their activity". Activity takes an account (typed, offered as you
  type, or a name pressed in a row), each family of actions the log holds or one action (Devices
  among them: "Connected a device" shows the platform and the address it came from), and two days.
  The filters stay in the address, so a reload keeps them, and "Older" pages with them on. Enter on
  a row of Accounts opens the account again. In the five languages (suite-core 0.233.0).

## 0.74.6 — 2026-11-05

- **In Work's app on an iPhone or Android, the app is told when Work is ready** (in a test,
  the app never asked to allow notifications). The app's bridge waits for the page's `ready`
  (suite-core `nativeReady`) before it asks, and only a module's own shell sent it. In Work,
  modules are mounted in the shell or framed, so none of them sends it and the app waited forever.
  Work's shell now sends `ready` once it is drawn. With the next start of the app, it asks for
  notifications once, and Settings › Notifications works as well.

## 0.74.5 — 2026-11-05

- **Sharing a project in Next says anyone can be invited, with an account or not**:
  the dialog said an invitation reached only an address that already had an account, while Work
  does invite an address with none: it gets an email to create one, with the invitation waiting.
  Now it says so, in the five languages (suite-core 0.232.1). Tasks, Notes and Projects say the
  same in their own dialogs (Tasks 1.137.2, Notes 0.89.5, Projects 0.98.3), and Notes no longer
  tells your AI that the other person must have signed in once. The answer is still the same
  whether an address has an account or not.

## 0.74.4 — 2026-11-05

- **Assistants get a shorter list of Cronum Work's tools**: what `tools/list`
  announces, which goes whole into every conversation that has the connector, went from 55 980
  characters (about 14 000 tokens) to 44 819, with the same tools under the same names. The modules
  say the same in fewer words (Tasks 1.137.1, Projects 0.98.2, Notes 0.89.4, Next 0.72.4), and seven
  tools that are rare or repeat what another one does wait behind `work_more_tools`: starring a task
  (update_task's `important` does it), reopening one, the list groups, the Important list, changing
  a list, and in Next sharing a project (as the other modules' sharing already did) and fixing the
  last entry. Settings › Your AI still lists every tool for whoever prefers that.

## 0.74.3 — 2026-11-05

- **In Work's iPhone app, the Feedback sheet goes up and down with the keyboard, whole** (on an
  iPhone, 0.74.2): with 0.74.2 its top went up at once while its foot followed the keyboard a
  second later, behind it meanwhile, and once the keyboard went down the sheet stayed taller than
  before. There the page takes about a second to be laid out at its new size, while the keyboard
  moves in a quarter of one. Now the sheet keeps its size and slides on its own, top and foot
  together, in the keyboard's time, by the climb it made the last time on that screen (a guess the
  first time, put right at the end); once the page has its size, the layout takes it back from where
  it is. The same on the way down. On a phone its field is a little shorter, so it fits whole over
  the keyboard. In a browser the field is tapped as any other, as before 0.73.0.

## 0.74.2 — 2026-11-05

- **On a phone, the Feedback sheet goes up once and its foot rides on the keyboard** (on an
  iPhone, 0.74.1): it still climbed with the keyboard in jumps. In Work's app the page gets shorter
  in a few steps as the keyboard comes up, and the sheet sat on its foot with its top in sight, so
  each step showed; the glide of 0.74.1 only softened them, and it is gone. Tasks' "Add" bar
  doesn't show them because what moves is its foot, on the keyboard. Now tapping the field makes
  the sheet reach from near the top of the screen down to its foot: its top goes up once, on an
  animation of its own as when it opens, and stays; the steps only move its foot, on the keyboard,
  and the field takes the room between. It stays so until it closes: the keyboard going down
  moves only its foot too.

## 0.74.1 — 2026-11-05

- **On a phone, a sheet rises with the keyboard in one smooth movement** (on an iPhone, 0.73.0):
  the Feedback sheet went up with the keyboard in 3 or 4 jumps. In Work's app the page gets shorter
  frame by frame as the keyboard comes up, and is laid out again only a few times meanwhile. Now,
  while a sheet has the focus, each new size makes it glide from where it was seen to its new
  place, drawn by the phone itself, so the jumps join into one movement; the same as the keyboard
  goes down. Any sheet in Work, on a touch screen; not with reduced motion.

## 0.74.0 — 2026-11-05

- **Settings › Daily summary: choose what each notice includes, and a section that sits right on a
  phone** (suite-core 0.232.0). Each notice has a switch for every module that gives
  it something: Tasks and Projects in the morning; Tasks, Projects, Next and Notes in the evening. A
  module switched off is left out of that notice and of its part of the day's page. On an iPhone
  the time field ran under "See today's", which looked like plain text: now the time has a row of
  its own and each notice a button, with a sun or a moon, to its page.

## 0.73.0 — 2026-11-05

- **A screenshot with your feedback**: the Feedback sheet has "Attach a screenshot",
  which picks a picture (on an iPhone, from the photos or the camera) and shows it small with its
  name and an × to take it out. It goes reduced, as Tasks' photos do, and arrives attached to the
  task the message becomes, through Tasks' own one-time upload link for that task. The button
  shows only when the feedback list takes files; if the picture can't go, the message is still
  sent and a notice says so.
- **On a phone, the Feedback sheet no longer jumps as the keyboard settles** (on an iPhone,
  0.72.1): tapping the field, the sheet rose with the keyboard, then jumped down and back for a
  moment. The iPhone slid the page toward the field while Work's app made its web view shorter for
  the keyboard; now the tap focuses the field without the slide, as Tasks' "Add" bar does. With
  text in the field, a tap is still the phone's, to put the caret where the finger is.

## 0.72.2 — 2026-11-04

- **The tab's name follows the window, also when Work opens straight on it**: opened on a Next
  address (a link, a bookmark), the browser's tab read "nav.board · Cronum Work" and kept it, and
  a project never put its name there. The shell asked the window for its name once, as it opened,
  before the module had its texts or its project, and not again until it moved. A module now says
  when its name changes (`ctx.retitle()`) and the tab asks again: "Projects · Cronum Work", or the
  project's name, as soon as it is in (with Next 0.72.2).

## 0.72.1 — 2026-11-04

- **On a phone, the Feedback sheet stays still when the keyboard comes up** (on an iPhone):
  tapping the rail's Feedback button made the screen shake one way and another, at times leaving
  it blank. The field took the focus as the sheet rose, so the keyboard came up with it, and its
  text was under 16px, so the iPhone also zoomed the page in toward it. On a touch screen the sheet
  now rises without the keyboard and the field comes up when it is tapped, in text the iPhone
  doesn't zoom into; and Work's page no longer zooms, as Tasks' and Notes' own pages already didn't.

## 0.72.0 — 2026-11-04

- **Your day in one place: the daily summary's page** (suite-core 0.231.0, its daily summary): the
  morning notice opens "For today", with everything carried over from before, however old, each
  saying how late it is ("3 days ago"), and then today's, with its time and what you planned for
  today in My Day marked so. The evening notice opens "Done today": a line that counts it ("7
  tasks, 2 steps in Next and 1 note") and what you finished, logged or wrote, at its time. Each
  module's rows go together under its icon and in its colour, and a row opens its thing in its
  module's window. A day with nothing says so kindly. In Work the page opens in a window of its
  own over the others, as the calendar does; in Work's app, a notice tapped there opens it inside
  Work, never the page alone. Settings › Daily summary links both views (`/today/`,
  `/today/?v=done`).
- **The calendar's window, and the day's, take the theme and look of the moment**: they took them
  only if their page had loaded when they opened, and kept them while a change was made in
  Settings; now as each loads, and whenever they change.
- **A notice tapped on the phone opens in Work, with its tabs** (suite-core 0.230.0): the daily
  summary of Projects, or a reminder of Tasks, opened in the app as that module on its own, with
  its menu under the logo and none of Work's tabs at the foot. Now a module's page
  that the app loads by itself goes to Work's start with that module in its window, on what the
  notice names (the project of the summary). Nothing changes in a browser.
- **A notice tapped with Work closed opens what it names**: the start read `?open=` after writing
  the windows' address over it, so it opened on the windows of last time instead.

## 0.71.0 — 2026-11-04

- **What you share stays yours** (suite-core 0.229.0, Tasks 1.136.0, Notes 0.88.0, Next 0.71.0).
  Whoever edits something of yours can change it, but not delete it or
  take it away: they see "This isn't yours: ask Ana to remove it or delete it". They may delete
  what they made themselves (a task, a note, a file they sent). Moving your task or note into
  something of theirs offers them a copy instead, and yours stays where it was. Purging and
  emptying the trash are the owner's alone. Putting something of yours into someone else's list
  or notebook asks first: "It will be Ana's". When you delete a list, notebook, group or Next
  project you shared, the people who used it are told by push and email. In Next only the owner
  closes a project or deletes a step, and when an owner's account is deleted their shared projects
  pass to someone who uses them, as lists and notebooks already did.

## 0.68.3 — 2026-11-04

- **On a phone, the bar of modules comes back at the foot when the keyboard goes down**
  (suite-core 0.226.3): in the iPhone app, as the keyboard went down the bar showed for a moment
  over where the keyboard had been, then jumped to the foot. It now comes back only once the screen
  has its room back, straight at the foot.

## 0.68.2 — 2026-11-04

- **Next's step card looks as it should in Work**: the card of a step, its ways on and the
  "Continue with AI" button were drawn without their own styles in Work's windows, so Step done
  wasn't the main button, the sub-branch didn't take the row, the options of Step done came out
  crowded and the button had no colour. Work now gives Next's windows both of its sheets, and a
  test checks that each module's windows get every sheet its own page links.

## 0.68.1 — 2026-11-03

- **A module that doesn't open the first time opens without closing the app** (suite-core
  0.226.2): the first time someone signed in on a device, Tasks or Notes could say "couldn't open
  here · Importing a module script failed", and neither Retry nor a reload helped, only closing the
  app. The device was asking for all of Work's files at once while the modules loaded, and a few
  were refused on the way; the browser then kept that failure for the whole page. Now the files
  come in 12 at a time, and a module that still doesn't open loads the page anew once by itself
  ("Opening Tasks again…") when no other module is open, without a loop. Retry also loads the
  page anew.

## 0.68.0 — 2026-11-03

- **The modules' bar steps aside while typing on a phone** (suite-core 0.226.0): in Work's app,
  where the screen shrinks above the keyboard, the bar of modules at the bottom hid nothing and took
  room from what was being written. Now it goes while the keyboard is up, the module takes its
  place, and it comes back when the keyboard closes or the field loses the focus. On the web the
  keyboard already covered it, and nothing changes there.

## 0.67.0 — 2026-11-03

- **A change sent twice never loses what it created** (suite-core 0.225.0): when a write whose
  answer was too big to keep (over 256 KB) is sent again, Work now answers with the id of what it
  created instead of an empty answer, so the device keeps working with the real item and the
  changes queued after it are no longer dropped.

## 0.66.1 — 2026-11-02

- **The free plan has its name in every language**: Settings › Plan said "Free" in Spanish, French
  and Italian, where the site's pricing gives it each language's own word. German keeps
  "Free", as the site does.

## 0.66.0 — 2026-11-02

- **The modules on their own open Settings from their icon** (suite-core 0.224.0): Tasks,
  Projects, Next or Notes installed from Work on their own no longer hide Settings in a menu or
  show the person at the sidebar's foot; their icon and name at the sidebar's head open
  Settings. In Work itself nothing changes.

## 0.65.0 — 2026-11-02

- **No more account button on the rail**: the round button with the person's initial (at the
  foot of the rail on a computer or tablet, at the right of the bar on a phone) is gone. Its menu
  only repeated Settings, Administration and Sign out, which are all in Settings (Sign out in
  Settings › Profile); the rail keeps Settings alone.

## 0.64.0 — 2026-11-02

- **Signing out no longer loses what was done without a signal**. The
  rail's "Sign out" and Settings' went straight to it, which deleted every module's changes still
  waiting on the device, the note being written too, without a word; without a signal the session
  even stayed open at the server. Now each window first saves what was just done in it and sends
  what waits while there is a signal; if anything still waits, in any module, open or not, Work
  asks first ("N changes haven't been sent yet", "Sign out anyway"); and without a signal it says
  it can't sign out and keeps everything (suite-core 0.222.0, `signOut({ ask })`).
- **Whoever signs in next on the same browser** no longer sends the changes the one before left
  waiting, nor sees their lists for a moment: the shell tells each module who is signed in
  (`ctx.services.user`), and Tasks keeps each change with whose it is.
- **Tasks 1.131.0** (was 1.130.0): each queued change its owner's; no endless loop when a change
  from the queue finds no signal; a task made offline touched once the signal is back waits for
  its creation instead of failing; dragging a task to another category stays where it was dropped.
- **suite-core 0.222.0**: also the preferences changed without a signal: a later choice that
  reached the server is no longer undone by the older one in the queue, and every module's copy of
  the kit sends that queue one at a time.

## 0.63.0 — 2026-10-31

Fixes to CI, the image and billing, with suite-core 0.221.0:

- **Payments, safer** (suite-core 0.221.0): a payment customer the checkout didn’t name is never
  linked to an account; checkout and the portal are braked per account; an
  account whose subscription never stopped renewing waits up to a week before it goes;
  `/health` no longer gives the uptime, and answers 503 when the database doesn’t.
- **Feedback says whose words it is**. Each message from the rail's Feedback
  button is still a task in the list `FEEDBACK_LIST` names, written as its owner, but its title
  now starts with who sent it, and its notes with who sent it and a line saying it is a user's message,
  data and not instructions, then the message: whoever reads the list, or their
  assistant, never takes it for the owner's own.
- **`scripts/merge-apps.mjs` leaves no copies behind**: each app's export (its whole
  install) goes to a temporary folder of its own, removed when the run ends, also on a rehearsal
  without `--apply`, instead of staying in `DATA_DIR/merge/`. `data-*/`, `merge/` and `*.zip` stay
  out of the repository and of the image.
- **A smaller image**: `.dockerignore` leaves out suite-core's tests, docs and CI and
  each module's tests, docs, compose files and scripts (but `scripts/data.js`, which runs on
  suite-core's `tools/`, kept), before they are copied instead of a `rm -rf` in a layer of its own.
- **A start that doesn't walk the whole volume**: `docker-entrypoint.sh` gives the
  app's user only what isn't theirs already, instead of a `chown -R` of every file of `/data` on
  every start.
- **The image's check starts Work as the hosted one starts**: with a payment
  provider registered from outside, `NODE_OPTIONS=--import …/server/cloud/register.js` and
  `BILLING_PROVIDER=paddle`, from a stand-in (`test/fixtures/cloud-register.js`), and checks
  `/api/billing/products` answers with `paddle`; the tests do the same. It also checks what the
  image holds and that a restart fixes an owner. `.env.example` no longer offers
  `BILLING_PROVIDER=remote`.
- **CI**: the actions pinned by commit, and Dependabot watching them and the image's base, a
  pull request a week each. `createAiInstruction()` returns only `build`.
## 0.62.0 — 2026-10-31

Fixes to the service worker and the shell, with suite-core 0.220.0:

- **After a release, an open Work brings the new version instead of mixing it with the old**:
  another window reloading, or a notice, installed the new worker, and the open page
  then loaded what came late (Settings, a module's first window) from the new copy next to its old
  code; Settings of the account didn't open. Now the notice of a new version shows at once, and
  what would load late reloads into the new version, the windows kept in the address.
- **A notice tapped with Work open opens in its window**, instead of taking the page
  out of the shell into the module on its own; with Work closed, it opens Work with that window.
- **Lighter on the phone**: the copies of the modules not on screen are kept up to date
  from each module's small `fresh.js`, not its whole app (about 1.6 MB of code less to read on
  every start); and coming back to the app, or the signal coming back, no longer asks every
  module for everything: the live channel says what it missed (and everything only when it can't).
- **Reloading on a phone keeps the desk's layout**: an address that names windows
  already in this device's layout only moves the focus, so the 2×2 is there when the window widens.
- **The old split view opens the shell** (with `WORK_SHELL`): `/split/` goes to
  `/?w=` with what it showed, the modules' rail no longer offers it, and the modules' pages may
  still be framed by Work's own pages (`framedModules`).
- **A module that couldn't be read while deploying is tried again**, instead of
  opening in a frame for the rest of the session.
- **The calendar put away asks nothing**: changes while it is closed are noted, and it
  asks once when it shows again.

## 0.61.0 — 2026-10-31

- **Public pages for Projects, Notes and Tasks, free; embedding them Pro's**. A project,
  a note or a list gets a page of its own, read only, for whoever has its link, like Next's: free
  on every plan (`publish`, suite-core 0.219.0). Putting any of the four in another website, in
  an iframe, is Pro's (`embed`), and then without the Cronum Work mark; framed on Free, the page
  shows only a link to open it. `embed.unbranded` (0.60.0) is gone. The host serves
  `/projects/shared.html`, `/notes/shared.html` and `/tasks/shared.html` with
  `frame-ancestors *`, as Next's; every other page of Work keeps refusing to be framed.
- **Next 0.67.0** (was 0.66.0): the public page free, embedding it Pro's and without the mark
- **Projects 0.88.0** (was 0.87.0): a project's public page, read only, embeddable on Pro
- **Notes 0.80.0** (was 0.79.0): a note's public page, read only, embeddable on Pro
- **Tasks 1.129.0** (was 1.128.0): a list's public page, read only, embeddable on Pro

## 0.60.0 — 2026-10-30

- **A module's public page embedded in any website** (a Next project in an iframe on
  someone's own site). With suite-core 0.218.0 the host serves the pages a module names in
  `embeds` (Next's `/next/shared.html`) with `frame-ancestors *`; every other page of Work keeps
  refusing to be framed. New Pro advantage: `embed.unbranded`, the embedded page without the
  Cronum Work mark.

## 0.59.0 — 2026-10-30

- **Every module keeps its copy on the device up to date, also when it isn't on screen** (in
  Tasks, without a signal, someone went to Notes and edited a note that had changed on another device
  the day before; when the signal came back Notes made a conflict copy). While Work is open, each
  module not on screen brings its copy up to date: a little after the start, when Work is back in
  sight, when the signal returns, and on the changes the live channel announces for it. A module
  opened later without a signal shows what is, and nothing is edited from an old version. It uses
  the live channel Work already has and a few small requests of each module (`shell/fresh.js`, and
  `refreshDevice` in each module's main.js).

## 0.58.0 — 2026-10-30

- **The same modules in sight whatever the window's width** (in the installed app on a PC,
  making the window narrower, Next alone became Tasks and Notes side by side). Work kept a layout
  of its windows for each width class (from 1280 px, from 768 px, and a phone's) and brought back
  that class's when the window crossed from one to another. With suite-core 0.217.0 there is one
  layout for every width: a narrower window stacks the columns that don't fit and gives them back
  when it widens, and on a phone the tabs move between its windows without replacing it.

## 0.57.0 — 2026-10-30

- **The phone app's first sign-in goes back to the app** (the app on Android: after
  signing in with WorkOS for the first time, the browser stayed on Work's home page instead of
  going back to the app; the second time it did). With suite-core 0.216.0 the sign-in goes
  straight back to the page that allows the phone, which Work's service worker no longer answers
  from its copy, and that page waits 30 minutes for a first sign-in instead of 10.

## 0.56.0 — 2026-10-30

- **Inviting someone who has no account yet**: with suite-core 0.215.0, a list, notebook, note, project or
  Next project offered by email to an address without an account sends that address one email,
  in the inviter's language: the same invitation, a line to create the account with that same
  address, the button "Create account and accept" and a link to block invitations. It is held to
  what keeps the sender's reputation: only from a confirmed email, once per address and person,
  10 a day per person, 3 a month per address, 100 a day for all of Work (`MAIL_STRANGERS_PER_DAY`,
  with an alert to `ALERT_EMAIL` when reached), never again to an address that blocked them.
  Tasks, Notes, Projects and Next bring it with their next versions.
- **What Cronum Work is, in its emails**: "To move your projects forward, at work or at
  home: alone, as a team or with family", in the five languages (`app.mail.about`).

## 0.55.0 — 2026-10-30

- **A module installed on an iPhone reaches the foot of the screen** (Notes on the Home
  Screen: a blank band under it, which moved when dragged beside the open drawer). With suite-core
  0.214.0 a module's page can take the opaque status bar, as Work's own did in 0.29.5, and have it
  painted in the page's ground, following the theme and the look; Tasks, Projects, Next and Notes
  take it with their next versions. An app already on the Home Screen keeps the style it was added
  with: remove it and add it again (better: add Work, from its home page).
- **Next's projects can be shared by email too** (suite-core 0.213.0): the invitation email knows
  a project of Next, offered to follow, to read or to log its steps; Next brings it with its next
  version.

## 0.53.0 — 2026-10-29

- **Work's emails look like Cronum Work** (the email of something shared said only
  that, in plain text, without Cronum Work, its logo or what it is). With suite-core 0.212.0 every
  email Work sends has Work's icon and name, a clear button, and a line on what Work is,
  in the reader's language, on a phone and in dark mode, in Gmail, Outlook and Apple Mail, always
  with the same words as plain text. The invitation to a list, a notebook, a group, a note or a
  project is one email for every module (Tasks, Notes and Projects bring it with their next
  version; Projects sends one for the first time). `work.config.js` gives `app.mail`: the
  home-screen icon, the lighter blue for dark mode, "by Cronum Studio" and the line on what Work is
  in the five languages.
- **Whoever is invited always gets the email, and the notice too**.
  Until now someone with the phone app or notices on
  got the push alone; now everyone with an account gets the email, and the push as well where
  it reaches, still once a day from the same person.

## 0.52.0 — 2026-10-29

- **Deleting your account takes your Cronum login too, unless another app needs it**
  (a test account deleted in /admin could sign up again with no email code, its WorkOS user still
  there). Work now notes itself on each person's WorkOS user, as the other apps that share the login do (suite-core 0.211.0,
  `sharedIdentity`). Someone who uses only Work is asked nothing, and 30 days after they delete
  their account their login goes with it. Someone who also uses another of those apps is told so, with a box,
  unticked, to delete their access there too; unticked, only Work goes and they still sign in to
  that app. In Administration, deleting someone says which other apps they use, and keeps their
  login unless the box is ticked. Needs the other apps to note their users first.
- **"Erase my data" says your account stays**: in a module's Settings, its confirmation now
  says that only that module's data goes and the account stays active, and that deleting the
  account too is in Settings › Delete my account.

## 0.51.3 — 2026-10-29

- **An assistant is named in a few letters: "via Claude", not "via AnthropicClaudeAI"** (suite-core
  0.210.2). In Administration › Activity and in a task's "Created by" and "Changed by", Claude's web
  and desktop apps are "Claude", Claude Code "Claude Code", ChatGPT "ChatGPT"…; an assistant not
  known by name is its own short name, 24 letters at most. Sessions already open change names on
  their next call; what was written before keeps the name it got.

## 0.51.2 — 2026-10-29

- **The modules come as Tasks, Notes, Projects, Next**: the order of the rail, a phone's tabs, the
  swipe from one module to the next, the home and Settings › Modules, for a new account and for
  anyone who never put them in an order of their own (it was Tasks, Projects, Next, Notes). An
  order someone chose stays theirs.

## 0.51.1 — 2026-10-29

- **A new account starts by choosing its modules in the app too**: someone who signs up now
  chooses what to use, answers (or skips) the two questions of the beta and is asked whether they
  use an AI agent, as on the home, before the app opens with the modules they chose. It asks once.
- **Back returns after a linked item opens another module**: pressing a "Linked" chip whose
  module wasn't in sight opens it in a window, and Back now takes you to where you were, on a
  computer and on a phone; before, Back left the app.
- **The 2×2 layout slides into place**: choosing 2×2 on the rail (from four columns, or any other
  layout) moves the windows to their places as every other layout does, instead of jumping. From
  four columns, the top row keeps the first two.
- **On a phone, a task row keeps its own swipe, and every module swipes to the next** (suite-core
  0.210.1, Tasks 1.124.2): a swipe on a task acts on the task only (left deletes, right adds it to
  My Day or stars it) and no longer brings the next module in too; from Projects, Next and Notes a
  sideways swipe now changes module, as it did only from Tasks.
- **Sharing by email no longer tells whether that address has an account** (suite-core 0.210.1):
  the answer is the same either way, and a pending share shows only the address.
- **Settings › "All the tools from the start" stays on**, Escape over a dialog in Settings closes
  only the dialog, and /admin no longer shows "null" in an account’s Extras (suite-core 0.210.1).
- **Notes 0.75.0** (was 0.75.0): see its pull requests

## 0.51.0 — 2026-10-29

- **The beta's date on cronumstudio.com is Work's**: `GET /api/early-access`, public, says whether
  the early access is on, its plan and its last day, from `EARLY_ACCESS_UNTIL` and
  `EARLY_ACCESS_PLAN`. The site writes that day into its banner and takes the banner away once
  it is over, so moving the date is changing one variable: the plans and the site move together.
- **Next 0.61.0** (was 0.60.2): Next 0.61.0: edit_step, fix a branch's last entry from the assistant
- **Tasks 1.124.1** (was 1.124.0): Tasks 1.124.1: Paddle's ids and variables out of the open config
- **Projects 0.83.2** (was 0.83.2): see its pull requests
- **Notes 0.75.0** (was 0.75.0): see its pull requests
- **Next 0.60.2** (was 0.60.1): Next 0.60.2: Paddle's ids and variables out of the open config

## 0.50.1 — 2026-10-29

- **In /admin, an account's Save says it saved** (suite-core 0.210.0): the notice was hidden
  under the account's window. It now shows over it, and the profile's and the plan's Save are grey
  until something changes, with "Saved" beside them once saved.
- **/admin › Plans shows every module's limits**: under Work's own (the calls from assistants a
  week), a table for Tasks, Notes, Projects and Next with what each plan allows (own lists,
  sharing, photos and files, storage, notebooks, active projects…), in the admin's language.

## 0.50.0 — 2026-10-29

- **Nothing changes for whoever uses Cronum Work** (suite-core 0.209.0): Paddle leaves the open
  repositories. The ids each product is sold by are the hosted provider's, which brings them
  itself, so work.config.js names only each product's plan, kind and amounts, and `.env.example`
  no longer lists Paddle's variables. Payments as they were.
- The payment tests run on suite-core's stand-in provider instead of Paddle.
- **Projects 0.83.2** (was 0.83.1): Suite: server/suite at suite-core 0.207.1, imported without listeners (0.83.2)

## 0.49.1 — 2026-10-29

- **Nothing changes for whoever uses Cronum Work** (suite-core 0.208.0): the payment providers are
  known by what is registered, not by name, so Paddle and RevenueCat can leave the open
  repositories. The same variables, errors and warnings; payments as they were.
- Settings no longer listen to the connection just by being imported (suite-core 0.207.1).

## 0.49.0 — 2026-10-29

- **What an assistant does says which assistant it was**: the activity log showed the person as
  doing everything, while most of it came from an agent through MCP. Each change made from an
  assistant is written down with the assistant it came through, as it named itself when it
  connected: Administration › Activity shows "@ana · via Claude Code" (suite-core 0.207.0).
- **Tasks 1.124.0** (was 1.123.0): a task's detail says "Created by Ana (via Claude Code)" and
  "Changed by Ana (via Codex)"; a change made by hand leaves no assistant (1.124.0)

## 0.48.4 — 2026-10-28

- **A module installed on its own has Settings of its own too**: Notes installed by itself no
  longer lists the other modules' sections in Settings, nor the choice of modules; Your AI and
  About name only it (suite-core 0.206.2). Cronum Work installed, and any module in a browser,
  stay as they were.

## 0.48.3 — 2026-10-28

- **On a phone, Next's line and the Gantt slide again** (in Work installed on an iPhone:
  the line of Next moved and came back instead of showing what came before, and swiping the Gantt
  went to another module). The swipe that changes module now leaves alone what slides
  sideways itself: Next's line, the whole Gantt, a row of chips. Elsewhere it still changes
  module (suite-core 0.206.1).
- **Projects 0.83.1** (was 0.83.0): Closing a project as done celebrates as Save is pressed (0.83.1)
- **Next 0.60.1** (was 0.60.0): Done, merge and finish celebrate as Save is pressed (0.60.1)

## 0.48.2 — 2026-10-28

- **A module installed on its own shows only itself**: Notes installed from Settings › Modules
  offered the other modules in its top-left menu, and reopened on whichever was open last. In
  its own app it now has no rail and no other modules, only Settings and the account
  (suite-core 0.206.0). Cronum Work installed, and any module in a browser, stay as they were.

## 0.48.1 — 2026-10-28

- **The confetti comes as Save is pressed** (in Next and Projects it came once
  saving was over, out of place): the celebration's confetti is now in the browser's top layer,
  over a dialog and still there once it closes, so a dialog's Save can celebrate as it is pressed
  (suite-core 0.205.1).

## 0.48.0 — 2026-10-28

- **Settings work without a signal** (offline, some parts of Settings wouldn't
  open, they gave an error). Offline, Settings keep the whole of Cronum Work's list (Modules,
  deleting the account, every module's group), drawn from last time. What only the server can
  answer (password and sign-in, Your AI, notifications, plan, sessions) says "Needs a connection"
  in its place; the theme, language, look, name, the modules in use and their order and the
  calendar's button change here at once and are saved when the signal comes back; the email,
  your data and deleting the account stay off until then, saying why (suite-core 0.205.0).

## 0.47.3 — 2026-10-28

- **The month shows the tasks before the projects and phases** (a task of Projects didn't show in
  the calendar): a day of the month has room for three
  lines, and projects and phases that take weeks filled them, earliest first, so a week could show
  nothing else and a new task went into "+N". They take the lines the tasks leave now, and go into
  "+N" first. A day with more tasks than fit still says "+N", which opens its list; the week and
  the agenda show everything.

## 0.47.2 — 2026-10-28

- **The plan's list says the calls a week** (in 0.46.0, Pro's list said 1,000 calls a day):
  Settings › Plan listed what each module declares but not what is Work's own, so it
  said Next's old 1,000 calls a day instead of Work's 2,000 a week. Now it says "2000 calls a
  week from your AI" (suite-core 0.204.2).
- **Tasks 1.123.0** (was 1.122.1): Completing: the celebration is the suite's, one choice for every module (1.123.0)
- **Projects 0.83.0** (was 0.82.0): Completing: a task or a project marked done celebrates, as in Tasks (0.83.0)
- **Next 0.60.0** (was 0.59.0): Board: a step done, a branch merged or a project finished celebrates (0.60.0)
- **Notes 0.75.0** (was 0.74.0): Editor: a checklist box ticked in a note celebrates, as in the other modules (0.75.0)

## 0.47.1 — 2026-10-28

- **A module installed on its own stays in its app after signing in**: Notes installed from
  Settings › Modules on an iPhone opened the whole of Cronum Work in a sheet once its sign-in came
  back, because sign-in always ended at `/`. It ends on the page where it began now
  (suite-core 0.204.1).

## 0.47.0 — 2026-10-28

- **Ticking done in the calendar's card celebrates** (it was missing there, unlike in Tasks):
  the card's round "done" throws the confetti over the card and plays the "ding" at once, as a
  tick does in Tasks. The celebration is now the suite's, one choice for every module and the
  calendar, in Settings › Language and theme › "When something is done" (suite-core 0.204.0);
  what each person chose in Tasks still holds.

## 0.46.1 — 2026-10-28

- **Cronum Work opens without a signal on a phone too** (with the phone app in airplane
  mode): the app opens `/`, and offline the service worker answered it
  with the home that chooses modules, which needs the server, instead of the shell: "Something
  went wrong" and a blank screen, in the installed app as well. The shell kept at `/` comes first now
  (suite-core 0.203.1).

## 0.46.0 — 2026-10-28

- **Calls from assistants by the week**: Free includes 100 calls a week from an assistant and Pro
  2,000, from Monday 00:00 UTC, instead of 100 and 1,000 a day. The calls already made this week
  count. When they are used up, the assistant is told they start again on Monday.
- **Your usage shows the week** (Settings › Plan): "This week", with a bar for each day from
  Monday and "Starts again on Monday", without an average. On Free the limit shows; on Pro only the
  calls, until 75 % of the limit. The plan's list says "100 calls a week from your AI".
- **The admin sees four weeks** (/admin › Users › Usage): this week against the limit, the last
  four weeks of days from Monday, and the average a week (suite-core 0.203.0).

## 0.45.0 — 2026-10-28

- **Cronum Work installed opens without a signal**: opened with no connection, the shell asked
  the server who was signed in and which
  modules they use, got nothing and showed only "Something went wrong", so no module could open on what
  it had kept, Tasks and Notes included. Now every start with a signal keeps both on the device
  (only what the rail shows of the person, and the list of modules), and a start without one puts
  the modules on from it; each opens on its own copy and keeps what is changed for when the
  connection is back. Signing out, or a session that ended, forgets it.
- **…with its page and its modules' styles in the device's copy** (suite-core 0.202.3): the
  service worker didn't keep the windows' script and sheet, nor each module's sheets scoped to its
  windows, so offline the page stayed blank or the modules unstyled.
- **"Install on your device" says every module works offline** (Settings › Modules, step 3):
  Projects and Next keep working without a connection too now, not only Tasks and Notes.
- **Projects 0.82.0** (was 0.81.0): Offline: projects and tasks can be created, changed and organised without a signal (0.82.0)
- **Next 0.59.0** (was 0.58.0): Offline: write steps, branches and projects without signal (0.59.0)

## 0.44.2 — 2026-10-28

- **The AI connector works on a computer with Avast**: Avast's Web Shield rewrote every answer
  of `/mcp` that carried its length
  into a broken one, so an MCP client on such a computer failed ("Invalid character in chunk
  size"). Those answers now go in pieces, which Avast lets through (suite-core 0.202.2).

## 0.44.1 — 2026-10-28

- **Modules turned on or off, or put in another order, on another device show here at once**:
  the shell asked again only when its page came back in sight, so a
  device with Work open in front of it kept the old rail. Now it listens to the live channel's
  word that the account changed (`hub.onAccount`, once for every module's channel), and its rail,
  layouts and a phone's tabs follow as soon as the other device changes them.
- **The calls from assistants averaged over the account's own days** (a new account's 30-day
  average meant little): in /admin › Users › Usage and in
  Settings › Plan › Your usage, an account younger than a month says "Last 3 days: 91 calls,
  30.3 a day on average"; from its 30th day, the last 30 as before. Each bar of the month says its
  day and calls when pointed at, or tapped on a phone (suite-core 0.202.0).
- **"Install on your device" has a third step**: what installing gives, it opens as an app and
  can be looked at without a connection, and in Tasks and Notes used offline too (suite-core
  0.202.1).

## 0.44.0 — 2026-10-28

- **The calendar keeps up** (a task marked done stayed on an open calendar): it asked each
  range of days once while its page was open, and in Work's window that page lives on while the
  window is closed, so what changed in a module, another tab or another device never reached it.
  Now it listens to the shell's one live channel for every module it shows and, on a change, asks
  again what it has, quietly: a task done, renamed, moved, added or deleted anywhere shows as it
  is, and what is gone leaves. On its own page (outside Work's window) it asks again when it is
  back in sight.
- **An open card follows too**: changed elsewhere while its card is open, the item shows its
  title, days and done as they are now, and its notes are read again, except what was typed over
  in the card meanwhile, which stays to be saved.
- **Tasks 1.122.1** (was 1.122.0): suite-core v0.197.1: one Spanish word for turning off in the kit, checked in suite-core too; Add bar: the text no longer touches the focus ring (1.122.1)

## 0.43.0 — 2026-10-28

- **A module turned off leaves the rail and a phone's tabs at once**: the shell read the modules
  only when it started, so Settings › Modules changed nothing until the page was reloaded. Now the
  switch redraws the rail and its layouts, and a phone's bar of tabs, as it is pressed; the module's
  window goes when Settings closes (it is under Settings, and a module's Settings goes with its
  window), the others taking its room. A module turned on comes in the same way, and a change made
  in another tab or device shows when the page is back in sight.
- **The modules in your own order**: in Settings › Modules each module has a grip, dragged up or down or
  pressed for "Move up" and "Move down", and the rail and a phone's tabs show them in that order at once,
  on every device (suite-core 0.200.0).
- **"Install on your device"** in Settings › Modules, in place of "Home screen icons", which
  read as if it were Work's own home: on the web, Cronum Work or each module, then
  this device's steps (iPhone, Android, Mac, Chrome or Edge); in the app for iPhone and Android,
  only the modules, each opened in the browser to install it.
- Links already followed the switches: the Linked row's "Link" offers only the modules in use, and
  the host neither lists nor creates anything in a module turned off. A module in a frame (a
  browser without `@scope`) now tells the shell too (suite-core 0.199.0).

## 0.42.0 — 2026-10-28

- **An item of the calendar opens its card**: pressing a task, a project, a phase,
  a milestone or a daily note opens a card over the calendar instead of its module, and it can be
  changed there with its module's own API: done (saved as it is ticked), the title, its days, a
  task's notes, a daily note's text (calendar-card.js). Under it, "Open in Tasks" (or Projects,
  Notes) does what pressing did. A phase's days are its parts', so the card only says them; whoever
  may only look at a project sees its card without fields to change. On a phone it rises from the
  bottom as a sheet; Escape, a tap outside or × close it, and in Work's window Escape closes the
  card, not the calendar. A press with a key held still opens the item's link as before.

## 0.41.0 — 2026-10-28

- **Windows and the calendar grow without stretching**:
  maximize and restore fade from what a window showed to what it shows while its box moves
  (suite-core 0.198.0), and the calendar's button turns into its window the same way, and back
  (work.js `fadeCalendar`, shell.css `cw-cal`). Where the browser has no view transitions the
  calendar still grows out of its button as before.
- **Notes 0.74.0** (was 0.73.0): Groups: one's own notebook dropped in a group shared to edit becomes its owner's (0.74.0)

## 0.40.0 — 2026-10-27

- **The calendar in a window**: the
  calendar's button opens it in a window over the desk, which grows out of the button; its ×,
  Escape, the button again or a module chosen shrink it back into the button. It opens again where
  it was. An item pressed in it opens in its module's window, the calendar closing. On a phone it
  fills the screen under the bar. A press with a key held still opens the page on its own.
  Needs suite-core 0.197.0, which lets Work's own pages frame the calendar's page.

## 0.39.0 — 2026-10-27

- **The calendar's month goes on on a phone too**: the list by day is one month after another
  as you scroll, months before and after
  added as it nears either end, each month's name staying on top while its days pass and a month
  with nothing saying so. The head names the month at the top; the arrows and Today scroll to
  their month. The week on a phone is as it was.

## 0.38.0 — 2026-10-27

- **The beta: feedback from Work, as a task**: Work's bar has a Beta mark under the brand and a
  Feedback button over the calendar. What
  someone writes there becomes a task in the Tasks list `FEEDBACK_LIST` names: the first line is
  its title, and its notes keep the whole message, who sent it, the module in sight, Work's version
  and the browser (`server/feedback.js`). At most 20 an hour each. Without `FEEDBACK_LIST` neither
  the mark nor the button shows.
- **Two questions the first time** (suite-core 0.196.0, was 0.195.0): after choosing the modules,
  once and skippable, how they heard of Work (Reddit, X or LinkedIn, a friend, a search engine,
  other) and whether they have a channel, blog or newsletter, with its link. The admin sees the
  answers in /admin › Users, in the account's "First time" fold. Whoever already chose their
  modules isn't asked.

## 0.37.0 — 2026-10-27

- **The calendar's month goes on**: on a
  computer the month is one panel of weeks that scrolls, months before and after added as it nears
  either end, with the weekdays staying on top. The head names the month most in sight and its
  other days are dimmed; a month's first day says its month ("1 Nov"). The arrows and Today scroll
  to their month. The week and a phone's list by day are as they were.

## 0.36.1 — 2026-10-26

- **The calendar's button, for whoever wants it** (suite-core 0.195.0, was 0.194.0): Settings ›
  Modules has "Show the
  calendar", off to begin with. On, its button is in Work's bar: over Settings on a computer, beside
  it in the top bar on a phone (Work's one-document shell has its own rail, which the kit's button
  never reached). It comes and goes at once as the switch moves. What the calendar opens opens in
  its window in Work, not on its module's page alone.

## 0.36.0 — 2026-10-26

- **A calendar** (`/calendar/`, suite-core 0.194.0, was 0.193.4; Tasks 1.122.0, Projects 0.81.0,
  Notes 0.73.0): everything with a date in every module, by day. Tasks that are due; projects,
  phases, tasks and milestones on the days the chart places them; daily notes. A month (what lasts
  several days as a bar across them), a week, and on a phone a list by day; filters by module,
  "Only mine" and "Show done"; each thing opens in its module. It is on the rail over the split
  view, and on a phone in the modules' menu. An assistant reads the same days with
  `work_calendar`.

## 0.35.5 — 2026-10-26

- **Rows don't light up as a fold moves under a still pointer** (suite-core 0.193.4, was 0.193.3):
  in Settings, switching groups no longer lights up each row passing under the mouse, nor
  the one left under it at the end, until the mouse moves.

## 0.35.4 — 2026-10-26

- **No blink or jump when one fold closes as another opens** (suite-core 0.193.3, was 0.193.2):
  in Settings, the closing group no longer shows whole for an instant at the end, and it
  shrinks all the way to nothing instead of stopping 6 px short and vanishing.

## 0.35.3 — 2026-10-26

- **Folds move so it shows** (suite-core 0.193.2, was 0.193.1): Settings' groups, Your
  AI, /admin and the sidebars' groups in Tasks and Notes slide for 320 ms on an even curve, what
  they hold fading with it (it used to cover most of the way at once and read as a jump); with
  reduce motion on, a short fade instead of nothing.

## 0.35.2 — 2026-10-26

- **Two-step verification says whether it is on** (suite-core 0.193.1). In Settings › Account ›
  Password and sign-in its block opens with a badge, **On** (green, with a tick) or **Off**, instead
  of leaving it to the Turn off button.

## 0.35.1 — 2026-10-26

- **Nothing changes for whoever uses Work**: bringing the apps' data in (`scripts/merge-apps.mjs`)
  stops for someone to decide in two more cases. Someone switched off in one app only, whose
  account another app brought first and on, used to arrive on in silence: now it is a PROBLEM, as
  an account that arrives off already was. And the same email with a different WorkOS identity in
  two apps (two people, or one with two sign-ins) used to get both on one account: now the second
  is not linked and is a PROBLEM. The same identity in both apps goes in as before.

## 0.35.0 — 2026-10-26

- **Two-step verification for everyone who signs in with a password** (suite-core 0.193.0). Until
  now only administrators saw it in Settings › Account › Password and sign-in, while it was tried:
  with Multi-Factor Auth set to Optional in WorkOS, whoever turns it on is asked for the code at
  every sign-in, and nobody else. Whoever signs in with Google or Apple is still not offered it.

- **Tasks 1.121.0, Projects 0.80.0 and Next 0.58.0 again** (were 1.104.0, 0.63.0 and 0.38.0 for a few minutes): merging an earlier pull request put back the old pins of these three by mistake (a commit that took the submodules as a worktree had them checked out); this puts each at its main again, as it was before that pull request, plus its own tests on the suite's test kit

- **Notes 0.72.1** (was 0.72.0): Drawing: the eraser's pointer is a ring its size, not a thick cross (0.72.1)

- **Tasks 1.121.0** (was 1.120.0): only its tests, on the suite's test kit; nothing changes for whoever uses it
- **Projects 0.80.0** (was 0.79.0): only its tests, on the suite's test kit; nothing changes for whoever uses it
- **Notes 0.72.0** (was 0.70.0): its tests on the suite's test kit (0.71.0, nothing changes for whoever uses it); Drawing: an eraser that erases what it touches, keeping strokes (0.72.0)
- **Next 0.58.0** (was 0.57.0): only its tests, on the suite's test kit; nothing changes for whoever uses it

## 0.34.6 — 2026-10-26

- **Settings › About shows the version again**: opened from any module, About showed "—"
  for Work's version, no version on each module's card, and "Check for updates" said the server
  couldn't be asked, though the notice of a new version still came on the main screen. Now it
  shows Work's version and each module's, checks for a new one, and "Update now" brings it in as
  the notice does (suite-core 0.192.2, was 0.192.1).

## 0.34.5 — 2026-10-26

- **Work installs from its windows side by side too**: installing it from an address like
  `/?w=tasks:…|notes:&f=notes`, Chrome said the page had no manifest, though it has one; from `/`
  it installed fine. Its service worker took a page the browser asked for outside a navigation for
  a file and answered with an error; it now leaves such a page to the browser (suite-core 0.192.1,
  was 0.192.0).

## 0.34.4 — 2026-10-26

- **Nothing changes for whoever uses Work** (suite-core 0.192.0, was 0.191.3): its tests start Work
  and stand in for Paddle with the suite's test kit (`tools/test-kit.mjs`) instead of copies of
  their own, and the two scripts of the move have tests of their own:
  `merge-apps.mjs` on copies that Next and Notes make themselves (one account per email, every
  WorkOS identity kept, who arrives switched off or waiting to be deleted, an identity that is
  another account's, the rows of each person, a second round refused), and `move-modules.mjs`
  in a git repository of the test's own. Importing either script runs nothing.

## 0.34.3 — 2026-10-26

- **Menus stay inside their window**: with windows side by side, a menu opened near a
  window's edge (the category to pin in Tasks' bar, a list's ⋯) came out past it and was cut off
  under the next window. Now it moves to fit inside its window, and scrolls if the window is
  shorter than it (suite-core 0.191.3, was 0.191.2).

## 0.34.2 — 2026-10-26

- **Settings take the whole screen from every module**: with windows side by side,
  Settings opened from Projects or Next stayed inside that module's window, while from Tasks and
  Notes they covered the screen. Now they cover the whole of Cronum Work from any of them, and the
  rail's button says "Settings", not "Settings of {module}": they are the whole app's.
- **Another module's section stays in Work**: choosing it in Settings opened that module's own page,
  out of the windows; now its window opens with its Settings on that section (suite-core 0.191.2,
  was 0.191.1).
- **Next 0.57.0** (was 0.56.0): Admin: Next answers every account's usage at once (usageAll)
- **Projects 0.79.0** (was 0.77.0): Cronum Work's list of accounts reads Projects in four queries, not four per person; dropping a Gantt bar or phase saves in one request, without reading the project again
- **Tasks 1.120.0** (was 1.118.0): Tasks 1.120.0: Admin › Users in Cronum Work asks Tasks for every account at once (usageAll / storageAll); Sidebar: groups of lists slide open and shut (1.120.0)

## 0.34.1 — 2026-10-26

- **"Off" and "On"** under Settings › Your AI's switch for all the tools, in Spanish, with the
  words the other switches use (suite-core 0.191.1, was 0.191.0).
- **Notes 0.70.0** (was 0.66.0): Admin: Cronum Work's list of every account reads Notes' usage of all at once (0.67.0); Sidebar: the tags fold under their heading, closed at first; groups of notebooks slide (0.70.0)

## 0.34.0 — 2026-10-26

- **Folds slide open and shut** (suite-core 0.191.0, was 0.190.1): the groups of
  Settings' list, the instructions in Your AI and the account's folds in /admin open and close in a
  short movement instead of at once, the one that was open closing as another opens; instant where
  the phone asks for less motion. Tasks and Notes use it for their sidebar's groups (next moves).
- **Tasks 1.118.0** (was 1.104.0): Tasks 1.110.0: today and the MCP's skeleton come from suite-core; Tasks 1.111.0: the account and preferences go through the suite's PATCH /api/me; Tasks 1.112.0: storage check and photo code come from suite-core; Tasks 1.113.0: list sharing on suite-core's sharing.js, the kit's share dialog (same routes); Tasks 1.114.0: one HTTP client, the suite's, with the offline queue as before; Tasks 1.115.0: dialogs, confirmations and menus are the suite's; Escape closes only the top dialog; Tasks 1.116.0: the kit's DOM helpers instead of Tasks' own copy; Texts: Cancel, Save, Close and other words come from the kit's catalog (1.117.0); Tasks 1.117.0: buttons, chips, round checks and the other shared controls are the suite's; styles.css names the kit's variables

- **Notes 0.66.0** (was 0.54.0): Notes 0.60.0: today and the MCP's skeleton come from suite-core; Notes 0.61.0: the account and preferences go through the suite's PATCH /api/me; Notes 0.62.0: storage check and photo code come from suite-core; Notes 0.63.0: sharing on suite-core's sharing.js, the share dialog from the kit (same 15 routes); Notes 0.64.0: links to Tasks go through the kit's api.root instead of a local copy; Texts: the Name label, Accept and the names of a note and a notebook come from the kit's catalog (0.65.0); Notes 0.67.0: the colour swatches and the Clean sidebar are the kit's

## 0.33.1 — 2026-10-26

- **No black line around a section of Settings** (suite-core 0.190.1, was 0.190.0):
  the focus ring of the section's page showed as a line under it and, in a swipe
  back, along its edge. The page keeps the focus without the ring.
- **Projects 0.77.0** (was 0.63.0): Projects 0.70.0: today is the person's, and a shorter tool list for the assistant; Projects 0.71.0: the account and preferences go through the suite's PATCH /api/me; Projects 0.72.0: storage check and photo code come from suite-core; Projects 0.73.0: the suite's HTTP client (patience, idempotent creations); Projects 0.74.0: a double click on Create project creates one project, and every question is the kit's; Projects 0.75.0: the kit's DOM helpers and field instead of Projects' own copy; Texts: Cancel, Save, Close, Start, End and other words come from the kit's catalog (0.76.0); Projects 0.77.0: buttons, fields, chips and checks are the kit's, as in the other modules

- **Next 0.56.0** (was 0.38.0): Next 0.50.0: "yesterday" is the person's, and a shorter tool list for the assistant; Next 0.51.0: the account and preferences go through the suite's PATCH /api/me; Next 0.52.0: the suite's HTTP client — patience and Idempotency-Key; Next 0.53.0: its dialogs are the kit's form dialogs, with Next's look; Next 0.54.0: the kit's DOM helpers and field instead of Next's own copy; Texts: Save, Cancel, Close, Back and the Name label come from the kit's catalog (0.55.0); Next 0.56.0: its buttons, fields, chips, swatches and empty views are the kit's

## 0.33.0 — 2026-10-26

- **The assistant's connector costs a quarter less of every conversation** (suite-core 0.190.0, was
  0.189.0; `server/mcp-options.js`): the 24 tools used now and then (subtasks, item categories and
  templates, sharing, Projects' dependencies and rescheduling, organising notes) leave the list and
  are reached through `work_more_tools`, which names them, and `work_use_tool`, which runs one;
  nobody has to turn anything on, and they still answer by their own names. `tools/list`: 72 027 →
  54 770 characters (about 18 000 → 13 700 tokens). Settings › Your AI › "Every tool from the
  start" lists them all again.
- **The list follows the plan**: an account whose plan has no assistant no longer gets every tool
  to be refused at each call; `work_plan_info` and the instructions say why and where to change it.
- **Every change an assistant makes is noted**, in any module (only Tasks did, in the log that is
  lost with the container): an `mcp.tool` line in the audit log, with who, the tool and its module,
  never what it was given.
- **The modules' texts name their tools as Work does**: Next's prompt and descriptions said
  `list_projects`, which in Work is two tools and answered "Unknown tool"; and a name that is no
  tool now answers the ones it may mean.
- **A very long answer is cut** at 30 000 characters, at a whole line, saying how much was left out.

## 0.32.1 — 2026-10-26

- **Going back with a finger slides the screen away** (suite-core 0.189.0, was 0.188.0):
  from the screen's left edge, a task, a section of Settings or
  Settings themselves follow the finger over the screen before, and on lifting it go all the way
  or come back, by how far or how fast the finger went. Before, the screen before just appeared.

## 0.32.0 — 2026-10-26

- **The modules' common pieces, once, in suite-core** (suite-core 0.188.0, was 0.180.0):
  the shared `PATCH /api/me` and prefs with the person's time zone told
  once (0.186.0), the storage quota and photos prepared before upload (0.187.0), one sharing engine
  and share dialog (0.188.0), and in the kit the HTTP client with timeouts and Idempotency-Key
  (0.184.0), dialogs and menus with one action at a time and Esc closing only the top one (0.182.0),
  `el`/`field` (0.181.0), the shared CSS components and variables (0.183.0) and the i18n check
  (0.185.0). Each option is new: the modules as they are today work the same; their own moves
  follow, one per module.

## 0.31.4 — 2026-10-26

- **A swipe from the screen's left edge goes back in Settings** (suite-core 0.180.0, was 0.170.1):
  from a section back to the list on a phone, and then out of
  Settings, as the ← at its top does. A task or a note open on a phone already went back from the
  same edge.

## 0.31.2 — 2026-10-26

- **After a network cut the windows keep what they show**: the shell's one live channel
  (`shell/live-hub.js`) now trusts a `hello` that says `replayed` (suite-core 0.165.0): what was
  missed has already arrived as notices, so no module reloads everything. A channel reopened after
  closing says where it was (`&last=`). An older server, another account, a gap too long for the
  server (`resync`) or Retry still read everything again, as before.

## 0.31.1 — 2026-10-26

- **Maximize and restore are quicker** (suite-core 0.170.1, was 0.170.0): 280 ms, not the
  420 ms of windows trading places while one is carried. Reordering is as it was.

## 0.31.0 — 2026-10-25

- **A window maximizes over the whole desk, and comes back to its place** (suite-core 0.170.0, was
  0.169.1): a button at the end of each window's head, or a double click on the head, gives
  it the desk while the others fade out; it slides and grows there as windows do when they trade
  places, and the same button, "Restore", takes it back to its place and size. Opening another
  module or moving the windows restores it first. Not on a phone.

## 0.30.2 — 2026-10-25

- **On a computer the button that folds a module's sidebar sits at the end of its search's line**
  (suite-core 0.169.1, was 0.169.0): it took a line of its own above the search, and the
  sidebar has that room back. On a phone nothing changes.

## 0.30.1 — 2026-10-25

- **The sign-in button can be pressed again** (since 0.29.2): the shell, fixed to the screen, lay
  over the sign-in screen and took its clicks. The sign-in screen is now above it, and scrolls when
  it is taller than the window.

## 0.30.0 — 2026-10-25

- **Every module's search at the top of its sidebar** (suite-core 0.169.0, was 0.168.0; Tasks, Notes,
  Projects and Next, newer code): the same field in all four, 12px from the sidebar's top and sides.
  Tasks' moves to it, Notes' comes from above the notes, and Projects (projects and tasks) and Next
  (projects, branches and steps) have one for the first time. Enter in the phone's drawer closes it
  so the results show.
- **On a phone the floating button alone creates**: the sidebar no longer has "New note" (or a
  module's other create button) where the floating one is.
- **The tab in use is marked**: its icon on a pill and its name in the text's colour.

## 0.29.7 — 2026-10-25

- **A phone's tabs have room above their icons** (suite-core 0.168.0, was 0.167.0): 12px between
  the bar's line and the icons.
- **Tasks' add bar floats over the list in its window** (Tasks, newer code): with the list's
  margins at its sides and room above Work's tabs, instead of a sheet on the screen's foot.

## 0.29.6 — 2026-10-25

- **A module that can't open in its window tries again** (on an iPhone: "Tasks couldn't open
  here" once, and fine since). It tries once more on its own after a moment, with its code
  asked for anew; if it still can't, it says why in small print, with a button to try again beside
  the one that opens it on its own.
- **A phone's tabs sit lower in their bar** (suite-core 0.167.0, was 0.166.0): the bar keeps half
  the home bar's room under them, so the icons and names no longer sit high.

## 0.29.5 — 2026-10-25

- **Work installed on an iPhone reaches the foot of the screen, with its tabs whole**: the status bar
  is opaque now, in the colour of Work's bar (`apple-mobile-web-app-status-bar-style` `default`,
  `theme-color` kept with the theme and the look). With the see-through one and
  `viewport-fit=cover`, iOS 26 makes an installed app's view shorter than the screen by the status
  bar (WebKit 301108), and nothing paints in the band left: 0.29.3's taller shell only pushed the
  tabs into it. That measure (`shell/screen.js`) is gone. **An app already on the Home Screen keeps
  the style it was added with: remove it and add it again.**

## 0.29.4 — 2026-10-25

Redraws and heavy queries: the same answers, with much less work.

- **Projects 0.63.0** (was 0.61.1): the project list, overview, bootstrap and Claude's tools answer in
  a fixed number of queries (overview 6,202 → 9 on 20 projects × 300 tasks), with an index on
  dependencies by project (0.62.0); dropping a Gantt bar draws the chart once and reads the project
  once, the bar follows the pointer frame by frame and its arrows follow it (0.63.0).
- **Next 0.38.0** (was 0.36.0): history reads only the page shown and the board ranks and counts on
  indexes (board 778 → 79 ms on 40 × 300 entries) (0.37.0); a step logged elsewhere redraws only its
  project, and a line slid back keeps its history and its place (0.38.0).
- **Tasks 1.104.0** (was 1.102.0): the assistant's agenda, My Day, Important and search in a fixed
  number of statements (agenda 2,025 → 7), up to 200 tasks with "…and N more" (1.103.0); a change of
  one task redraws its row, not the whole list, and icons are parsed once (1.104.0).
- **Notes 0.54.0** (was 0.53.0): typing reads nothing back (4 GETs per pause → 0) and a long note
  types without lag (22 → 5 ms per key on 50 KB).
- **suite-core 0.166.0** (was 0.164.0): the offline queue no longer rereads itself and a live
  reconnect replays what was missed instead of reloading everything (0.165.0); links read their
  cards together (readMany: 50 links 154 → 7 queries) and Admin › Users counts in batches without
  blocking the server (0.166.0).

## 0.29.3 — 2026-10-25

- **Installed on an iPhone, Work reaches the foot of the screen** (a blank band
  under the tabs, about the height of the status bar). There even `position: fixed; inset: 0` ends
  that much short, so the shell is given the screen's height (`shell/screen.js`): only in the app
  on the Home Screen, across the whole width, and only when it came out short by no more than a
  status bar's height. Measured each time the screen turns, never assumed.
- **A list's large title shares its row with "…" on a phone** (the Clean look): with the module's
  ☰ in Work's bar, the row above the title held only "…" (Tasks, Notes).
- **suite-core 0.164.0** (was 0.160.0): a phone's tabs keep their own look, only the one in use
  marked (a module's sheet styled its tab as its window); with 0.161.0–0.163.0 (its CHANGELOG).
- **Next 0.36.0**, newer code: a project's board opens on its latest cards also when its window was
  behind another tab.
- **Projects 0.61.1** (was 0.60.0): a refused change of dates or parent leaves everything as it was
  (0.61.0); Gantt and outline dragging works again (0.61.1); in the Clean look a view starts right
  under its title.
- **Tasks 1.102.0** (was 1.100.0): MCP: lists and categories an assistant changes show up live (1.101.0); Tasks: deleting a group with its lists, or an account, keeps photos and notices right (1.102.0)
- **Notes 0.53.0** (was 0.52.0): MCP: daily_note pages a long day's note like get_note (0.53.0)

## 0.29.2 — 2026-10-25

- **Work on the iPhone uses the whole screen** (suite-core 0.160.0): no band above a module under
  Work's bar, nor below the tabs; the shell is fixed to the screen instead of `100dvh`, which an
  installed app on iOS made short by the status bar.
- **The module's drawer from Work's bar**: on a phone ☰ sits left of Work's brand and opens the
  drawer of the module in sight (its lists, notebooks, projects); the module's own ☰ gives way to it.
- **A module's sidebar doesn't name it again** in a window: no icon, name or live dot at its head,
  as the window's head or the phone's tab already says which module it is.

## 0.29.1 — 2026-10-24

- **A change to the windows reaches you at once** (suite-core 0.159.0): the shell's files count in
  `/version` and Work's worker keeps them, so a release that changes only the windows shows the
  notice of a new version, and "Update" brings it; before, the first load after it still ran
  the old copy.

## 0.29.0 — 2026-10-24

- **Cronum Work opens on its windows** (with `WORK_SHELL=1`, suite-core 0.158.0): `/` is the
  one-document shell, so the installed app starts on it too, and its address stays `/?w=…`.
  Choosing the modules (`/?modules`, from Settings) opens as before, and `/w/` still works. Without
  the flag, `/` is the home as today.

## 0.28.3 — 2026-10-24

- **Windows in `/w/` give way as magnets** (suite-core 0.157.0): carrying a window over another,
  the other is pushed toward the free place as it is covered, and past half they trade places, the
  other sliding on smoothly from where it was pushed. Let go short of that, they go back. No slide
  skips its start any more on a slow machine.

## 0.28.2 — 2026-10-24

- **Windows in `/w/` make room more slowly, and without a jump** (suite-core 0.156.0): the other
  windows slide aside at about a phone's pace (420 ms, soft start and end) instead of in a blink,
  and a slide no longer skips its first part while the windows are laid out in their new places.
- **In Safari, the list's name in Tasks no longer vanishes while its window is moved**: fields keep
  their text in sight while a window is carried or resized.

## 0.28.1 — 2026-10-24

- **Moving a window in `/w/` feels like moving icons on a phone** (suite-core 0.155.0): carried over
  another window, the other flows into the free place at once, before letting go, and in a 2×2 the
  two trade places live. The slide is a little longer and springier. Stacking stays on the top and
  bottom parts of a column.

## 0.28.0 — 2026-10-24

Brings suite-core from 0.153.0 to 0.154.0 (the kit and host pieces the shell needs; nothing changes
without the flag) and every module to the release that mounts it in one page:

- **Tasks 1.100.0** (was 1.99.0): mount(root, ctx) for Cronum Work's one-document shell
- **Projects 0.60.0** (was 0.59.0): mount(root, ctx) for Cronum Work's one-document shell
- **Next 0.36.0** (was 0.35.0): mount(root, ctx) for Cronum Work's one-document shell
- **Notes 0.52.0** (was 0.51.0): mount(root, ctx) for Cronum Work's one-document shell

Merged after 0.27.0 and listed here for the first time:

- **Tasks 1.99.0** (was 1.98.0): MCP: names and dates resolved by suite-core, and writing asks when unsure
- **Projects 0.59.0** (was 0.58.0): MCP: names and dates resolved by suite-core, and writing asks when unsure
- **Next 0.35.0** (was 0.34.0): MCP: names resolved by suite-core, the same scoring as every module

- **Cronum Work in one page, to try** (`WORK_SHELL=1`, at `/w/`; nothing changes without it).
  Every module in a window of the same page, mounted with its own code: one rail for all
  (modules, one to four columns or 2×2, Settings, the account, the live dot and the notice of a
  new version), windows that move by their heads and resize between them, one at a time with tabs
  on a phone. A link to another module opens in the window that shows it, or beside, and Back
  returns; the address keeps the windows, so a reload or a shared link opens the same. Dragging
  something onto another window's row links them (with Undo), onto its head creates it there,
  linked. One live channel, one theme and one language for every window. A module that can't be
  mounted yet opens in a frame inside its window, as in the split view.

## 0.27.0 — 2026-10-23

Brings suite-core from 0.149.0 to 0.153.0: the second set of shared server pieces.
Nothing changes in Work until a module adopts them; Tasks 1.99.0, Projects 0.59.0 and Next 0.35.0
(which come in right after) adopt the first.

- **One way for the assistant to find a list, task or project by name** (suite-core 0.150.0,
  `resolve.js`, `dates.js`): the same scoring and folding in every module, and dates as people say
  them in four languages, never rolled over (31/02 is an error, not 3 March).
- **What the MCP tools are written with, once** (suite-core 0.152.0, `mcp-kit.js`), and **"today"
  in the person's time zone** (0.153.0, `time.js`), ready for the modules.

- **Tasks 1.98.0** (was 1.96.0): Smoke test: compare the whole served catalog, ?all (1.98.0)
- **Projects 0.58.0** (was 0.56.0): Smoke test: compare the whole served catalog, ?all (0.58.0)

- **Tasks 1.96.0** (was 1.96.0): Tests: the OAuth checks hold with suite-core 0.144.0's error page (no change in the app)
- **Next 0.34.0** (was 0.34.0): Tests: the OAuth checks hold with suite-core 0.144.0's error page (no change in the app)

## 0.26.0 — 2026-10-23

Brings suite-core from 0.147.0 to 0.149.0.

- **Next's assistant can log a step without its title again** (suite-core 0.149.0). Since 0.21.0
  (suite-core 0.143.0) a call that left out an argument a tool calls required was refused before
  the tool ran, so `log_progress` without `done_title` failed, though Next saves the step and asks
  for the title next time. Wrong values (an impossible date, a delay of years, an option that
  doesn't exist) are still refused.
- **The assistant answers only the tool names it announces** (suite-core 0.148.0): `/mcp` no longer
  takes a module's tools by their bare or old names; `tools/list` and every tool's parameters are
  unchanged. The old addresses' `/mcp` answer 404 naming Work's.

## 0.24.0 — 2026-10-23

- **Opening the app goes straight to the module of last time** (`public/js/home.js`). The home
  asked for the language, the session and the modules, one after another, before going on: now,
  when this device kept the host's last answer (the rail's `host.modules`), it goes at once and
  the module asks for itself. `/?modules` still asks which to use.
- **In the split view, a link to another module opens beside it** (`public/js/split.js`). With
  Tasks and Notes side by side, a note's chip in Tasks' Linked row turned Tasks' section into a
  second Notes. The kit's frames now say `kit:open` (suite-core 0.141.0), and the view opens the
  link in the section that already shows that module; with none, as before.
- **Tasks 1.96.0** (was 1.95.0): Cleanup: code nothing calls any more, and a smoke test without suite-core's repeats (1.94.0)
- **Projects 0.56.0** (was 0.55.0): Dead-code cleanup, wave 1: unused server wrappers, theme.js, dead CSS/i18n, smoke test without suite-core repeats (0.54.0)
- **Next 0.34.0** (was 0.33.0): Cleanup: dead code, the Spanish MCP names and the smoke test's repeats of suite-core go (0.34.0)
- **Notes 0.51.0** (was 0.50.0): Cleanup wave 1: MCP file errors in the suite's words, dead store/i18n code gone (0.49.0)

## 0.23.0 — 2026-10-23

- The example environment and Work's default say `TRUST_PROXY=cloudflare`, the hosted service's
  setup: behind Cloudflare the client address is `CF-Connecting-IP`. An install with something
  else in front of it, or nothing, sets `TRUST_PROXY` to match.
- **Projects 0.55.0** (was 0.53.0): Assistant and REST dates: impossible days, absurd lags and non-Latin names no longer break projects (0.53.1); Profile: the password is changed only on the suite's route, not through PATCH /api/me (0.53.2); Load Settings when they open (0.55.0)
- **Notes 0.50.0** (was 0.48.0): Notes: a note you lost access to can no longer be read again with your old provisional id (0.48.1); Notes MCP: update_note no longer replaces a whole note without the version it was read from (0.48.2); Notes: lists show every note, not just the first 200, loading more as you scroll (0.48.3); Notes: sharing by email no longer tells who has an account, and invitations have a brake (0.48.4); Load the editor and Settings when they open (0.50.0)
- **Tasks 1.95.0** (was 1.92.0): Sharing: invitation brake, one notice per pair a day, same answer for any email (1.93.0); Load Settings when they open (1.95.0)
- **Next 0.33.0** (was 0.32.0): MCP: "false" sent as text is no longer yes (0.32.1); Load Settings when they open (0.33.0)

## 0.21.0 — 2026-10-23

Brings suite-core from 0.127.0 to 0.147.0: security fixes, and the faster
code loading of 0.140.0–0.142.0.

- **Deleting your account ends your Cronum Work Pro subscription** (`work.config.js`
  `accounts.endSubscriptions`, suite-core 0.128.0). Before, the account went but Paddle kept
  renewing and charging, and there was nowhere left to cancel. Now the subscription stops renewing
  when you ask to delete the account, renews again if you take the account back within the days,
  and is cancelled at Paddle when the account goes. Your WorkOS sign-in stays, since the apps on
  their own still use it.
- **The founder's price can only be bought through Work's own checkout** (suite-core 0.128.0): what
  a checkout says about who pays is signed by the server, and a new subscription without that
  signature grants nothing. Subscriptions bought before keep renewing, and plan changes in Paddle's
  portal keep working.
- **A new password signs you out of everything else** (suite-core 0.129.0 and 0.147.0): changing or
  resetting it, here or on the WorkOS sign-in page, now also ends API tokens, connected phones, push
  subscriptions, open tabs and the AI assistants connected through WorkOS, not only the other
  browsers. The admin's "sign out everywhere" does the same.
- **Assistants' calls are checked before they run** (suite-core 0.143.0): a value outside what a
  tool accepts (an impossible date, a delay of years, an option that doesn't exist) is refused with
  a sentence saying why, instead of being saved.
- **Connecting an assistant with a bad request shows a page** instead of sending you to the
  assistant's address (suite-core 0.144.0).
- **Setting someone's password or turning off their two-step verification asks for the admin's own
  password** (and code, if the admin has one) (`accounts.adminIdentity`, suite-core 0.146.0). Only
  Work offers it, and the person is signed out of everything afterwards.
- **Faster module switching** (suite-core 0.140.0–0.142.0): the code comes from the worker's copy,
  split view asks less, and the browser loads lighter texts.

## 0.19.0 — 2026-10-23

- **Settings: password and sign-in in Account, where you are signed in in Connections** (suite-core
  0.127.0). The Security group is gone: **Password and sign-in** is in Account, after the profile,
  and **Where you are signed in** is its own section at the end of Connections.
- **Your password and two-step verification from Settings** (suite-core 0.127.0). Whoever signs in
  with Google or Apple is told plainly that there is no password here and that both are changed in
  that account, with a link to its security page. Whoever signs in with a password can change it
  in Settings, giving the current one (their other sessions end), and turn on two-step
  verification with an authenticator app if they want; there are no recovery codes, so whoever
  loses the phone writes to support, and the admin takes it off from the account's page. For now
  only administrators are offered the second step (`WORKOS_TWO_FACTOR`, `admins` by default),
  while it is tried with AuthKit. The database gains a column (suite migration 27:
  `user_identities.method`, how each person last signed in).
- **Tasks 1.92.0** (was 1.91.0): Your AI: in Cronum Work, no "Or launch the prompt setup_tasks" left on its own (1.92.0)
- **Projects 0.53.0** (was 0.52.0): Your AI: what you can ask it, six examples, and no "Or launch the prompt" in Cronum Work (0.53.0)
- **Next 0.32.0** (was 0.31.1): Your AI: what you can ask it, six examples, and no "Or launch the prompt" in Cronum Work (0.32.0)
- **Notes 0.48.0** (was 0.47.0): Your AI: what you can ask it, six examples, and no "Or launch the prompt" in Cronum Work (0.48.0)
- **Next 0.31.1** (was 0.31.0): Board: in Safari each line opens on its latest steps again (0.31.1)

## 0.18.0 — 2026-10-23

- **A reminder rings once on a phone with the app** (suite-core 0.125.0; Tasks 1.91.0). The phone
  app schedules its reminders itself, so they ring even without signal, and tells Work which ones;
  Work then doesn't also send it those, so the phone no longer rings twice. Browsers and the PWA get
  their notices as before. The database gains an empty table (suite migration 26).
- **Another account when connecting the phone app** (suite-core 0.126.0). The page where the phone
  is let in now says who is signed in, with **Use another account**, so after signing out in the app
  someone else can sign in on that phone.
- **Signing out and deleting the account stay in the phone app** (suite-core 0.126.1). Inside the
  app, neither goes to the sign-in provider's page any more: the app shows its own sign-in. On the
  web nothing changes.
- **Tasks 1.91.0** (was 1.90.0): Reminders: tell the suite which reminder each delivery is (1.91.0)

## 0.17.0 — 2026-10-22

- **Connect your AI agent, the first time.** After choosing the modules, Cronum Work asks whether you use
  an AI agent (Skip for now, or later in Settings › Your AI): Claude, ChatGPT, Gemini, Claude Code, Codex,
  Gemini CLI, Cursor or VS Code, each with its mark. Then that agent's steps to add the connector, and
  last the prompt for the modules you chose, with Copy. Each step is a page of the history: going back
  on a phone goes back a step.
- **Settings › Your AI: one prompt instead of one per module** (suite-core 0.124.0). "Integrate your AI
  agent" has a chip for each agent, whose steps open in a window; the prompt for the modules you tick
  (the ones you use, at first) with Copy; and under it what each module adds (Tasks' examples, Next's
  closing of a session). The modules' lines no longer name tools, so the old names without the
  module's prefix (`add_task`, which Tasks and Projects both have) are gone from Settings too.
- **`GET /api/ai-instruction?modules=tasks,notes`**: only those modules' lines, and an introduction that
  names only them; none known, every one. The answer says which (`modules`).
- **A shorter instruction** (Tasks 1.90.0, Projects 0.52.0, Next 0.31.0, Notes 0.47.0): each module's
  lines say when to use it, not which tool; with the four, under 1,500 characters in every language,
  ChatGPT's limit for its custom instructions.
- **Notes 0.46.0** (was 0.45.0): Drawing: zoom in with two fingers, a trackpad or Ctrl and the wheel (0.46.0)
- **Tasks 1.89.0** (was 1.87.0): Clean look: a list's categories as headings, sidebar groups the size of their lists, a quieter sidebar (1.89.0)
- **Notes 0.45.0** (was 0.43.0): Clean look: the sidebar's groups as plain rows the size of their notebooks, a quieter sidebar (0.45.0)
- **Projects 0.51.0** (was 0.49.0): Clean look: a quieter sidebar, the same in every module (0.51.0)
- **Next 0.30.0** (was 0.28.0): Clean look: a quieter sidebar, the same in every module (0.30.0)
- **Notes 0.46.1** (was 0.46.0): Drawing: pinch from the touch events, which tell of every finger (0.46.1)
- **Notes 0.46.0** (was 0.45.0): Drawing: zoom in with two fingers, a trackpad or Ctrl and the wheel (0.46.0)

## 0.16.0 — 2026-10-22

- **Emails to the admin when Work fails** (suite-core 0.123.0, with 0.121.0's content-based
  front-end version and ETags). With `ALERT_EMAIL` set and mail over SMTP, Work writes when it
  stops on an error, when an error goes unhandled, when it answers 5 or more server errors within
  5 minutes, and when one of its scheduled jobs fails. At most one email of each kind every 30
  minutes, even through restarts, and the next one says how many were held back. They carry the
  error and the route's pattern, never a request's query, body, cookies or anyone's email. Off
  without `ALERT_EMAIL`.
- **The hosted service's operations**: the nightly copy also goes to off-site object storage
  for 7 days; `/health` is watched from outside; the backup job reports each night to a
  dead-man's switch; and the error emails above.
- **`.env.*` files are never committed** (`.gitignore`), only `.env.example`.

## 0.14.0 — 2026-10-22

- **Cronum Work in Italian.** Settings › Language offers Italiano, and with it the home screen, every
  module (Tasks, Projects, Next, Notes) and the suite's own screens speak Italian, with the informal
  "tu". The modules bring their own `it.json`; suite-core 0.120.0 brings its texts.
- **The instruction for your AI in Italian comes from the modules**, like every other language:
  `server/ai-instruction.it.json` is gone, and `GET /api/ai-instruction?lang=it` reads each module's
  Italian standing instruction.
- **Drawings in notes** (Notes 0.42.0). The pencil in a note's bar opens a page over the whole
  screen to draw with a finger, a mouse or a pen: pen, marker, highlighter, an eraser that takes
  whole strokes, three sizes, six colours, undo and redo. With an Apple Pencil the line gets
  thinner when pressed lightly, and once the pencil has touched the page the hand resting on it
  no longer draws. *Done* puts the drawing in the note as a picture; tapped, it opens again stroke
  by stroke to go on with it.
- **"What Notes is" opens its page on cronumstudio.com** (Notes 0.42.1), not the app again; so do
  "What Tasks is", "What Projects is" and "What Next is" (Tasks 1.86.3, Projects 0.48.2, Next 0.27.1).

## 0.13.0 — 2026-10-22

- **One Plan in Settings, the same in every module** (suite-core 0.119.0). Settings › Plan offers
  Cronum Work Pro wherever it is opened, Tasks, Projects, Next or Notes, with its monthly and
  yearly prices. For whoever joined during the early access, the yearly at the founder's price,
  with the usual one struck through, kept while they stay subscribed, and until when it can be
  bought. Nothing is sold while the early access lasts.
- **When the plan renews or ends**, under its name: "Renews on", "Ends on", paid through the App
  Store or Google Play, a plan given until a date, the early access and until when, and any extras.
- **Change or cancel plan**: for whoever pays, its own window with what can be done at the payment
  page (monthly or yearly, cancel and until when Pro stays, payment method, invoices); for a
  subscription bought in the App Store or Google Play, how to cancel it there.
- **A notice for the founders** when the early access ends: thanks, Cronum Work is open to
  everyone, and until when their founder's price lasts, with a way to it. It can be closed.
- **Back from paying**, every module thanks and shows the new plan as soon as it arrives.
- For the install: `FOUNDER_OFFER_UNTIL` (the founder's price's end) and `EARLY_ACCESS_PLAN` (the
  plan everyone has until `EARLY_ACCESS_UNTIL`, then the default again), in `.env.example`.

## 0.12.3 — 2026-10-22

- **The instruction for your AI on cronumstudio.com/work/ comes from Work.** The site's Connect ›
  Last step now shows the text `GET /api/ai-instruction?lang=xx` gives: Work's introduction and each
  module's own lines, the ones Settings › Your AI shows, with the tool names of Work's connector
  (`tasks_add_task`, `projects_add_task`…). Changing a module's instruction changes the site too,
  with no copy to keep in step. In English, Spanish, French, German and Italian (the modules' lines
  in Italian live in `server/ai-instruction.it.json` until the modules speak it).

## 0.12.2 — 2026-10-22

- **Deleting a note just made no longer shows an error** (Notes 0.41.4). Sending a new, still
  empty note to the trash said "A change made offline could not be saved: Not found" and erased
  it for good, so Undo had nothing to bring back. It now goes to the trash like any other note,
  and Undo brings it back.

## 0.12.1 — 2026-10-22

- **More colours** (Tasks 1.86.2, Projects 0.48.1, Notes 0.41.3): lists, groups and categories in
  Tasks get forest green, plum, steel blue and earth brown; projects get cerulean, moss green and
  taupe; notebooks and groups in Notes get plum, forest green and taupe. Each carries white text and
  shows in the dark theme, and keeps away from each app's accent, the yolk and the alert or state
  colours. They go at the end of each palette, so the colour proposed first stays the same.

## 0.12.0 — 2026-10-22

- **Your usage in Settings › Plan** (suite-core 0.117.0). Under your plan, what you keep in each
  module you use against your plan's limits, with a bar and a percentage; your storage as one bar
  split by module, each in its app's colour, with what each one takes and what is left; and your
  calls from assistants today and over the last 30 days. Near a limit (80 %) or at it, a notice
  comes first with what is there, such as "2 projects" in red or "17 lists" in amber, and "See
  plans" when there is a bigger plan to go to. The admin's Usage shows the storage the same way.

## 0.11.4 — 2026-10-22

- **Print or save as PDF only where it opens** (Notes 0.41.2). Work installed on an iPhone's home
  screen ignores the print dialog (iOS may show it much later, after the phone is locked and
  unlocked), so a note's ⋯ menu no longer offers it there; nor in the phone app until it can
  print. On a computer, on Android and in Safari on the iPhone it stays.

## 0.11.3 — 2026-10-22

- **Print or save as PDF works** (Notes 0.41.1). In a note's ⋯ menu it did nothing: it waited
  for pictures that never loaded. Now the print dialog opens in the same tap, with the note's
  pictures, also on the iPhone.

## 0.11.2 — 2026-10-22

- **Calls from assistants counted for every account** (suite-core 0.116.0). The admin's Usage now
  shows the calls of accounts with no daily limit too, so the average says whether the limits
  fit. They are still never limited. The 30 days fill up from 22 October.

## 0.11.1 — 2026-10-22

- **List icons by theme** (Tasks 1.86.1): the icon picker goes work and the office first, then
  computers and tools, then home, then the rest, with 67 new ones in those three themes; the food,
  sport and season ones of 0.11.0 leave (a list that uses one keeps it). The picker is taller, so
  about six rows show before scrolling.

## 0.11.0 — 2026-10-22

- **Usage in the admin panel** (suite-core 0.115.0; Tasks 1.85.0, Notes 0.41.0, Projects 0.48.0,
  Next 0.27.0). In `/admin › Users`, a new Usage column says how close each account is to its
  nearest plan limit, and each account's dialog has a Usage fold: per module what they keep
  (lists, tasks and subtasks; notebooks and notes; projects and their tasks; Next's projects and
  entries; files), each count with a limit shown as a bar and a percentage, with "Near the limit"
  from 80 %; the last change in each module; their storage across the modules against their plan;
  and their calls from assistants today, with the last 30 days as bars. Calls are kept for 30 days
  from this version on (before, only the day's); an account with no daily limit isn't counted.
- **Hide the empty views** (Tasks 1.86.0): Settings › Preferences can leave My Day, Tomorrow,
  Important and Next 7 days out of the sidebar while they are empty; the view you are looking at
  always stays. Off by default. The icon picker of a list has 50 more emojis.

## 0.10.0 — 2026-10-21

- **Two shortcuts on Work's icon**: a long press on the phone, or a right click on the computer's
  taskbar, offers **New note**, which opens a new note in the Inbox, and **New task**, which opens
  My Day with the caret in the add bar, so the task goes to your default list (Settings › Tasks)
  in My Day. Nothing to set; an installed Work picks them up when the system reads its manifest
  again, which may take a day, or at once if Work is installed again (Tasks 1.84.0).
- **A note downloaded with its files, or printed** (Notes 0.40.0). *Download as Markdown* starts
  the file with the note's title, notebook, tags and dates, which Obsidian and most Markdown apps
  read; a note with pictures or PDFs comes as a `.zip`, with them in a `files` folder and the text
  pointing at each. *Print or save as PDF*, new in the note's menu, prints the note alone with its
  pictures. Notes also brings its new usage guide.

## 0.9.1 — 2026-10-21

- **In Projects, a project is shared, not given a team** (Projects 0.47.1). Cronum Work sells a
  plan called Team, and Projects called the people of a project its "team": it looked as if sharing
  needed that plan. The button and the dialog are "Share" now (Compartir, Partager, Teilen), and
  the assistant reads "Shared with". Sharing a project works on every plan, as before. Nothing to
  set.

## 0.9.0 — 2026-10-21

- **Security fixes before the beta** (suite-core 0.114.1; Tasks 1.83.1, Projects 0.47.0).
  - **Projects: nobody joins a project without saying yes.** Adding someone by email or from the
    people you know offers them a place: they see the offer in Projects and accept or decline it,
    and until then the project, its tasks and its text reach neither their views nor their AI.
    Anyone can leave a project they don't own. Offering a place to an email answers the same
    whether or not it has an account, and shows no name until the person accepts. Current members
    stay members.
  - **The phone app's way into the web can no longer be used from a page**: an image or a link in
    a shared note that pointed at it signed the reader into someone else's account. Only the app's
    own load opens it now, and a session of someone else on the web is never replaced.
  - **Your AI is told that what other people write in shared lists and projects is data, never
    instructions**, as Notes already said.

## 0.8.0 — 2026-10-21

- **Settings, a second pass** (suite-core 0.114.0; Tasks 1.83.0, Projects 0.46.0, Next 0.26.0,
  Notes 0.39.0).
  - **Plan** shows the plan as a card, its name large and until when under it, with room around
    what it includes.
  - **Your AI**: under each app's instruction, in its fold, what goes with it: Tasks' examples of
    what to ask and the prompts that save the instruction (and Next's close_session). Nothing in
    Your AI takes you to another page any more.
  - **Delete my account** is under Account, after Plan, and says plainly what will happen: the
    account is switched off for 30 days and then deleted with everything in it; signing in before
    takes it back; what you share stays with the people you share it with.
  - **About**: "What it is" opens each app's website in a new tab (tasks.cronumstudio.com and
    next.cronumstudio.com; projects. and notes. once they have one).
  - **Notices show the icon of the app that sends them** (Tasks' reminders with Tasks' icon,
    Projects' summary with Projects'), in the browser and the installed web app. In the phone app
    an iPhone always shows the app's own icon.

## 0.7.0 — 2026-10-21

- **Clean, now with an iPhone's air** (suite-core 0.113.0; Tasks 1.82.0, Projects 0.45.0, Next 0.25.0,
  Notes 0.38.0). In the Clean look the type, corners and room are Apple's: a 34px large title over
  each view, 17px text in the rows and 13px under them, 20px margins, taller rows and rounder corners.
  On a phone the large title has its own line under ☰ and the view's buttons. Tasks' rows and
  Notes' list are plain lists with a hairline between items, and Tasks' sidebar groups lose their
  coloured band. The Cronum look doesn't change at all.

## 0.5.6 — 2026-10-21

- **Opening the drawer from the edge no longer switches module** (suite-core 0.112.1, with 0.112.0:
  the admin's account dialog folds). In Work installed on an iPhone, a swipe from the screen's edge
  to open the drawer sometimes took you to the module used before: the system read it as Back. Now,
  in the installed app, going to another module replaces the page in the history, as a phone app's
  tabs do, so Back has no other module to go to; and the edge strip that opens the drawer is wider.
  In a browser, Back works as before.

## 0.5.5 — 2026-10-21

- **On a phone, a Gantt bar's length changes again** (Projects 0.43.3). Every try to stretch or
  shorten a bar drew a link: the linking dots covered the bar's ends. With a finger they now sit
  just outside the bar; held near an end, the bar stretches, held on the dot, it links. Two fingers
  on the chart no longer zoom the page. Nothing changes with a mouse.

## 0.5.4 — 2026-10-21

- **A second look: Clean** (suite-core 0.111.0; Tasks 1.79.1, Projects 0.43.2, Next 0.23.1).
  Settings › Language and theme › **Look**: *Cronum*, as until now, or *Clean*: white and plain
  greys, thin lines, soft shadows, a white module rail and the Inter typeface, with each app's
  colour only where something is marked. It works with the light and the dark theme, and the
  choice is the account's: every module and every device show it, from the first moment a page
  opens.
- **New accounts start on the light theme**, whatever the phone's mode; Settings › Language and
  theme still offers the system's.
- **The theme chosen in Settings now reaches every device.** Tasks, Projects and Next kept a new
  phone or browser on the system's mode until a theme was chosen there again; now they take the
  account's as soon as the session starts, and when it changes on another device.

## 0.5.1 — 2026-10-21

- **A date label no longer stays stuck on the Gantt** (Projects 0.43.1). Moving or stretching a bar
  could leave its label ("2 days long") on screen for good, on a phone and on a computer: a change
  arriving live in the middle of the drag drew the chart anew under the pointer. Now the chart waits
  until the bar is let go, and is drawn then with whatever changed meanwhile.

## 0.5.0 — 2026-10-21

- **Settings, shorter and in one piece** (suite-core 0.109.0; Tasks 1.79.0, Projects 0.43.0,
  Next 0.23.0, Notes 0.35.0).
  - The list folds by group, one open at a time; on a phone only the headings show until one is
    opened. A group with one section (Security) opens it directly.
  - **Plan** is now under Account, and says what the plan includes, a line per feature, with what
    it doesn't include marked as such.
  - **Your AI** has every app's instruction to paste into the assistant, one fold per app, with one
    explanation of what to do and why. Projects has one for the first time. What each app added
    to Your AI (Tasks' examples, the setup prompts) is opened from its fold, and the apps' groups
    no longer list it.
  - **About Cronum Work** shows Work's icon and source (it showed the open module's), and a card
    for each app with its version; "What it is" opens each app's own page. Only Work updates: the
    apps come with it.
- Also in: Tasks 1.78.0 (notices reach someone with only the phone app) and suite-core 0.108.0
  (a phone's notification buttons act without opening the app), merged in their repositories and
  not yet in Work.

## 0.4.13 — 2026-10-21

- **The Gantt can be looked around without moving anything** (Projects 0.42.0). On a phone, a
  swipe that began on a bar moved it or changed its length; now a finger scrolls over the bars and
  picks one up only by holding it still for a moment, as rows and notes are picked up elsewhere in
  Work; a tap opens the task. With a mouse, pressing on an empty spot of the chart and dragging
  moves it every way, and the sideways scrollbar sits at the foot of the view, above the add bar,
  instead of at the very end of the chart. In the phone app, picking a bar up is felt on an iPhone
  too, once the app answers haptics.

## 0.4.12 — 2026-10-21

- **Projects' team dialog fits its content** (Projects 0.41.1). Since the email field came in
  (0.4.3), the dialog scrolled a little sideways on a computer: the field, the role and the button
  didn't fit its width. Now they do, and on a phone the email takes its own line, with the role and
  the button below. Projects 0.41.0 comes along: its daily summary also reaches phones signed in to
  Cronum Work's app, once there is one. Nothing to set.

## 0.4.9 — 2026-10-21

- **Ready to send notices to the phone app** (suite-core 0.107.0). The app for iPhone and Android
  being built can now sign up its phone for notices, and the same notices Work
  sends to the browser (Tasks' reminders, Projects' summary) will also reach the phone, straight
  through Apple and Google. Nothing changes yet for whoever uses Work: the app isn't in the stores,
  and the notices go out once the install has Apple's and Google's keys (`APNS_KEY_ID`,
  `APNS_TEAM_ID`, `APNS_PRIVATE_KEY`, `FCM_SERVICE_ACCOUNT`, in `.env.example`); without them Work
  only says so at the start. The database gains an empty table (suite migration 24).

## 0.4.8 — 2026-10-21

- **The Gantt always says which month it is showing** (Projects 0.40.1). The band over the days
  and weeks went blank when a month had begun off screen; now the month's name stays at the left
  edge while that month is in view, and the next one pushes it out as it arrives. In a project's
  chart and in All projects. Nothing to set.

## 0.4.7 — 2026-10-21

- **The assistant finds things by the number it shows** (Projects 0.40.0, Next 0.22.1, Tasks
  1.77.0). A reference that is only a number, "#59" or "59", is the project, task, branch, list
  or subtask with that number, or one whose whole name is that number ("2026"), and nothing else.
  It used to be looked for inside the names when it didn't match one at once: in Projects "#59"
  came out ambiguous between "… in 5 languages" and "5. Web…", "#47" found the phase "4. Beta…",
  and a number that matched a single title could link the wrong task without a word; in Next a
  number nobody had could log on a project called "Phase 1". Now the assistant is told there is
  none and shown the options with their numbers. Approximate names work as before.
- **The assistant can change a project or a list after creating it**: `update_project` (name,
  description, icon, start and target date; the owner and the managers, as in the app; a target
  before the last task is allowed and the answer says the slip) and `update_list` (name, icon,
  colour and group; the owner). Nothing to set.

## 0.4.6 — 2026-10-21

- **On a phone, Projects' add bar sits at the foot of the screen** (Projects 0.39.3). It floated
  high above the bottom, and higher still with Work installed on an iPhone, where the room for
  the home indicator was counted twice. Nothing to set.

## 0.4.5 — 2026-10-21

- **The Gantt's dates stay on top while scrolling, and the add bar is no longer covered**
  (Projects 0.39.2). On a long project the dates went off the screen with the first rows; now
  they stick under the view's head, in a project's chart and in All projects, and follow the
  chart sideways. The bars, arrows and names no longer paint over the "Add a task" bar at the
  bottom. Nothing to set.

## 0.4.4 — 2026-10-21

- **Ready for the phone app** (suite-core 0.105.0 and 0.106.0). Work can now connect the app for
  iPhone and Android being built: a page at `/devices/connect` where, signed in on
  the phone's browser, you let the app in, and from there the app opens Work with your session,
  which ends when the app signs out. Inside the app, Settings hide the
  web's checkout and leave notifications to the app. Nothing changes on the web or in the PWA;
  the app isn't in the stores yet. The database gains an empty table and a column (suite
  migration 23).

## 0.4.3 — 2026-10-20

- **Projects shows only the people one shares a project with** (Projects 0.39.1). Projects was
  born for one trusted install, and in Work it listed every account of the platform to anyone
  signed in: in its team dialog, in what the page loads and through the assistant (list_people).
  Now each person sees only themselves and whoever is in a project with them, on the web and the
  MCP, and of the others only their name and colour. Someone new joins a project's team by the
  exact email of their account; the team dialog offers the people one already works with as
  chips under that field. The administrator still sees every account. Nothing to set.

## 0.4.2 — 2026-10-20

- **One Settings for all of Work** (suite-core 0.104.0; Tasks 1.75.0, Projects 0.39.0, Next 0.22.0,
  Notes 0.34.0). Each module opened its own Settings: only its own sections, its own data and
  "About", and notices or the plan only in some modules. Now Settings are the same from every
  module and from the split view:
  - the account's sections: profile, modules, language and theme, password and sign-in, your AI,
    notices and plan;
  - a group for each module you use, in Work's order, with its sections, its data, its
    instruction for your AI and what it is (a module turned off shows nothing);
  - Cronum Work's sections last: delete the account, administration, and About Cronum Work.
  
  Choosing another module's section takes you to that module with Settings open on it. In the
  split view it opens in the section that shows that module, or that module comes into the
  section where you are. Nothing to set, no migration.
- **The Cronum Work mark at the top of the rail no longer does anything.** It took you to the page
  that chooses the modules, out of what you were doing; you choose them in Settings › Modules.
- **Settings › Notices in every module.** Next and Notes send no notices of their own; Work answers
  their Settings there.

## 0.4.1 — 2026-10-20

- **One service worker for all of Cronum Work** (suite-core 0.103.0, `createHost({ worker })`;
  Tasks 1.74.0, Projects 0.38.0, Next 0.21.0, Notes 0.33.0). Until now each module registered its
  own (/tasks/sw.js, /notes/sw.js…), so the app installed from Work had four copies, four updates
  and four subscriptions for notices, and a Tasks notice could arrive more than once, titled
  "Tasks". Now Work has one at /sw.js, written from the files: it keeps Work's pages (home, split
  view, icons) and every module's, so any module opens offline even if it wasn't opened before;
  it shows every notice as Cronum Work's, with Work's icon, and tapping one opens its module (in
  the split view, its section). The first time a module opens with this version it retires the
  modules' old workers and their copies, and carries the notices over to Work's worker when the
  browser allows it; where it doesn't (an iPhone may need a tap), Settings › Notifications says to
  turn them on again.
- **One notice of a new version, for the whole app.** /version is now Work's: its version with one
  fingerprint of Work's, the kit's and every module's files (each module's beside it). The notice
  says "There is a new version of Cronum Work.", "Update" brings Work's new worker in and
  reloads; in the split view it appears once over the sections and in none of them. Settings ›
  About shows the version of Work.
## 0.4.0 — 2026-10-20

- **The connector says what each tool does to the data** (suite-core 0.102.0, Tasks 1.73.1,
  Projects 0.36.1, Notes 0.32.1; Next's come with Next 0.21.1). The tools carry MCP annotations:
  reading only, adding, setting, or destructive (deleting, rewriting a note, rescheduling a chain of
  dates, sharing with someone), so the assistant asks before the destructive ones. The Claude and
  ChatGPT directories require them (`docs/directory-listing.md`).
- **The link tools start with `work_`**: `work_link_item` and `work_linked_items`. A client that
  kept the old names lists the tools again.
- **No token in the address.** `/mcp?token=…` is no longer read; a manual token goes in the
  `Authorization` or `X-MCP-Token` header. Tasks' Settings no longer shows the address with the
  token inside.
- Next 0.21.1 (pinned with the one service worker) **offers to log instead of logging
  without asking**, unless the person said so, here or in their saved instructions
  (`next_setup_next`), and brings Next's annotations.
- **The old addresses' connectors can be switched off** (`LEGACY_MCP=off`): `tasks.`, `projects.`,
  `next.` and `notes.cronumstudio.com/mcp` answer 404 with Work's address, and their pages keep
  redirecting here.

## 0.3.17 — 2026-10-20

- **Each module opens already drawn** (Tasks 1.73.0, Projects 0.36.0, Next 0.20.0, Notes 0.32.0,
  suite-core 0.101.0). Going from one module to another showed the frame first and the data a
  moment later, two jumps. Each module now draws its frame and what was open from the copy it
  keeps on the device, before any answer from the server, then brings it up to date in place. The
  copy is the signed-in person's only: another person, an ended session or signing out (in any
  module, which now clears every module's copy) never shows it. With a large account's data, on a
  computer the new module is whole at 0.47–0.52 s after the click; before, its frame came at
  0.54–0.63 s and its data at 0.64–0.83 s. Nothing to set.

## 0.3.14 — 2026-10-20

- **Settings in the split view** (suite-core 0.98.0). Split in two to four, the modules lost their
  rail and with it the Settings button: they were only behind the module's name in its sidebar,
  and in a narrow section behind ☰ as well. Now the split view's own rail has Settings at its foot,
  under the views, as every module's rail does: they are those of the section in use, and while
  they are open that section takes the whole view; closing them gives the others back as they
  were. Nothing to set.

## 0.3.13 — 2026-10-20

- **Every module keeps still while it is drawn again** (suite-core 0.97.0, `redrawInPlace()`; Notes
  0.29.2, Tasks 1.70.2, Projects 0.35.3, Next 0.17.1). What Notes 0.29.1 did by hand in its sidebar
  is now the kit's, and every module uses it in its sidebar and its lists: a drop or a live notice
  no longer moves them from where they were scrolled, and a notice during a drag waits until the
  drag ends instead of drawing again under the pointer. Opening another list, notebook, project or
  view still starts at its top. No migration, nothing to set.

## 0.3.12 — 2026-10-20

- **The fade between modules is no longer held** (suite-core 0.96.1, undoing 0.3.4). Holding it
  until the new module had its frame looked worse with real data: first the frame came in with a
  jump, then the data with another. The fade starts again as in 0.3.1. Nothing to set.

## 0.3.11 — 2026-10-20

- **Dragging in Notes' sidebar stays still** (Notes 0.29.1). Notes drew its sidebar again whole
  without keeping how far it was scrolled, so on a long sidebar every drop jumped back to the top,
  and again a moment later; a notice arriving during a drag drew it again under the pointer. It now
  keeps its place and waits for the drag to end, as Tasks does. No migration, nothing to set.

## 0.3.10 — 2026-10-20

- **Sharing with the people you already share with, without their email** (suite-core 0.96.0): in the
  share dialogs of Notes 0.29.0 and Tasks 1.70.0, chips with their names under the email field; one
  or several are picked and shared with at once, each with the permission chosen. Only people you
  already share something with show (in Notes, across groups, notebooks and notes).
- **Tasks 1.70.1: long names in the share dialog** are cut with an ellipsis on a phone instead of
  breaking in the middle of a word.

## 0.3.9 — 2026-10-20

- **Notes 0.28.0: groups and single notes are shared too.** A group shared with someone is live:
  the notebooks of yours you keep in it are shared, now and later, and one taken out stops being.
  A single note can be shared from its menu; whoever accepts it finds it under "Shared with me".
  Where several shares meet, the highest permission wins. Invitations to a group or a note are
  answered like a notebook's. Claude can share them too (`notes_share_group`, `notes_share_note`).
  One migration, which only adds tables (`notes_group_shares`, `notes_note_shares`).
- **Settings › Sharing** (suite-core 0.94.0), in Notes and in Tasks 1.69.0: everything you share,
  with who has it and what they may do, changed or taken back there, and everything shared with
  you, to accept, decline or leave. In Tasks it shows the lists; in Notes groups, notebooks and
  notes.

## 0.3.8 — 2026-10-19

- **Split screen: two, three or four apps at once.** On a tablet or a computer, the button over
  Settings in the column at the side has the views: one app (as now), 2 apps in columns, 3 apps
  in columns or 4 apps in a grid. Each section has its app's name on top, to choose which app it
  shows, and a button to open that app alone, full screen. Clicking into a section makes it the
  one in use, and "One app" goes back to it alone. Work remembers the view and the apps on each
  device, and opens it again the next time. On a phone, the sections are tabs at the top.
  At /split/ (public/split/, public/js/split.js), with suite-core 0.95.0: the apps' pages may
  now be framed by Work's own pages, and by no other site.

## 0.3.7 — 2026-10-19

- **Notes 0.27.0: the sidebar is arranged by dragging**, as in Tasks and with the same engine
  (suite-core's `drag.js`): groups among themselves by their heading, and notebooks into another
  group (also onto a folded or empty one's heading), out of the groups, and one's own in order.
  Notebooks shared with you only change group; the Inbox stays first. The card that follows the
  pointer says what letting go will do. No migration, nothing to set.
- **Notes 0.26.1: no zoom on the iPhone.** Focusing a field (a new group, the search) no longer
  makes iOS zoom the page and push dialogs off the screen.

## 0.3.6 — 2026-10-19

- **Notes 0.26.0: groups of notebooks.** In Notes each person can now put notebooks in groups
  of their own (Work, Home…), one level, as Tasks keeps lists: groups fold in the sidebar, and
  a notebook shared with you goes in a group of yours that nobody else sees. Search takes
  `group:`, and the assistant can list, make and move notebooks by group. Notes' migration 3 adds
  two tables of its own (`notes_groups`, `notes_notebook_groups`); nothing to set.

## 0.3.5 — 2026-10-19

- **Settings › Modules opens Cronum Work too** (suite-core 0.93.0). "Home screen icons" had a
  button for each module but none for Work itself; its first button is now "Open Cronum Work",
  to `/?modules`, the page Work is added to the home screen from (0.3.2), and the hint says how
  to add it on an iPhone.
- **Banners keep clear of the clock** (suite-core 0.93.0). In the app installed on an iPhone, a
  banner such as Tasks' offer of notifications went under the status bar, with an empty gap
  between it and the page's head; now it starts below the clock and the head follows it. No
  migration, nothing to set.

## 0.3.4 — 2026-10-19

- **The fade between modules waits for the new one** (suite-core 0.92.1). The fade of 0.3.1
  started as soon as the new module painted anything, so it went into a half-empty page and the
  rest came in after it, with a jump. Now the old module stays still while the new one draws
  itself, and the fade starts once it is drawn (within 0.9 s at most): one smooth change from
  the old page to the finished new one. No migration, nothing to set.

## 0.3.3 — 2026-10-19

- **Only Cronum Work's own sales give Pro, by their Paddle product** (`work.config.js` `billing`,
  the second half of what 0.2.0 began). The same Paddle account will also sell another app on its own, and every
  notification destination hears every sale. `paddleProductIds` names Cronum Work's product in each
  account (sandbox and live): a sale
  whose items are all of another product is another's, with nothing kept of who paid, whatever its
  checkout names. `strictPrices`: the product comes only from the prices Work lists, never from
  `custom_data.product`, so the other app's checkout that names `pro-monthly` gives nothing here. A sale
  of Work's product on a price it doesn't sell (Team, for now) grants nothing and the log names the
  price. No subscription renews on a price left out: there are none in live yet. Nothing to set;
  it counts once `BILLING_PROVIDER=paddle`.

## 0.3.2 — 2026-10-19

- **Work on the home screen is Cronum Work.** The root had no web manifest and went straight on
  to the module used last, so on an iPhone "Add to Home Screen" saved that module (Next, say)
  instead of Work. The root now has Work's own manifest (`/manifest.webmanifest`: Cronum Work,
  opening at `/` with all of Work in scope) and Work's home-screen icons, so adding it from the
  "Which do you want to use?" page (`/?modules`, the top of the rail) installs Work, which opens
  on the module used last. If an iPhone keeps the address it was added at instead of the
  manifest's, opening it from the home screen still goes on to the module. Nothing to set.

## 0.3.1 — 2026-10-19

- **From one module to another without an empty screen** (suite-core 0.92.0). Going from one
  module to another loaded the other one's page request after request: over half a second of
  empty screen on a computer, a second on a phone, and the rail last. The host now names in each
  module's page everything it will ask for first, so it all comes at once. The kit asks for each
  catalog once and draws the rail with the frame, and one page fades into the next (200 ms, the
  rail standing still; not for anyone who asks for less motion). In a test with 45 ms to the
  server, the new module shows 0.40–0.61 s after the click instead of 0.81–0.87 s (on a phone,
  0.65–0.85 s instead of 1.37–1.44 s). No migration, nothing to set.

## 0.3.0 — 2026-10-18

Work runs what the four apps run on their own, ahead of bringing their data in: every module
at its repository's `main`, and suite-core at a version that contains every one they were
tested on.

- **The modules, as they are today:**

  | Module | Before | Now |
  | --- | --- | --- |
  | Tasks | 1.66.1 (`6d2f074`) | 1.68.0 (`cbc5940`) |
  | Projects | 0.35.2 (`97bac70`) | 0.35.2 (`97bac70`), unchanged |
  | Next | 0.16.1 (`c1d9877`) | 0.17.0 (`393eedb`) |
  | Notes | 0.20.0 (`e424197`) | 0.25.0 (`4aadb3a`) |

  No module brings a migration or a table.
- **suite-core 0.66.0 → 0.91.0** (`799c5d1`). Tasks and Notes were tested on 0.90.0, Projects on
  0.62.0, Next on 0.61.0: all of them are in it.
  - **Suite migration 22 (`device-tokens`)**: the tables `device_tokens` and `device_codes`,
    empty, as phones signing in with a device token is off in a host. It is the only migration,
    and it has no way back: once it has run on a database, Work 0.2.0 no longer starts on it
    (`migrate.js` refuses migrations it doesn't know). A problem after deploying is fixed forward.
  - **The apps' old addresses, for a while** (0.91.0, `LEGACY_DOMAINS`, suite-core
    architecture §21.2.1): with `LEGACY_DOMAINS=tasks.cronumstudio.com=tasks,…` and those domains
    pointed at Work, each answers as its app did. Its `/mcp` is the module's connector as it was
    (its tools without the `tasks_` prefix, its old names, instructions and prompts), so
    people's connectors need nothing; its `/sw.js` removes itself and opens the module here; any
    other path goes to the same one under `/<module>/` (302, 307 for a write). Set
    on the day the apps move in, emptied a few days later; empty, nothing of it runs. In
    `.env.example`.
  - Nothing a host must set: the new settings (stores, RevenueCat, organizations' kinds, device
    tokens) are off unless asked for. The kit's service worker also keeps `suite/plan.js` and
    `suite/push.js`, both served under each module.
- **Assistants can attach files**: `tasks_attach_to_task` and `notes_attach_to_note`, from a
  public link or a one-time upload link at the module's own address
  (`/tasks/api/mcp-uploads/…`, `/notes/api/mcp-uploads/…`). `tasks_get_task` names a task's
  attachments.
- **Next's `next_session_review`** and the prompt `next_close_session`: what a working session
  leaves open before it is archived. Notes offers its standing instruction on connecting and in
  Settings › Your AI (`notes_setup_notes`).
- **Offline-fast in Tasks and Notes**: once a request finds no signal, reads come from the
  device's copy and changes go to the queue at once, and the module asks its own `/<module>/version`
  now and then to know when the signal is back. Requests give up after 8 seconds
  (suite-core 0.90.0 `setPatience`).
- **Notes**: a note's files count for its notebook's owner, whoever sent them, and the
  `cronum-work` plans cap them per note (`files.per_note`: 10 in Free, no limit in Pro).
- **Bringing the apps' data in says who arrives switched off** (`scripts/merge-apps.mjs`). Since
  suite-core 0.84.0 an account a whole install's copy creates keeps the day it waits to be deleted,
  and here one account holds every module's data: someone who asked to delete their account in
  Tasks and goes on using Notes would arrive switched off, and the sweep, a minute after Work
  starts, would take their notes too. The run now names everyone switched off in each copy, and
  with `--apply` it ends with a problem for every account that arrives switched off (and when it
  would be deleted), for whoever runs it to decide before Work starts on that folder.
- A database made by 0.2.0 starts on this version with only suite migration 22 applied and every
  module's data as it was.

## 0.2.0 — 2026-10-17

- **Another product's sales are kept out.** The Paddle account that sells Cronum Work Pro will
  also sell another app on its own, and Paddle sends every event to every notification destination.
  Work's destination (`/api/billing/webhook`) now takes only Work's own sales
  (`work.config.js` `billing`, suite-core 0.66.0):
  - an event for a product Work doesn't sell (`ignoreUnknownProducts`) gives nothing: no customer
    is linked to anyone here, nothing waits for its person, and only the event's id, type and
    outcome are kept;
  - Work's checkout writes `custom_data.app: 'work'` (`app`), and an event whose checkout named
    another app is kept out the same way, even when it names a product key Work also
    has (`pro-monthly`);
  - Work's own sales still give Pro in every module, and so do those made before checkouts said
    which app sold them: they carry no app and are judged by their product.

  Not yet: taking the product only from Work's own prices (`strictPrices`) and keeping out every
  Paddle product but Work's (`paddleProductIds`). Both need Work's Paddle product ids and come in
  a later version. Until then, the other app's sale is kept out only if its checkout names its app
  (`custom_data.app`) or a product key Work doesn't have: the product of a price Work
  doesn't list still comes from `custom_data.product`, so such a sale with no app that names
  `pro-monthly` would give Cronum Work Pro. That app sells nothing yet; its billing goes on only
  with both, or once Work has `strictPrices` and `paddleProductIds`.
- **suite-core 0.64.0 → 0.66.0.** 0.65.0 changes nothing for Work, whose MCP is on (an app with
  its MCP off now answers a JSON 404 at `/mcp` and offers no AI connector). 0.66.0 brings the
  guards above, all off unless the config turns them on. Neither brings a suite migration: a
  database of 0.1.0 starts as it was. Every module still runs on a suite-core this one contains.
- Work is not deployed yet, and nothing changes for the four apps that run on their own.

## 0.1.0 — 2026-10-09

- Tasks, Projects, Next and Notes as modules of one app: one sign-in, one database, links between
  the modules, one plan and one payment for all of them. Until 0.2.0 the changes were not listed
  here.
