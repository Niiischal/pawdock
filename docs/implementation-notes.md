# Pawdock — implementation notes

How to build what `product-definition.md` describes. These notes replace the earlier "PetStow implementation blueprint" (from ChatGPT): the shape is the same, with the gaps found in review fixed. Treat table and column names as a strong starting point, not gospel; keep the rules.

## 1. Architecture

- **Modular monolith:** one Expo app, one Supabase project, shared Zod/TS package. No microservices.
- **The household is the container.** Every record that belongs to a pet or household carries `household_id`. A free single user still has a one-member household, so upgrading or inviting never moves data.
- **Trusted operations go through the server:** household creation, invites, membership/role changes, ownership transfer, confirming AI suggestions, entitlement checks, subscription state. Use Edge Functions or `security definer` RPCs with `set search_path = ''`.
- **Background work** (AI enrichment, reminder occurrences, push delivery) runs from a database-backed queue / scheduled functions, never from an Edge Function after it has returned a response. Every job is idempotent.
- **Time:** store UTC `timestamptz`; routines store local times plus the household's IANA timezone; display in each person's timezone. Handle DST and travel.
- **Units and money:** weight as integer grams; money as integer minor units + ISO currency code.

## 2. Data model

Conventions on every table: `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` (trigger), `created_by uuid references profiles` where a person creates it, `household_id` where household-owned. Index `household_id` and the common sort keys.

### Accounts and households
- `profiles` — `id = auth.users.id`, full_name, avatar_path, timezone (from device, no hard-coded default), locale, weight_unit. **Created by trigger on `auth.users` insert.**
- `households` — name, timezone, currency_code, created_by.
- `household_members` — (household_id, user_id) pk, role `owner|admin|member` (later `caregiver`), joined_at. No client writes.
- `household_invitations` — household_id, invited_email (nullable for link invites), role (never owner), token_hash, invited_by, expires_at, accepted_at, accepted_by, revoked_at. Clients never see `token_hash`: admins list invites through a view or RPC that omits it. Accept through `accept-invitation` function (checks expiry, revoked, single use).
- `subscriptions` — household_id, plan `free|plus`, status, current_period_end, payer_user_id, store, store_ref. Server-written only (store webhooks).
- `push_tokens` — user_id, device_id, token, platform, updated_at; unique (user_id, device_id).
- `audit_logs` — household_id, actor_id, action, target, details jsonb. Write on membership changes and on edits/deletes of health records.

### Pets
- `pets` — household_id, name, species `dog|cat`, breed, sex, date_of_birth, birthday_is_approximate, adoption_date (gotcha day), color, neutered, microchip_number, weight_grams, allergies text[], conditions text, diet_notes, photo_path, status `active|memorial|archived`.
- `pet_contacts` — pet_id, kind `vet|emergency_vet|groomer|insurance|other`, name, phone, address, notes.
- `pet_weight_logs` — pet_id, weight_grams, measured_on.

### Daily care (routines are the single source of truth for schedules)
- `care_routines` — pet_id, title, kind `feeding|walk|medication|litter|grooming|play|other`, `times time[]` (local), `days_of_week smallint[]` (null = every day), usual_assignee, details jsonb (food, amount), is_active.
- `care_logs` — pet_id, routine_id (nullable for unplanned activity), occurrence_date (local date), scheduled_time (nullable), kind, status `done|skipped`, details jsonb (duration, amount, mood), note, photo_path, logged_by, logged_at. **Unique (routine_id, occurrence_date, scheduled_time)** so two people can't log the same breakfast twice; the second tap shows "Already fed by Sam".
- Today's tasks = routines expanded for today in the household timezone, left-joined to that day's `care_logs`. Compute in a SQL function (`today_tasks(household_id, date)`) so every client agrees.
- Members can update/delete **their own** logs; owner/admin can delete anyone's.

### Health
- `pet_vaccinations` — pet_id, vaccine, given_on, next_due_on, clinic, document_id, source_saved_item_id.
- `pet_medications` — pet_id, name, dose, frequency, start_on, end_on, reason, routine_id (medications with a daily schedule create a care routine).
- `pet_preventives` — pet_id, kind `flea_tick|deworming|heartworm|other`, product, interval_days, last_given_on, next_due_on.
- `pet_vet_visits` — pet_id, visited_on, reason, clinic, notes, cost_expense_id.
- `pet_appointments` — pet_id, kind `vet|grooming|training|other`, starts_at, location, notes, status.
- `pet_documents` — pet_id (nullable), kind, title, file_path, mime, size_bytes, linked record (type + id).

