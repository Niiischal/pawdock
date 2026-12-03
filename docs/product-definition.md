# Pawdock — Product Definition

Nov 30, 2026 · @Nischal Khatiwada

## 1. Product summary

Pawdock is a shared pet-care app for households with dogs and cats: everyone who looks after the pet sees the same profile, health record and reminders, and anyone can snap or share a document and let Pawdock turn it into the right record.

**One-line pitch:** Your pet's care, shared by the whole household — never miss a dose, a vaccine or a feeding again.

**Vision:** Every pet has one trusted, shared home for its health and daily care, kept up to date with almost no typing.

**The question the app answers every day:** "What does my pet need today?"

**Two product areas:**

1. **Pet care management** — daily routines and activity tracking, health, appointments, medication, vaccinations and expenses. This is the daily-use engine.
2. **Pet memory** — photos, milestones, documents, saved products, useful links and personal notes. This is the pet's life story and reference library, which makes Pawdock hard to leave.

**What Pawdock is:**

- A shared household space for each pet's profile, health history and care routine.
- A reminder system the whole household trusts for medications, vaccines, parasite prevention and vet follow-ups.
- A capture tool: photograph a vaccination card or share a vet PDF, and AI drafts the record and the next reminder.
- A handoff tool for sitters, walkers and relatives looking after the pet.

**What Pawdock is not (at launch):**

- Not a social network or pet content feed.
- Not a telehealth or vet-booking service.
- Not a marketplace or pet shop.
- Not a general bookmarking app; saved links and products always belong to a specific pet's memory.
- Not for species beyond dogs and cats yet.

## 2. Problem and opportunity

Pet care in multi-person homes breaks down at the handoffs: nobody is sure who fed the cat, whether the monthly flea treatment was given, or where the vaccination card went.

**Pains we solve:**

- **Double or missed care.** Two people feed the dog, or nobody gives the evening medication, because there is no shared record of what happened.
- **Forgotten recurring health tasks.** Vaccines, deworming, flea and tick prevention and vet re-checks come every few weeks or months — long enough to forget, short enough to matter.
- **Scattered records.** Vaccination cards, invoices, prescriptions and lab results live in drawers, email, WhatsApp and camera rolls. At a new vet, a boarding kennel or an emergency, they can't be found.
- **Painful handoffs.** Briefing a sitter, walker or relative means a long text message that's out of date by the next trip.
- **Typing fatigue.** Most pet apps need manual entry, so records go stale after the first few weeks.

**Why existing apps fall short:** most are built for one owner on one phone, rely on manual data entry, and lean on daily logging that people abandon. Few make the household the unit, and few turn real-world documents into records automatically.

**Why now:** AI can now reliably read a photo of a vaccination card or a vet PDF and extract structured data cheaply, which removes the typing that killed earlier pet record apps.

## 3. Target users and personas

The primary target is a household of two or more adults sharing care of at least one dog or cat; the household, not the individual, is the customer.

| Persona | Who they are | Main need | Role in Pawdock |
| --- | --- | --- | --- |
| The Organizer | The person who books the vet and remembers the vaccines, usually the account creator | Stop carrying the whole mental load alone | Owner; sets up pets, invites others, pays |
| The Partner / Family member | Shares feeding, walks and meds but doesn't track dates | Know what's done and what's due without asking | Member; ticks off tasks, gets reminders |
| The Multi-pet household | Two or more pets with different meds and schedules | Keep each pet's routine straight | Owner or member; heavy reminder user |
| The Senior or chronic-condition pet owner | Pet on daily medication or special diet | Never miss a dose; share history with the vet | Owner; most likely to pay |
| The Caregiver | Sitter, walker, neighbor or relative minding the pet temporarily | Clear instructions and one place to confirm what they did | Limited-access guest (post-MVP) |

**Primary launch segment:** couples and families with one or two pets, at least one on a recurring treatment (flea/tick, heartworm, medication). They feel the pain monthly and see the value in the first reminder.

**Secondary segment:** new pet owners in their first year — puppy and kitten vaccine schedules generate a burst of reminders and records.

**Not targeted at launch:** breeders, shelters, vet clinics and professional pet businesses. They need features such as litters, client management and bulk records.

## 4. Value proposition and positioning

Pawdock's promise is shared certainty: everyone in the home knows what the pet needs, what's been done, and what's next — with almost no typing.

**Positioning statement:** For households that share care of a dog or cat, Pawdock is the shared pet-care app that keeps everyone in sync on health and daily care. Unlike single-owner pet trackers, Pawdock is built around the household and turns photos and documents into records and reminders automatically.

