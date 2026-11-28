# P05 — BOOKING RESULT / STATUS
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare UI/UX Designer, Product Designer, and UX Architect.

Design a professional, production-quality booking result and appointment status screen for a modern healthcare clinic web application.

Screen ID: P05  
Screen Name: Booking Result / Status  
Phase: 02 — Booking & Authentication

Previous Screen:
P04 — Booking Review & Submission

Next Screen:
P06 — My Appointments & Patient Profile

The purpose of this screen is to communicate the outcome of a booking request and explain the current appointment processing state.

The patient must clearly understand:
- Whether the booking request was received.
- Whether calendar synchronization is still pending.
- Whether calendar synchronization has failed.
- What appointment information was recorded.
- What they should do next.

IMPORTANT:
- Design P05 only.
- Do not generate P06.
- Do not generate any other page.
- Follow the previously approved Design System.
- Use Cairo as the mandatory font.
- Use Arabic RTL as the default layout direction.
- Use actual booking response information.
- Do not invent appointment statuses.
- Do not falsely represent an accepted booking request as a fully confirmed appointment.

---

### 2. SCREEN OBJECTIVE

The primary objective is to provide clear feedback after appointment submission.

The screen must reduce uncertainty and give patients confidence that their request has been received.

Main user goals:

1. Understand the booking request outcome.
2. View their submitted appointment information.
3. Understand the calendar synchronization process.
4. Know what happens next.
5. Access their appointments.
6. Return to the homepage.

Primary CTA:

"عرض مواعيدي"

Secondary CTA:

"العودة للرئيسية"

The interface should prioritize reassurance, clarity, and transparency over decorative success animations.

---

### 3. BACKEND BUSINESS CONTEXT

The existing booking process works as follows:

1. Patient submits the booking request.
2. Backend validates the appointment.
3. Backend creates the appointment.
4. Backend creates a Calendar outbox event.
5. Backend creates reminder records.
6. Backend returns HTTP 202 with `PENDING_CALENDAR_SYNC`.
7. Background workflows process Calendar synchronization.
8. The workflow handles retries and synchronization failures.

Calendar synchronization runs asynchronously through the existing background dispatcher.

The interface must distinguish:

**Booking Request Accepted**

From:

**Calendar Synchronization Completed**

And:

**Calendar Synchronization Failed**

Do not create an artificial booking confirmation state.

Do not show an appointment as completely confirmed merely because the API returned HTTP 202.

---

### 4. GLOBAL DESIGN SYSTEM

Maintain the same visual language from P01–P04.

#### Typography

Mandatory font: Cairo.

Use:
- Cairo Bold for status headlines.
- Cairo SemiBold for section titles.
- Cairo Medium for appointment labels.
- Cairo Regular for supporting descriptions.

Typography:

- Main Status Heading: 32–36px.
- Page Heading: 28–32px.
- Section Heading: 22–24px.
- Card Heading: 18–20px.
- Body: 16px.
- Supporting Text: 14px.
- Caption: 12px.

Use comfortable Arabic line height.

#### Color Palette

Primary Teal: #0F766E

Secondary Teal: #0D9488

Medical Blue: #1E40AF

Soft Blue: #DBEAFE

Soft Mint: #F0FDFA

Main Background: #F8FAFC

Surface: #FFFFFF

Main Text: #102A43

Secondary Text: #64748B

Border: #E2E8F0

Success: #15803D

Warning: #B45309

Error: #B91C1C

#### Semantic Color Rules

Pending:
- Warning or informational styling.
- Soft neutral or soft blue background.
- Clock or processing icon.

Synchronization completed:
- Success styling only when the backend explicitly provides evidence of completion.
- Green success icon.

Synchronization failed:
- Error styling.
- Clear recovery information.
- Never use alarming or aggressive visual treatment.

Do not use success green for the initial HTTP 202 response.

#### Layout

Desktop: 1440px.

Maximum content width: 1080–1200px.

Desktop gutters: 80–100px.

Tablet gutters: 32px.

Mobile gutters: 20px.

Main card radius: 16px.

Standard card radius: 12–16px.

Maintain consistent spacing and generous whitespace.

---

### 5. PAGE STRUCTURE

Design the following sections in the exact order.