### Reminders (one-off and periodic, mainly health)
- `reminders` — pet_id, title, kind `vaccine|medication|preventive|appointment|custom`, rule (`once` or interval like every N days/months/yearly), next_due_at, remind_before (e.g. 7 days), assignee (nullable = everyone), source (record type + id), is_active.
- `reminder_occurrences` — reminder_id, due_at, **occurrence_key unique**, status `pending|done|skipped|snoozed`, completed_by, completed_at.
- `notification_deliveries` — occurrence or routine task key, user_id, sent_at; **unique (key, user_id)** so nobody is notified twice.
- A scheduled function every ~5 minutes: generate occurrences for the next 48h, send due pushes (respect each person's quiet hours and timezone), and when someone completes a task, update all members' devices ("Given by Sam") instead of re-notifying.

### Inbox and AI
- `saved_items` — household_id, pet_id (nullable), created_by, content_type `url|text|image|video|pdf|document|audio`, source_url, source_platform, title, description, **body_text** (for shared text), original_file_path, thumbnail_path, category, tags text[], user_notes, status `inbox|filed|archived`, ai_status `pending|processing|done|failed|skipped`, ai_summary, client_capture_id. Unique (household_id, created_by, client_capture_id) for idempotent capture. Check: has source_url or file or body_text.
- `saved_item_actions` — saved_item_id, household_id, type (`vaccination|medication|preventive|vet_visit|appointment|reminder|expense|milestone|product|link`), payload jsonb (validated per type), confidence per field, status `draft|confirmed|dismissed`, confirmed_by, confirmed_at, created_record (type + id). **Members can select; confirm/dismiss only via `confirm-inbox-action` RPC**, which validates the payload again, checks the pet is in the same household, creates the record (and its reminder) in one transaction, and is idempotent.
- `ai_jobs` — saved_item_id, kind, status, attempts, next_attempt_at, model, input_tokens, output_tokens, cost_micros, result jsonb, error. **No client access.** Keep raw results here; never overwrite user-entered fields.
- `ai_usage` — household_id, month, reads_used. Free plan: 5 document reads per month; saving is never limited.

### Memory and expenses
- `pet_photos` — pet_id, file_path, caption, taken_on, added_by.
- `pet_milestones` — pet_id, title, happened_on, photo_id, note.
- `pet_notes` — pet_id, body, pinned.
- `pet_expenses` — pet_id (nullable = household), category `food|vet|medication|grooming|insurance|supplies|treats_toys|other`, amount_minor, currency_code, spent_on, receipt_path, linked record, note.

### Storage
Private buckets: `pet-photos`, `documents`, `inbox`, `thumbnails`. Paths `{household_id}/{pet_id or inbox}/{uuid}.{ext}`. Uploads via signed upload URLs issued by a function that checks membership and plan limits; reads via short-lived signed URLs.

## 3. Fixes to the earlier blueprint (don't reintroduce these bugs)

1. Members couldn't read each other's profiles → add a policy allowing profile reads for users who share a household (name and avatar only).
2. Shared text had nowhere to go → `saved_items.body_text`.
3. `saved_item_actions` had RLS on but no policies → member select policy; writes through RPC.
4. Invitation `token_hash` was readable by admins → hide it.
5. Updates could move a pet to another household or change `created_by` → immutable-column trigger; same-household checks on every foreign key to pets/routines.
6. Missing: profile-on-signup trigger, `updated_at` triggers, update/delete policies on logs, push tokens, reminder occurrences/deliveries, health, expenses and memory tables.
7. Timezone defaulted to Asia/Kathmandu → take it from the device/household.
8. `audio` was in the database but not in the share payload → keep the type lists identical (one shared Zod enum).
9. `care_routines.schedule` and `reminders.recurrence` overlapped → routines own daily schedules; reminders own health/periodic tasks.

## 4. Key flows

- **Sign up:** auth → profile trigger → app calls `create_household` (household + owner row, one transaction) → onboarding.
- **Invite:** owner/admin calls `invite-member` → returns a share link with a random token (only its hash is stored) → invitee opens link (universal/app link on pawdock.app) → signs up/in → `accept-invitation` adds membership (first invitee defaults to admin) → realtime update for others.
- **Daily task:** notification "Max's breakfast is due" with a Done action → `log_care_task` RPC (unique constraint prevents doubles) → realtime update clears it for everyone.
- **Capture:** share sheet / camera → create `saved_items` row immediately (+ upload) → enqueue AI job → item usable at once → worker extracts with a cheap model first, validates with Zod, writes `saved_item_actions` drafts → "Review" card → person confirms → record + reminder created.
- **Downgrade:** plan becomes free → nothing deleted; extra pets/members become read-only and AI reads fall back to the free monthly limit.

## 5. Sprint plan after Sprint 1

| Sprint | Scope |
| --- | --- |
| 2 — Household and sync | Invites (link + email), roles, Household screen, leave/remove member, realtime updates, push tokens and routine notifications with quiet hours |
| 3 — Health and reminders | Vaccinations, medications, preventives, vet visits, appointments, documents; reminders + occurrences + notifications; pet profile Health tab; "Coming up" on Today |
| 4 — Inbox capture | Integrate CloA share extension (iOS + Android), in-app camera scan and file upload, idempotent ingestion, Inbox list/detail, link saving with metadata |
| 5 — AI and beta prep | AI document reading → drafts → review/confirm flow, free-plan AI limit, memory basics (photos, notes), export and account deletion, analytics events, crash reporting, private beta build |
| v1 | Expenses + receipt scan, milestones and memory timeline, calendar view, caregiver/sitter access, Plus subscription and paywall, weekly summaries |

## 6. Testing checklist (MVP)

- Household: A creates household, adds Max, invites B; B accepts and sees Max; B logs breakfast and A sees "Fed by B"; an outsider can't read anything; removing B revokes access immediately.
- Double logging: two devices tap "Fed" at once → one log, the other sees who did it.
- Capture: URL, text, image, PDF from Safari/Photos/Files/Gmail on a real iPhone and Android phone; offline save retries; duplicate share doesn't duplicate; AI down → item still saved.
- AI: suggestions can be edited, confirmed or dismissed; no record without confirmation; confirming twice doesn't create two records.
- Reminders: correct across timezones and DST; quiet hours respected; nobody notified twice.
- Security: RLS tests per table for member, outsider, removed member; storage paths of another household are refused; service-role key absent from the app bundle.