**Three pillars:**

1. **Shared by default.** One pet, one household, every member sees the same truth in real time.
2. **Never miss what matters.** Reliable, household-wide reminders for meds, vaccines, prevention and vet visits, with clear "done by whom" status.
3. **Snap it, sorted.** Photograph or share any pet document and Pawdock drafts the record and the follow-up reminder for you to confirm.

**Proof points we must deliver on:**

- A partner joins and sees the pet within two minutes of an invite.
- A vaccination card photo becomes a confirmed record plus next-due reminder in under a minute.
- A completed task shows who did it and when, on every member's phone.

**Tone and brand:** warm, calm and practical. Reassuring rather than cute; competent rather than clinical.

## 5. Core product loop

Pawdock's habit is a four-step loop: capture a real document, let AI turn it into a record and reminder, remind the whole household, and let anyone mark it done.

```
1 Capture        → snap a vaccine card or share a vet PDF; saved instantly
2 Organize       → AI drafts the record and next reminder; a person confirms
3 Remind         → whole household gets due-date alerts (meds, vaccines, prevention, vet visits)
4 Act together   → one tap marks it done for everyone, showing who and when
                   (next vet visit brings new documents → back to 1)
```

Each vet visit, prescription or new vaccine restarts the loop, so the app grows more useful the longer a household uses it. Daily care check-offs (feeding, walks) ride on the same "remind → act together" half of the loop.

## 6. Feature specification

Pawdock has ten modules in two areas: pet care management (6.3, 6.4, 6.5, 6.9) and pet memory (6.10), with the Inbox (6.6) feeding both. Release tags: **MVP** = private beta, **v1** = public launch, **Later** = after launch based on data.

### 6.1 Account, household and members