## SECTION 01 — AUTHENTICATED HEADER

Create a minimal authenticated patient header.

Right:
- Clinic logo.
- Clinic name.

Navigation:
- الرئيسية.
- مواعيدي.

Left:
- Patient profile menu.
- Logout.

Requirements:
- White background.
- Subtle bottom border.
- Compact height.
- Consistent with P04 and the future P06 patient portal.

Navigation:

- Clinic logo → P01.
- الرئيسية → P01.
- مواعيدي → P06.
- Profile → P06 profile area.

Do not add unnecessary public marketing navigation.

---

## SECTION 02 — PRIMARY BOOKING RESULT

This is the most important section.

Create a large, centered result card.

The content and icon must depend on the actual appointment status returned by the backend.

### STATE A — REQUEST ACCEPTED / PENDING CALENDAR SYNC

This is the default state after a successful HTTP 202 response.

Status label:

"طلب الحجز قيد المعالجة"

Main heading:

"تم استلام طلب الحجز بنجاح"

Supporting description:

"استلمنا طلبك بنجاح، ويجري حالياً مزامنة الموعد مع تقويم العيادة."

Secondary supporting text:

"يمكنك متابعة حالة موعدك من خلال صفحة مواعيدي."

Visual treatment:

- Soft blue or soft mint background.
- Subtle clock or calendar-processing icon.
- Teal and blue accents.
- Calm and reassuring design.
- No large celebratory animation.
- No green final-confirmation checkmark.

The message must clearly communicate that:
- The request has been accepted.
- Calendar synchronization is still pending.
- The patient can view the request in My Appointments.

Do not use these phrases:

"تم تأكيد موعدك نهائياً"

"موعدك مؤكد بالكامل"

"تمت المزامنة بنجاح"

unless the backend has actually returned the corresponding state.

### STATE B — CALENDAR SYNCHRONIZATION COMPLETED

Create a separate success state that is displayed ONLY when an explicit backend response or refreshed appointment record confirms successful synchronization.

Suggested status label:

"اكتملت مزامنة الموعد"

Main heading:

"تم تأكيد تسجيل موعدك"

Supporting text:

"أصبحت بيانات موعدك متاحة لدى العيادة."

Use:
- Success green.
- Clear check icon.
- Soft mint background.
- A subtle success animation if appropriate.

IMPORTANT:

Do not infer this state merely from the initial HTTP 202 response.

Only use this state when an authoritative status is available from the backend.

Do not invent an internal status enum or backend field.

### STATE C — CALENDAR SYNCHRONIZATION FAILED

The backend may mark the appointment as `calendar_sync_failed` after a permanent synchronization error or after five unsuccessful attempts.

In this state, the backend also creates a staff task and sends an alert to the staff team.

Suggested status label:

"الموعد يحتاج إلى مراجعة"

Main heading:

"تعذر إكمال مزامنة الموعد"

Supporting text:

"لم نتمكن من إكمال المزامنة مع تقويم العيادة. تم تسجيل الحالة لمراجعة فريق العيادة."

Additional message:

"يرجى متابعة حالة موعدك من صفحة مواعيدي."

Visual treatment:

- Soft warning or light red background.
- Clear warning icon.
- Avoid overly alarming error illustrations.
- Maintain professional healthcare appearance.

Do not tell patients to manually retry Calendar synchronization.

Do not expose:
- Internal workflow errors.
- Google Calendar API responses.
- Retry configuration.
- Technical outbox information.
- Staff email addresses.
- Internal task identifiers.

The system is responsible for handling technical synchronization recovery.

The patient should receive understandable information and a clear next action.

---

## SECTION 03 — APPOINTMENT DETAILS CARD

Section title:

"تفاصيل موعدك"

Supporting text:

"احتفظ بهذه التفاصيل لمتابعة طلب الحجز."

Display a clean appointment details card.

Required information when available:

### Appointment Reference

Label:

"رقم الحجز"

Display the actual appointment identifier or public reference only if the booking response provides an appropriate value.

Do not invent a reference number.

Do not expose internal database implementation details.

### Medical Service

Label:

"الخدمة الطبية"

Display the actual selected service name.

### Doctor

Label:

"الطبيب"

Display the doctor associated with the selected appointment slot.

### Appointment Date

Label:

"تاريخ الموعد"

Display a readable Arabic date.

### Appointment Time

Label:

"وقت الموعد"

Display the clinic-local appointment time.

### Appointment Duration

Label:

"مدة الخدمة"

Display only if available.

### Appointment Price

Label:

"السعر"

Display only if available.

### Visual Layout

Use a structured information grid.

Desktop:
- Two-column details layout.

Mobile:
- Single-column details layout.

Highlight:
- Appointment date.
- Appointment time.
- Service name.

Use small, consistent icons for:
- Medical service.
- Doctor.
- Calendar.
- Clock.
- Reference.

Do not display raw UTC timestamps.

Do not fabricate missing information.

---

## SECTION 04 — APPOINTMENT STATUS TIMELINE

Section title:

"مراحل معالجة طلب الحجز"

Create a simple, understandable status timeline.

The timeline must visually communicate the difference between completed and pending operations.

For the initial accepted response, display:

STEP 01 — REQUEST RECEIVED

Arabic title:

"تم استلام طلب الحجز"

Description:

"تم تسجيل طلبك بنجاح."

State:
Completed.

STEP 02 — CALENDAR SYNCHRONIZATION

Arabic title:

"مزامنة الموعد مع تقويم العيادة"

Description:

"يجري النظام معالجة بيانات الموعد ومزامنتها."

State:
Pending.

STEP 03 — CURRENT APPOINTMENT STATUS

Arabic title:

"تحديث حالة الموعد"

Description:

"سيتم تحديث حالة موعدك عند توفر نتيجة المزامنة."

State:
Waiting for authoritative status.

IMPORTANT:

- Do not display future operations as completed.
- Do not introduce an unsupported patient approval step.
- Do not invent a fixed completion time.
- Do not use an artificial percentage progress indicator.
- Keep the timeline short and easy to scan.

When the backend provides a different authoritative state, update the timeline accordingly.

For `calendar_sync_failed`, show the synchronization step as failed and indicate that the clinic team has been alerted.

---

## SECTION 05 — WHAT HAPPENS NEXT?

Create a subtle informational card.

Heading:

"ماذا يحدث بعد ذلك؟"

Supporting text:

"يعمل النظام على مزامنة موعدك مع تقويم العيادة، كما تتم جدولة رسائل المتابعة والتذكير المرتبطة بالموعد."

Supporting points:

1. تتم معالجة طلب الحجز.
2. تتم مزامنة الموعد مع تقويم العيادة.
3. تُجهز رسائل التذكير والمتابعة وفق مواعيد العيادة.

Use simple icons and short descriptions.

Do not promise that the patient will receive every notification unless the corresponding notification operation has succeeded.

Do not display specific reminder delivery times as guarantees.

Keep the section concise.

---

## SECTION 06 — PATIENT SUPPORT / REASSURANCE

Create a small supporting section.

Heading:

"هل تحتاج إلى مساعدة؟"

Description:

"يمكنك التواصل مع فريق العيادة عند الحاجة إلى الاستفسار عن موعدك."

Primary support action:

"مساعدة من المساعد الذكي"

Open the existing global chat interface.

The assistant may:
- Explain booking states.
- Provide clinic information.
- Help the patient understand available appointment information.
- Request human staff handover when necessary.

It must not claim to directly repair failed Calendar synchronization.

Do not invent:
- Clinic phone numbers.
- Support email addresses.
- WhatsApp links.
- External support channels.

Only display actual contact information when provided by the clinic data.

---

## SECTION 07 — PRIMARY AND SECONDARY ACTIONS

Create a prominent action area.

### PRIMARY CTA

Label:

"عرض مواعيدي"

Destination:

P06 — My Appointments & Patient Profile.

Behavior:

- Navigate to the authenticated patient portal.
- The patient can inspect the appointment and its latest available status.
- Preserve the authenticated session.

### SECONDARY CTA

Label:

"العودة للرئيسية"

Destination:

P01 — Home Page.

Behavior:

Return to the public homepage without deleting the booking.

### OPTIONAL ACTION

Label:

"حجز موعد آخر"

Destination:

P02 — Book Appointment.

Behavior:

Start a new booking journey with a new booking context.

Do not accidentally duplicate or resubmit the previous booking.