| Feature | What it does | Release |
| --- | --- | --- |
| Sign up / sign in | Email, Apple and Google sign-in | MVP (email), v1 (Apple/Google) |
| Household creation | Every account starts with a household; pets belong to the household, not a person | MVP |
| Invite members | Invite by link or email; invitee lands straight in the household | MVP |
| Roles | Owner, Admin, Member; Owner/Admin manage members and settings | MVP |
| Multiple households | One person can belong to several (e.g. own home + parents' dog) | v1 |
| Remove member / leave household | Immediate loss of access | MVP |
| Ownership transfer | Owner hands the household to another member | v1 |

#### Household roles and permissions

A pet belongs to exactly one household, never to a person; a household can have many pets, and a person can belong to several households. Everyone can add and edit their own entries; deleting other people's entries or a pet is limited to Owner and Admin.

| Role | View | Add & edit own | Delete others' entries / pets | Manage members | Billing & delete household |
| --- | --- | --- | --- | --- | --- |
| Owner | All | Yes | Yes | Yes | Yes |
| Admin | All | Yes | Yes | Yes | No |
| Member | All | Yes | No | No | No |
| Caregiver (v1) | Selected pets, care guide | Tasks, notes, photos | No | No | No |

**Defaults:**

- The person who creates the household is Owner.
- The first partner invited joins as Admin by default, so two adults share control equally; later invitees join as Member unless chosen otherwise.
- Caregivers see only selected pets and the care guide, never expenses, documents or members, and their access expires automatically.

**When people leave:**

- **Owner deletes their account:** they must transfer ownership first; otherwise it passes to the longest-standing Admin.
- **Member is removed or leaves:** access ends immediately; their past logs stay in the pet's history with their name.
- **Household splits (e.g. a couple separates):** a pet can be moved, with its full history, to another household (Later).
- **Pet passes away:** Owner or Admin archives it to memorial mode; history is kept.

**Subscription:** Plus belongs to the household and is paid by one person, usually the Owner. If the payer leaves or stops paying, the household returns to Free without losing data; anything above Free limits becomes read-only, not deleted.

### 6.2 Pet profiles

| Feature | What it does | Release |
| --- | --- | --- |
| Add pet | Name, species (dog/cat), breed, sex, birthday or approximate age, photo | MVP |
| Profile details | Weight, neutered status, microchip number, color, allergies, conditions, diet notes | MVP |
| Key contacts | Vet clinic, emergency vet, groomer, insurance policy number | MVP |
| Weight history | Track weight over time with a simple chart | v1 |
| Pet passport / summary | One-page shareable summary of identity, health and contacts; export as PDF | v1 |
| Memorial / archive pet | Respectfully archive a pet that has died, keeping its history | v1 |

### 6.3 Health records

| Feature | What it does | Release |
| --- | --- | --- |
| Vaccinations | Vaccine, date given, next due date, clinic, attached proof | MVP |
| Parasite prevention | Flea/tick, deworming, heartworm with product and interval | MVP |
| Medications | Drug, dose, frequency, start/end date, reason | MVP |
| Vet visits | Date, reason, clinic, notes, attached documents | MVP |
| Conditions and allergies | Ongoing conditions and known allergies, surfaced on the profile | MVP |
| Documents | Store lab results, invoices, prescriptions, certificates | MVP |
| Health timeline | Single chronological view of every health event | v1 |
| Vet-visit prep | Auto-summary of recent history and symptoms to show the vet | Later |
| Symptom notes | Log a symptom with photo; see patterns over time | Later |

### 6.4 Reminders and care schedule

| Feature | What it does | Release |
| --- | --- | --- |
| Appointments | Vet, grooming and training appointments with time, place and notes; reminder beforehand; follow-up notes after | MVP |
| One-off reminders | E.g. vet re-check on a date | MVP |
| Recurring reminders | Daily, weekly, every N weeks/months, yearly | MVP |
| Household-wide delivery | All members (or chosen members) are notified | MVP |
| Done by whom | Mark done; everyone sees who completed it and when | MVP |
| Snooze / skip | With reason, visible to household | MVP |
| Auto-generated reminders | Confirming a vaccine or medication record proposes the next reminder | MVP |
| Overdue escalation | Gentle follow-up if a critical reminder isn't done | v1 |
| Assign to a person | "Sam does the morning walk" | v1 |
| Calendar view | Month and agenda views across pets | v1 |
| Calendar sync | Export to Google/Apple calendar | Later |

### 6.5 Daily routines and activity tracking

This module powers the home screen's answer to "What does my pet need today?" Logging stays one tap by default, with details optional, so tracking never becomes a chore.

| Feature | What it does | Release |
| --- | --- | --- |
| Routine setup | Feeding (food, amount, times), walks, medication, litter, grooming and play routines per pet, with who's usually responsible | MVP |
| Today checklist | Everything due today across pets, ordered by time, with overdue items on top | MVP |
| One-tap log | Fed, walked, meds given, litter cleaned, played — attributed to the person | MVP |
| Optional details | Walk duration, food amount, water, bathroom, mood, notes, photo | MVP |
| Unplanned activity | Log anything outside the routine (treat, bath, vomiting, limping) | MVP |
| Activity history | Per pet, per day, filterable by type and person | MVP |
| Weekly summary | "Max had 12 walks and 14 meals this week; 1 missed tablet" | v1 |
| Trends | Charts of walks, feeding consistency, weight, symptoms over time | v1 |
| GPS walk tracking | Route, distance and time for walks | Later |

### 6.6 Pawdock Inbox (capture)

| Feature | What it does | Release |
| --- | --- | --- |
| Share to Pawdock | iOS and Android share sheet for photos, PDFs, links and text | MVP |
| In-app capture | Camera scan of a document; upload from files | MVP |
| Save first | Item saved instantly, usable before AI finishes | MVP |
| AI document reading | Extracts pet, record type, dates, vaccine/drug names from cards, invoices, prescriptions | MVP |
| Suggested actions | "Add rabies vaccine record + reminder for next year?" — confirm, edit or dismiss | MVP |
| Pet assignment | AI suggests which pet; user confirms | MVP |
| Save links and tips | Training videos, product links, articles — filed into the pet's memory (6.10) | v1 |
| Search | Across documents and saved items | v1 |
| Email forwarding | A personal address to forward vet emails into the Inbox | Later |

### 6.7 Caregiver handoff

| Feature | What it does | Release |
| --- | --- | --- |
| Care guide | Auto-built from the profile: feeding, meds, routines, vet and emergency contacts | v1 |
| Guest access | Time-limited access for a sitter to selected pets; can tick off tasks only | v1 |
| Share as link | Read-only care guide link for someone without the app | v1 |
| Visit log for owner | Owner sees what the sitter did each day | v1 |

### 6.8 Settings, privacy and support

| Feature | What it does | Release |
| --- | --- | --- |
| Notification preferences | Per person, per pet, per reminder type; quiet hours | MVP |
| Units and locale | kg/lb, date format, timezone per person | MVP |
| Data export | Export all pet data and documents | MVP |
| Account deletion | Full deletion, as required by app stores | MVP |
| Help and feedback | In-app feedback and FAQ | MVP |
| Subscription management | Plan, upgrade, restore purchases | v1 |

### 6.9 Expenses

| Feature | What it does | Release |
| --- | --- | --- |
| Log an expense | Amount, date, pet, category (vet, food, medication, grooming, insurance, supplies, other), note | v1 |
| Receipt capture | Snap or share a receipt; AI drafts the expense for confirmation | v1 |
| Link to care | A vet visit or medication record can carry its cost | v1 |
| Monthly totals | Spending per pet and per category, in the household currency | v1 |
| Export | CSV of expenses for budgeting or insurance claims | v1 |
| Budgets and alerts | Monthly budget per pet with gentle alerts | Later |

### 6.10 Pet memory

Pet memory is the emotional side of Pawdock: everything that makes up the pet's life, organized by pet and searchable.

| Feature | What it does | Release |
| --- | --- | --- |
| Photo gallery | Per-pet photos added by any household member, with captions and dates | MVP |
| Personal notes | Free notes per pet (quirks, likes, fears, behavior) | MVP |
| Documents | Same files as health records, browsable in one place | MVP |
| Milestones | Gotcha day, birthdays, first walk, training wins, with photo; birthday and adoption anniversaries remembered automatically | v1 |
| Saved products | Food, toys and supplies the pet uses or might need, with link and notes | v1 |
| Useful links | Training videos, articles and tips, filed by pet and topic | v1 |
| Memory timeline | Photos, milestones and notes on one scrollable life timeline | v1 |
| Yearly recap | Shareable "Max's year" summary | Later |
| Memory book | Printable or PDF life book, including memorial mode | Later |

## 7. Release scope

The MVP proves one thing: that a household will share a pet, trust Pawdock's reminders, and capture at least one real document. Everything else waits.

**MVP (private beta, 20–50 households):**

- Household with invites and three roles
- Dog and cat profiles with key contacts
- Vaccinations, parasite prevention, medications, vet visits, documents
- Appointments, one-off and recurring reminders with household-wide "done by whom"
- Daily routines, Today checklist, one-tap activity logging and activity history
- Share-to-Pawdock and in-app scan, with AI drafting records and reminders
- Pet memory basics (photos, notes, documents), notification preferences, data export, account deletion

**v1 (public launch):**

- Apple and Google sign-in, multiple households, ownership transfer
- Caregiver handoff: care guide, guest access, shareable link
- Calendar view, assigned reminders, overdue escalation
- Health timeline, weight history, weekly care summary and trends, pet passport PDF
- Expenses with receipt capture; milestones, saved products, useful links and memory timeline; Inbox search
- Paid plan and subscription management

**Later (decided by beta data):**

- Vet-visit prep summaries and symptom notes
- Calendar sync and email forwarding into the Inbox
- GPS walk tracking, yearly recap and memory book
- Expense budgets and alerts
- More species
- Partnerships with vets, insurers and local pet services

**Explicitly out of scope:** social feed, pet community, marketplace, telehealth, vet booking, breeding and shelter tools, AI medical diagnosis.

## 8. Key user journeys

Five journeys define the MVP; each must work end to end on both iOS and Android before beta.

**Journey 1 — First setup (target: under 3 minutes)**

1. Download, sign up, name the household (prefilled "Your name's home").
2. Add first pet: name, dog or cat, photo, birthday.
3. Prompt: "Got a vaccination card or vet document? Snap it now." (skippable).
4. Prompt: "Who else looks after Max?" — share an invite link.
5. Ask for notification permission after the first reminder is created, not at launch.

**Journey 2 — Partner joins**

1. Partner taps the invite link and installs the app.
2. Signs up and lands directly in the household with Max visible.
3. Sees today's tasks and upcoming reminders; no setup needed.

**Journey 3 — Snap a document into records**

1. User photographs the vaccination card, or shares a vet PDF from email.
2. Item saves instantly to the Inbox as "Reading…".
3. AI finds: Max, rabies vaccine, given 12 Mar, next due 12 Mar next year.
4. User reviews a card: "Add vaccine record" and "Remind household 2 weeks before due".
5. Confirms; the record appears in Health and the reminder in the schedule.

**Journey 4 — Daily shared care**

1. Morning notification: "Luna's thyroid tablet is due."
2. Partner taps "Given" from the notification.
3. Everyone else's reminder clears, showing "Given by Sam, 8:04am". Nobody doubles the dose.

**Journey 5 — Going away (v1)**

1. Owner opens "Care guide" for Max, reviews the auto-filled instructions.
2. Invites a sitter as a guest for 5 days, or shares a read-only link.
3. Sitter ticks off feeds and walks; owner sees updates while away.
4. Guest access expires automatically.

## 9. Navigation and screens

Four bottom tabs — Today, Pets, Inbox, Household — plus a central "+" capture button; the calendar lives inside Today until v1.

| Tab | Purpose | Key screens | Release |
| --- | --- | --- | --- |
| Today | Answers "What does my pet need today?" across all pets | Today checklist (routines, meds, appointments), quick activity log, upcoming reminders, recent household activity, reminder detail | MVP (calendar view v1) |
| Pets | Everything about each pet | Pet list, pet profile (Overview, Care & activity, Health, Memory, Expenses), add/edit pet, record detail, care guide (v1) | MVP |
| + (capture) | Fastest way to add anything | Scan document, upload file, log care, add reminder, add record | MVP |
| Inbox | Captured items and AI suggestions to review | Inbox list (Needs review / Done), item detail, suggestion review card | MVP |
| Household | People and settings | Members, invite, roles, notification preferences, profile, units, subscription (v1), export, delete account | MVP |

**Onboarding screens (MVP):** welcome, sign up/in, name household, add first pet, optional first document scan, invite, notification permission.

**Share extension screens (MVP):** pick household (if several), pick pet or "Let Pawdock decide", save confirmation. One screen, under 5 seconds.

**Empty states matter:** each tab's empty state should prompt the single most valuable next action (add pet, scan a document, invite someone).

## 10. AI principles

AI in Pawdock drafts and organizes; people decide. It never gives medical advice and never creates a record or reminder without a human confirming it.

- **Suggest, never act.** Every AI output is a draft card the user confirms, edits or dismisses.
- **Saving never waits for AI.** Captured items are usable immediately; AI fills in afterwards.
- **Show the source.** Each extracted field links back to the photo or page it came from, so users can check it.
- **Say when unsure.** Low-confidence fields are flagged ("Couldn't read the date — please check") rather than guessed.
- **No diagnosis.** Pawdock doesn't interpret symptoms or recommend treatments. Health questions point to the vet.
- **Respect user edits.** AI never overwrites something a person entered.
- **Spend AI where it matters.** Documents and photos of records get full extraction; links get cheap metadata first.

**What AI does at MVP:** read vaccination cards, invoices, prescriptions and lab reports; identify the pet; extract record type, dates, product names and next-due dates; propose the matching record and reminder.

**What AI could do later:** vet-visit summaries, trend notes ("Max's weight is up 8% since spring"), organizing saved tips by topic, natural-language reminders ("remind us to give Luna her pill every evening").

## 11. Notifications

Notifications are Pawdock's core product surface, so they must be few, accurate and actionable; one wrong or noisy alert erodes trust in all of them.

| Type | Example | Who gets it | Default |
| --- | --- | --- | --- |
| Care due | "Luna's thyroid tablet is due" | Assigned person, else all members | On |
| Health due soon | "Max's rabies vaccine is due in 2 weeks" | All members | On |
| Overdue | "Flea treatment is 2 days overdue" | All members, once | On (v1) |
| Completed by someone | "Sam gave Luna her tablet" | Others who got the reminder | Silent update by default |
| AI ready | "We found a vaccine record in your photo — review it" | Person who captured it | On |
| Household changes | "Priya joined your household" | Owner/Admins | On |
| Sitter activity (v1) | "Alex walked Max at 6pm" | Owner | On |

**Rules:**

- Every notification has a direct action (Done, Snooze, Review).
- Completing a task anywhere clears it on every household device.
- Respect each person's quiet hours and timezone.
- No marketing pushes; product tips belong in-app.
- Group multiple same-time tasks into one notification.

## 12. Monetization and pricing

Pawdock is freemium with one subscription per household: Free is complete for a single owner and includes one partner; Pawdock Plus is **$4.99/month or $39.99/year**, priced in the upper-middle of the market (competitors range from about $18 to $50 a year). Figures below are estimates to validate in beta.

**Single user vs shared:** Pawdock must work fully for someone who never invites anyone. Basic sharing (you + 1) stays free because every invited partner is a free new user, two-person households retain better, and competitors such as PokiPaw and DogCat already give partner sharing away. Plus charges for *more* sharing, not the first invite.

|  | Free | Pawdock Plus (per household) |
| --- | --- | --- |
| Who it's for | Solo owners and couples with one pet | Families, multi-pet homes, anyone using sitters |
| Pets | 1 | Unlimited |
| Household members | You + 1 (partner) | Unlimited |
| Caregiver / sitter access | — | Included |
| Daily routines, reminders, activity log | Full | Full |
| Health records and appointments | Full | Full |
| Inbox saving | Unlimited saves | Unlimited saves |
| AI document and receipt reading | 5 per month | Unlimited |
| Photos and memories | Up to 100 photos | Unlimited, plus milestones timeline and yearly recap |
| Expenses | Basic logging | Monthly insights, export, budgets |
| Trends and weekly summaries | — | Included |
| Document storage | 100 MB | 10 GB |
| Pet passport PDF | Basic export | Formatted passport |
| Price | Free | $4.99/month or $39.99/year, with regional pricing |

**Lifetime option (test after launch):** about $99 once, for people who dislike subscriptions. WagWatch and Tavi both offer one.

**Principles:**

- Never paywall safety: routines, reminders, health records and appointments stay free.
- Charge the household, not each person, so inviting family is never discouraged.
- Never limit saving to the Inbox; limit AI processing instead.
- Upgrade moments come after people rely on the app: adding a second pet, inviting a third member, booking a sitter, hitting the photo limit.
- Offer a 14–30 day Plus trial at those moments rather than at signup; longer trials convert better.
- Promote the yearly plan and use app-store regional pricing.

**Unit economics (estimate, per paying household per year):**

| Item | Per year |
| --- | --- |
| Average revenue (mostly yearly plans, some monthly) | \~$45 |
| App store fee (15% with Apple's Small Business Program; 15% on Google Play subscriptions) | –$6.75 |
| AI, storage and notifications | –$1 to $2 |
| **Kept per paying household** | **about $36** |

AI is a small cost: about $0.05–0.10 per active household per month using Claude Haiku 5.5 for most extraction and Sonnet 5.5 for hard documents, at list prices checked December 2026.

**Profit scenarios (before marketing, salary, taxes and support time):**

| Paying households | Revenue / year | After store fee | Running costs | Profit / year | Downloads needed at \~2% conversion |
| --- | --- | --- | --- | --- | --- |
| 500 | $22,500 | $19,100 | \~$4,000 | \~$15,000 | \~25,000 |
| 2,000 | $90,000 | $76,500 | \~$10,000 | \~$66,500 | \~100,000 |
| 10,000 | $450,000 | $382,500 | \~$45,000 | \~$337,500 | \~500,000 |

The \~2% figure is RevenueCat's 2026 median Day-35 download-to-paid conversion for freemium apps; strong onboarding and trials can roughly double it. Revenue per install is several times lower in South and Southeast Asia than in North America, so market mix strongly affects these numbers. A realistic first-year target is 500–2,000 paying households.

**Alternative considered:** free for one person, paid as soon as you share (e.g. $9.99/month Household). Rejected for launch: about double the market's top price, and it blocks the core household loop. Revisit only if beta interviews show couples will pay immediately for sharing.

**Future revenue (Later, only after strong retention):** partnerships with vet clinics (records sharing), pet insurance referrals, and local services such as groomers and sitters. Avoid ads; they undermine the trust a health app depends on.

## 13. Go-to-market and growth

Growth should come from the product's own sharing loops first, and from places pet owners already gather second; paid acquisition waits until retention is proven.

**Built-in growth loops:**

- **Household invite:** every new household should bring in a second person. Target: 50%+ of households with 2+ members.
- **Caregiver link:** each shared care guide is seen by a sitter or relative who may own pets themselves. Include a light "Made with Pawdock" footer.
- **Pet passport:** a polished shareable summary that owners send to vets, groomers and kennels.

**Launch channels:**

1. **Beta from personal networks** — 20–50 households recruited directly, onboarded personally.
2. **Local vets, groomers and pet shops** — a QR card: "Never lose your vaccination card again."
3. **Pet communities** — local Facebook groups, Reddit, adoption and rescue groups (new adopters are ideal users).
4. **Content** — short videos showing "photo of vaccine card → reminder in 20 seconds".
5. **App store optimization** — target searches such as "pet vaccine reminder", "dog medication tracker", "shared pet care".

**Launch market:** choose one or two countries for beta where you can personally reach users and partners, then expand. Confirm currency, language and the vaccination schedules common there before launch.

## 14. Metrics and success criteria

The north-star metric is **weekly active households that complete at least one reminder or care task** — it captures shared use and real value together. Targets below are beta goals to calibrate, not industry benchmarks.

| Metric | Definition | Beta target |
| --- | --- | --- |
| Activation | New household adds a pet and creates or confirms at least one reminder in the first 24 hours | 60%+ |
| Household spread | Households with 2+ active members within 14 days | 50%+ |
| Capture adoption | Households that capture at least one document in week 1 | 40%+ |
| AI acceptance | AI suggestions confirmed (with or without edits) | 70%+ |
| AI accuracy | Confirmed suggestions needing no edits | 80%+ |
| Reminder completion | Reminders marked done within 24 hours of due | 70%+ |
| Week-4 retention | Households active in week 4 | 40%+ |
| Week-8 retention | Households active in week 8 | 30%+ |
| Willingness to pay | Beta households that pay or commit to paying | 10%+ |

**Go / no-go for public launch:** household spread, week-4 retention and willingness to pay all at or near target. If retention is weak, fix the core loop before adding features.

## 15. Validation plan

Before building v1, spend about 2 weeks testing the riskiest assumptions with real owners, then 6–8 weeks running the MVP beta.

**Step 1 — Talk to 15–20 pet owners (week 1–2):**

- How do you track vaccines, meds and flea treatment today? What went wrong last time?
- Who else in your home looks after the pet? How do you coordinate?
- Where are your pet's records right now? Can you find the vaccination card?
- Have you ever missed or doubled a dose or treatment?
- Would you pay for this? What would make it worth it?

**Step 2 — Concierge test:** ask 5–10 owners to send photos of their pet documents; build their records and reminders by hand (or with AI behind the scenes). See whether they act on the reminders and whether their partner wants in.

**Step 3 — MVP beta (20–50 households, 6–8 weeks):** track the metrics in section 14 weekly, interview 5 households every two weeks, and watch for where people drop off.

**Assumptions to prove or kill:**

| Assumption | How we test it | Kill signal |
| --- | --- | --- |
| Households want shared pet care | Invite rate, 2+ member households | Under 30% invite anyone |
| Reminders bring people back | Reminder completion, week-4 retention | Retention under 20% at week 4 |
| People will capture documents | Captures per household in week 1 | Most never capture |
| AI extraction is accurate enough | Edit and dismiss rates | Over 40% of suggestions dismissed |
| Someone will pay | Paid conversion or pre-commitment | Nobody pays after real use |

## 16. Competitive landscape

Pawdock's care features are table stakes: competitors already offer shared records, reminders, routines, expenses and memories. What no pet app currently offers is the share-sheet Inbox — saving links, reels, products and documents from any app into a specific pet's care, health or memory. Researched December 2026 from each company's site and store listing.

| Pawdock feature | Pet Vault | PokiPaw | WagWatch | 11pets |
| --- | --- | --- | --- | --- |
| Household sharing with "done by whom" | Yes, owner/admin/member/sitter roles | Yes, all members edit | Yes | Premium only |
| Sitter access with expiry | Yes | Not seen | Yes (temporary passes) | Not seen |
| Vaccines, meds, vet visits, documents | Yes | Yes | Yes | Yes |
| Reminders | Yes | Yes | Yes | Premium only |
| Daily routines and activity logging | Yes, plus voice | Yes (journal) | Yes, core focus | Yes |
| AI reads documents into records + reminders | Yes | Not seen | Partial (label/vaccine scan) | Not seen |
| Expenses | Yes, with receipts | Yes, with budgets | No | Not seen |
| Photos, milestones, memorial | Yes, with yearly recap | Partial | Photos (Premium) | Photos |
| Emergency card / lost-pet profile | Yes | Yes | No | Not seen |
| Share-sheet Inbox from any app | No | No | No | No |
| Saved products and links per pet | No | No | No | No |
| Price per year | $49.99 | $24.99 | $24.99 | In-app purchases |

**Closest competitor: Pet Vault.** It matches most of Pawdock's plan: household roles including sitters, AI document scanning into records with reminders, voice logging, expenses with receipts, milestones, yearly recap, memorial mode, emergency card, public profile and pet transfer, at $49.99/year.

**Other notable competitors:** PokiPaw (generous free tier with partner sharing, lost-pet reporting, 9 languages, $24.99/year), WagWatch (daily logging for senior and sick pets, widgets, Apple Watch, offline, $24.99/year), and 11pets (older; reminders and family are Premium). General save-anything apps such as Sorti and Stasht do share-sheet capture, but none is built around a pet.

**What competitors have that we don't:**

- **Voice logging** ("gave the tablet, walked 30 minutes"). Pet Vault has this.
- **Emergency card and lost-pet profile.** Cheap to build and valuable when needed.
- **Home-screen widgets, watch logging and offline mode.** These make the daily habit faster.
- **Vet share links and visit reports.**
- **More species and languages.** We're deliberately dogs and cats only, at least at launch.
- **AI symptom checks.** We excluded these on purpose, which is the right call for safety.

**Positioning implication:** make the Inbox the headline — "Everything you save about your pet, in one place, and it turns into care" — keep care features at parity, add the cheap gaps (emergency card, offline logging) early, and price at or below Pet Vault.

**Defensibility over time:** a household's accumulated health history, documents, saved content and routines make Pawdock hard to leave, and every member and caregiver added deepens the network inside each home.

## 17. Trust, privacy and data

Pawdock holds household members' names, addresses on documents, vet invoices and sometimes payment details on receipts, so it must be treated as personal data, not just pet data.

- **Private by default.** Nothing is public; every record is visible only to household members and explicitly invited guests.
- **Clear sharing.** Care guides and passports are shared only by explicit action, with links that can be revoked and expire.
- **AI data use.** State plainly which documents are sent to an AI provider, that they are not used to train models (choose a provider that guarantees this), and that users can delete them.
- **Export and deletion.** Users can export everything and delete their account and data at any time, as app stores require.
- **Leaving a household.** A member who leaves loses access immediately; the pet's records stay with the household.
- **Regulation.** Check the data-protection laws of each launch market (for example GDPR in the EU and UK) and publish a plain-language privacy policy before beta.
- **Not medical advice.** A clear disclaimer that Pawdock organizes records and reminders but doesn't replace a vet.

## 18. Risks and mitigations

The biggest risk is retention: pet apps are easy to download and easy to forget, so every mitigation below protects the reminder-and-share loop.

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Users stop opening the app after setup | High | High | Lead with recurring health reminders; auto-create them from captured documents; one-tap actions in notifications |
| Partners never join | Medium | High | Invite prompt in onboarding and after first reminder; household pricing; value visible on first open |
| AI misreads a date or dose | Medium | High | Confirmation required; show the source image; flag low confidence; never auto-create records |
| A missed notification causes a missed dose | Low | High | Reliable scheduling, delivery monitoring, in-app Today list as backup, clear disclaimer |
| Low willingness to pay | High | High | Test pricing in beta; paid features tied to multi-pet, family and caregiver value |
| Scope creep slows launch | High | Medium | Strict MVP list (section 7); new ideas go to a "Later" backlog |
| Crowded app store | High | Medium | Clear household positioning; local channels (vets, rescues); strong store keywords |
| AI costs grow with usage | Medium | Medium | Free-tier limits; cheap extraction first; cache results |
| Privacy incident | Low | High | Private storage, strict access rules, security testing before beta |

## 19. Roadmap

Roughly six months from first interview to public launch, in four phases, each ending in a gate that must be passed before moving on.

| Phase | Weeks | Work | Gate to pass |
| --- | --- | --- | --- |
| 1 Validate | 1–2 | 15–20 interviews, concierge test, pricing reactions | Pain confirmed |
| 2 Build MVP | 3–10 | Household and pets, health and reminders, capture with AI | Loop works on iOS and Android |
| 3 Private beta | 11–18 | 20–50 households, weekly metrics, fix the core loop | Go/no-go: retention + paying |
| 4 Public launch (v1) | 19–26 | Caregiver handoff, calendar, timeline, paid Plus plan | — |

Weeks are counted from the start of validation and assume one developer; the go/no-go gate uses the targets in section 14. After launch, the "Later" list in section 7 is prioritized by beta data rather than by plan.

## 20. Open questions

These decisions should be settled before or during the beta.

- [ ] Which one or two countries are the launch markets?
- [ ] Which languages are needed at launch?
- [ ] Which vaccines and preventive treatments are common in those markets, to prefill record types?
- [ ] Final name check: is "Pawdock" available as a trademark and app-store name in launch markets? (Domain: pawdock.app; check who owns pawdock.shop and pawdock.store.)
- [ ] Pricing: confirm free-tier limits and the Plus price after beta conversations.
- [ ] Is the caregiver guest role part of Plus only, or partly free as a growth loop?
- [ ] Should saving links and tips stay in v1, or move to Later if capture usage is mostly documents?
- [ ] Which AI provider, and does it guarantee no training on user data?
- [ ] Local check: which of the researched competitors (Pet Vault, PokiPaw, WagWatch) are popular in the launch markets, and at what local prices?
- [ ] Who recruits and supports the first 20–50 beta households?