Visual hierarchy:

- Primary CTA: Medical Teal.
- Secondary CTA: Neutral or outlined button.
- Optional CTA: Text link or secondary button.

On mobile, make the primary CTA full width.

---

### 6. STATUS DATA AND REFRESH BEHAVIOR

The existing backend documents the following capabilities:

#### Initial Booking Response

WF-07:

POST /webhook/v1/appointments/book

A successful response returns:

- HTTP 202.
- `PENDING_CALENDAR_SYNC`.
- Appointment information.

Use this response to render the initial pending state.

#### Patient Appointment Data

WF-06:

POST /webhook/v1/me

Request operation:

`{ "op": "get" }`

The endpoint returns patient profile and appointment data.

Use this endpoint when appropriate to retrieve the patient's latest available appointment information.

Refresh behavior:

1. Initialize P05 using the booking response passed from P04.
2. Load the latest appointment information when available.
3. Match the relevant appointment using its returned identifier.
4. Update the visual state only when an authoritative status is returned.
5. If the latest status cannot be retrieved, retain the last known accurate state.
6. Offer navigation to P06 for later review.

Do not introduce an undocumented status endpoint.

Do not assume WebSocket, SignalR, Server-Sent Events, or continuous polling support.

A manual refresh action or a refresh when revisiting the screen is acceptable.

If a periodic polling mechanism is implemented in the future, it must have a verified backend capability and reasonable request frequency.

Never invent a successful sync state simply because a certain amount of time has elapsed.

---

### 7. CALENDAR SYNCHRONIZATION BUSINESS RULES

The current background implementation provides:

- Outbox event processing.
- Automatic retry handling.
- Exponential backoff.
- Idempotent Calendar event operations.
- Permanent failure classification.
- Staff task creation after permanent failure or five unsuccessful attempts.
- Staff email alerts.

The user-facing screen must not expose these internal implementation details.

Translate them into understandable patient messaging.

Pending example:

"يجري العمل على مزامنة الموعد مع تقويم العيادة."

Failure example:

"تم تسجيل المشكلة لمراجعة فريق العيادة."

The application should avoid:
- Manual retry-sync buttons.
- Fake progress indicators.
- Fixed completion countdowns.
- Unsupported calendar download actions.
- Unverified confirmation claims.

---

### 8. API INTEGRATION MAPPING

Use existing workflows only.

WF-07:
Book Appointment.

Purpose:
Create the appointment and return the initial accepted booking response.

WF-06:
Patient Profile and Appointments.

Purpose:
Retrieve authenticated patient details and appointment information.

WF-20:
Outbox Dispatcher.

Purpose:
Process Calendar outbox events automatically.

SUB-04:
Calendar Sync Event.

Purpose:
Synchronize appointment changes with Google Calendar, classify failures, and trigger the corresponding operational notifications.

Do not call background workflows directly from the browser.

WF-20 and SUB-04 are internal background processes.

Do not invent APIs for:
- Calendar status.
- Manual synchronization.
- Booking confirmation.
- Appointment status update.

Use the standard backend response envelope and display readable Arabic error messages.

---

### 9. EMPTY AND ERROR STATES

Prepare the following states.

#### STATE 01 — APPOINTMENT DETAILS UNAVAILABLE

Arabic heading:

"تعذر عرض تفاصيل الموعد"

Supporting message:

"لم نتمكن من تحميل تفاصيل الحجز حالياً."

Action:

"عرض مواعيدي"

#### STATE 02 — SESSION EXPIRED

Heading:

"انتهت جلسة تسجيل الدخول"

Supporting text:

"يرجى تسجيل الدخول مرة أخرى لمتابعة مواعيدك."

Action:

"تسجيل الدخول"

Destination:

P03.

Do not expose session tokens.

#### STATE 03 — APPOINTMENT NOT FOUND

Heading:

"لم نتمكن من العثور على الموعد"

Supporting text:

"تحقق من صفحة مواعيدي للاطلاع على المواعيد المسجلة في حسابك."

Action:

"عرض مواعيدي"

#### STATE 04 — NETWORK FAILURE

Heading:

"تعذر تحميل آخر تحديث"

Supporting text:

"يمكنك المحاولة مرة أخرى أو متابعة تفاصيل موعدك لاحقاً."

Action:

"إعادة المحاولة"

Retry should retrieve current appointment information, not submit another booking.

#### STATE 05 — UNKNOWN APPOINTMENT STATUS

Display the latest known accurate information.

Do not translate an unknown backend status into an invented confirmation or failure state.

Show a neutral message:

"حالة الموعد غير متاحة حالياً."

Provide navigation to P06.

---

### 10. GLOBAL CHAT ASSISTANT

Keep the same assistant visual component from P01–P04.

Position:
Bottom-left in the Arabic RTL interface.

Default:
Compact floating button.

Expanded:
Clean assistant conversation window.

Suggested initial message:

"مرحباً، هل تحتاج إلى مساعدة بخصوص طلب حجزك؟"

Suggested quick questions:

- ما معنى أن الحجز قيد المزامنة؟
- أين أجد تفاصيل موعدي؟
- كيف أتابع حالة الحجز؟

The assistant must not:
- Claim synchronization is complete without evidence.
- Change appointment data without patient confirmation.
- Provide medical advice.
- Expose internal workflow or database details.

---

### 11. RESPONSIVE DESIGN

Create responsive behavior for:

Desktop:
1440px.

Laptop:
1280px.

Tablet:
768px.

Mobile:
390px and 360px.

Desktop:
- Centered primary result card.
- Appointment details arranged in a structured grid.
- Timeline displayed horizontally where it remains readable.
- Support and next-action sections below the details.

Tablet:
- Balanced card widths.
- Timeline can wrap into a vertical arrangement.
- Clear CTA hierarchy.

Mobile:
- Single-column layout.
- Large readable status message.
- Appointment date and time displayed prominently.
- Vertical status timeline.
- Full-width primary CTA.
- Secondary action below the primary CTA.
- Compact header.
- Avoid horizontal overflow.
- Ensure the chat assistant does not cover important actions.

Maintain Arabic RTL throughout.

---

### 12. INTERACTION STATES

Define reusable interaction states for:

Status card:
- Pending.
- Completed, only when verified.
- Failed.
- Unknown.

Appointment details:
- Loading.
- Available.
- Unavailable.

Timeline:
- Completed.
- Pending.
- Failed.
- Unknown.

Buttons:
- Default.
- Hover.
- Pressed.
- Disabled.
- Loading.

API:
- Initial booking response available.
- Latest status retrieved.
- Status refresh failed.
- Session expired.
- Appointment unavailable.

Use subtle transitions.

Do not add decorative animations that imply a real-time operation when none is occurring.

---

### 13. ACCESSIBILITY

Ensure:

- Status information has readable text labels.
- Color is not the only status indicator.
- Timeline steps are understandable without relying on icons alone.
- Primary CTA has a clear accessible name.
- Buttons support keyboard navigation.
- Focus states are visible.
- Text contrast remains accessible.
- Arabic typography has appropriate line height.
- Mobile touch targets are comfortable.
- Screen-reader users receive meaningful status updates when the state changes.

Use appropriate semantic status messaging for pending and error conditions.

---

### 14. FINAL DESIGN DELIVERY

Generate P05 — Booking Result / Status only.

Deliver:

1. Full desktop screen.
2. Responsive mobile screen.
3. Tablet responsive behavior.
4. Pending calendar synchronization state.
5. Verified successful synchronization state.
6. Calendar synchronization failure state.
7. Appointment information card.
8. Appointment status timeline.
9. What happens next section.
10. Patient support section.
11. Primary and secondary navigation actions.
12. Appointment loading state.
13. Session expiration state.
14. Appointment unavailable state.
15. Network failure state.
16. Complete Arabic UI copy.

Keep all designs consistent with P01–P04.

Use the established Cairo typography, Medical Teal, Medical Blue, Soft Mint, and healthcare visual language.

Do not invent backend fields or status enums.

Do not expose technical infrastructure to patients.

Do not claim that HTTP 202 means final appointment confirmation.

NEXT SCREEN:

**P06 — MY APPOINTMENTS & PATIENT PROFILE**

P06 must provide an authenticated patient dashboard where the patient can view appointment records, inspect their current status, manage profile information, and access available appointment actions.

Stop after completing P05 and wait for the user's instruction.