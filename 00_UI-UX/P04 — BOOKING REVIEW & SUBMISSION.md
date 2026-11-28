# P04 — BOOKING REVIEW & SUBMISSION
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare UI/UX Designer, Product Designer, and UX Architect.

Design a professional, production-quality appointment review and submission screen for a healthcare clinic web application.

Screen ID: P04  
Screen Name: Booking Review & Submission  
Phase: 02 — Booking & Authentication

Previous Screen:
P03 — Login / Register

Next Screen:
P05 — Booking Result / Status

Your objective is to provide patients with a clear final review of their appointment information before submitting their booking request.

The patient must understand:
- Which medical service they selected.
- Which doctor will provide the service.
- The selected date and time.
- The appointment duration and price when available.
- Which patient account is being used.
- What happens after submitting the booking request.

IMPORTANT:
- Design P04 only.
- Do not generate P05.
- Do not generate other pages.
- Follow the previously approved global Design System.
- Use Cairo as the mandatory font.
- Use Arabic RTL as the default.
- Preserve the authenticated patient session.
- Preserve all booking selections from P02.
- Do not invent backend functionality.
- Do not claim the appointment is confirmed immediately after submission.

---

### 2. SCREEN OBJECTIVE

The main purpose is to let the authenticated patient review the selected appointment and explicitly submit a booking request.

The screen should achieve five objectives:

1. Build confidence before submitting.
2. Make all appointment details easy to review.
3. Display the authenticated patient's information.
4. Provide an opportunity to modify the selection.
5. Prevent accidental or duplicate booking requests.

Primary CTA:

"تأكيد وإرسال طلب الحجز"

Secondary CTA:

"العودة لتعديل الحجز"

The patient must actively submit the request.

Do not automatically submit it when entering the screen.

---

### 3. USER FLOW

Follow this sequence:

P02 — SELECT APPOINTMENT
       ↓
P03 — AUTHENTICATION
       ↓
P04 — REVIEW DETAILS
       ↓
VALIDATE BOOKING CONTEXT
       ↓
PATIENT CONFIRMATION
       ↓
SUBMIT BOOKING REQUEST
       ↓
HANDLE API RESPONSE
       ↓
P05 — BOOKING STATUS

Behavior:

- Patient arrives authenticated from P03.
- Booking selections are restored.
- Patient information is loaded from the authenticated session.
- All details are displayed in a readable summary.
- Patient may return to P02 to make changes.
- Patient explicitly clicks the final booking button.
- The frontend submits the booking request.
- The interface handles the API response.
- A successful HTTP 202 response navigates to P05.

---

### 4. GLOBAL DESIGN SYSTEM

Maintain the exact approved design language from P01, P02, and P03.

#### Typography

Mandatory font: Cairo.

Use:

- Cairo Bold for primary headings.
- Cairo SemiBold for section headings.
- Cairo Medium for labels and buttons.
- Cairo Regular for descriptions and details.

Typography scale:

- Main Heading: 32–36px.
- Section Heading: 22–24px.
- Card Heading: 18–20px.
- Body: 16px.
- Supporting Text: 14px.
- Caption: 12px.

Maintain comfortable Arabic line height.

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

Usage:

- Teal for the primary submission action.
- Soft mint for appointment information highlights.
- Blue for informational messages.
- Neutral white cards for patient and appointment details.
- Warning color for pending synchronization explanations.
- Error color for invalid or failed requests.

Do not use success green to imply that a pending appointment is already confirmed.

#### Layout

Desktop: 1440px.

Maximum content width: 1200px.

Desktop gutters: 80–100px.

Tablet gutters: 32px.

Mobile gutters: 20px.

Card radius: 14–16px.

Button radius: 10–12px.

Input radius: 10–12px.

Use generous whitespace and a clear content hierarchy.

---

### 5. PAGE STRUCTURE

Design the following sections in the exact order.

## SECTION 01 — SIMPLIFIED AUTHENTICATED HEADER

Create a lightweight authenticated patient header.

Right:
- Clinic logo.
- Clinic name.

Navigation:
- الرئيسية.
- مواعيدي.

Left:
- Patient profile menu.
- Logout action.

Requirements:

- White background.
- Subtle bottom border.
- Compact height.
- Consistent with the patient-facing design.

Navigation:

- Clinic logo → P01.
- الرئيسية → P01.
- مواعيدي → P06.
- Profile menu → Patient profile area.
- Logout → Existing logout operation.

Do not introduce additional navigation pages.

---

## SECTION 02 — PAGE INTRODUCTION

Small label:

"مراجعة الحجز"

Main heading:

"راجع تفاصيل موعدك"

Supporting description:

"تأكد من صحة بيانات الموعد قبل إرسال طلب الحجز."

Add a concise informational sentence:

"يمكنك الرجوع لتعديل اختياراتك قبل إرسال الطلب."

Visual direction:

- Clean and minimal.
- Clear hierarchy.
- No large decorative medical image.
- Keep attention on the booking details.

---

## SECTION 03 — BOOKING PROGRESS INDICATOR

Display the established four-step booking progress indicator.

Step 01:
"الخدمة والطبيب"

Step 02:
"التاريخ والوقت"

Step 03:
"مراجعة الحجز"

Step 04:
"إتمام الحجز"

Current state:

Step 03 is active.

Steps 01 and 02 are completed.

Step 04 is pending.

Requirements:

- Use the same visual style as P02.
- Completed steps show check icons.
- Current step is highlighted in medical teal.
- Future steps use neutral styling.
- Use a compact mobile version.

---

## SECTION 04 — APPOINTMENT SUMMARY

This is the most important content area.

Section title:

"تفاصيل الموعد"

Supporting text:

"راجع المعلومات التالية قبل متابعة طلب الحجز."

Create a prominent appointment summary card.

The card should contain:

### Medical Service

Label:
"الخدمة الطبية"

Display:
Selected service name.

Optional:
Short service description.

### Doctor

Label:
"الطبيب"

Display:
Selected doctor's name.

Optional:
Doctor photograph or neutral avatar.

If the patient originally selected "Any Available Doctor" on P02, display the actual doctor associated with the chosen available slot, provided the availability response includes the doctor identity.

Do not display a generic doctor selection if the selected slot already identifies a specific doctor.

### Appointment Date

Label:
"تاريخ الموعد"

Display:
Selected clinic-local date.

Use an understandable Arabic date format.

### Appointment Time

Label:
"وقت الموعد"

Display:
Selected clinic-local appointment time.

Do not display the raw UTC timestamp to the patient.

### Appointment Duration

Label:
"مدة الخدمة"

Display:
The service duration if returned by the backend.

Hide this field if the value is unavailable.

### Appointment Price

Label:
"سعر الخدمة"

Display:
The actual service price if returned by the backend.

Hide this field when unavailable.

Do not invent a price or currency.

### Visual Design

Use:
- A clean white card.
- Subtle border.
- Soft mint highlights for important date and time.
- Clear information labels.
- Consistent iconography.
- Comfortable spacing.

The appointment date and time should be immediately noticeable.

Do not overcrowd the card.

---

## SECTION 05 — PATIENT INFORMATION

Section title:

"بيانات المريض"

Supporting text:

"سيتم تسجيل طلب الحجز باستخدام الحساب التالي."

Create a patient information card.

Display fields that are actually available:

- Patient full name.
- Email address.
- Phone number, if available.

Use a clear layout with small supporting icons.

Suggested example content for visual demonstration only:

الاسم:
أحمد محمد

البريد الإلكتروني:
ahmed@example.com

رقم الهاتف:
01000000000

These are illustrative placeholders, not real patient records.

Data rules:

- Use the authenticated user's information.
- Do not invent missing values.
- Do not allow the patient to impersonate another user.
- Do not accept userId from editable booking form fields.
- Use server-authenticated identity.

Optional action:

"تعديل بيانات الحساب"

This action may navigate to the profile section in P06.

Do not add an unsupported patient editing operation inside P04.

---

## SECTION 06 — FINAL REVIEW CONFIRMATION

Create a compact review confirmation area.

Suggested heading:

"هل راجعت جميع تفاصيل الموعد؟"

Supporting text:

"تأكد من اختيار الخدمة والتاريخ والوقت المناسب قبل إرسال طلب الحجز."

Provide a clear distinction between:

- Reviewing the selected slot.
- Submitting the booking request.
- Final calendar synchronization.

Do not introduce unnecessary consent checkboxes or legal confirmations that the current booking API does not require.

The primary submit button itself represents the patient's explicit action.

---

## SECTION 07 — BOOKING INFORMATION NOTICE

Display a subtle informational card before the final CTA.

Suggested title:

"ماذا يحدث بعد إرسال الطلب؟"

Suggested text:

"بعد إرسال طلب الحجز، سيبدأ النظام في معالجة وتزامن الموعد مع تقويم العيادة. ستظهر لك حالة الطلب بعد الإرسال."

Use a subtle medical-blue or soft-mint informational container.

Requirements:

- Explain the asynchronous nature of booking synchronization.
- Avoid technical terminology where possible.
- Do not promise instant final confirmation.
- Keep the message short and reassuring.

Suggested supporting phrase:

"يمكنك متابعة حالة طلب الحجز من صفحة تفاصيل الموعد."

---

## SECTION 08 — FINAL ACTION AREA

Create a prominent final action section.

Primary CTA:

"تأكيد وإرسال طلب الحجز"

Secondary CTA:

"العودة لتعديل الحجز"

Primary button:

- Full-width where appropriate.
- Teal background.
- White label.
- Check or calendar icon.
- Comfortable touch target.

Secondary button:

- Neutral styling.
- Clear edit/back indication.

Behavior:

When the patient clicks the primary button:

1. Validate the selected booking context.
2. Validate the authenticated session.
3. Generate or reuse the idempotency key for the current booking attempt.
4. Disable repeated submission.
5. Display loading feedback.
6. Send the booking request.
7. Handle the backend response.
8. Navigate to P05 when the request is accepted.

Suggested loading text:

"جاري إرسال طلب الحجز..."

Do not allow duplicate booking submissions.

### Return to Edit

When clicking:

"العودة لتعديل الحجز"

Navigate to P02.

Preserve the previous service, doctor, date, and other relevant selection data.

Do not clear the booking context.

---

### 6. BOOKING SUBMISSION — BACKEND REQUIREMENTS

Use the existing booking endpoint only.

POST /webhook/v1/appointments/book

Backend:
WF-07 — API Book Appointment.

Request payload:

{
  "serviceId": "selected-service-uuid",
  "doctorId": "selected-doctor-uuid",
  "startsAt": "selected-slot-utc-iso",
  "idempotencyKey": "unique-uuid"
}

Important:

- serviceId must come from the selected service.
- doctorId must come from the selected availability slot.
- startsAt must use the exact UTC ISO timestamp returned by availability.
- idempotencyKey must identify the current logical booking attempt.
- Do not send a userId from the frontend.
- The backend derives patient identity from the authenticated HttpOnly session cookie.
- Do not send the displayed local time in place of startsAt.

### Idempotency Rules

This is mandatory for production-quality interaction.

Generate a unique UUID for each new logical booking attempt.

Reuse the same key when retrying the same request because of a network interruption or uncertain response.

Do not generate a different key merely because the user retries the same submission.

When the patient changes the selected appointment and starts a new booking attempt, use an appropriate new idempotency key.

The same key must never be reused with a different booking payload.

Prevent double-click submissions at the interface level as well.

---

### 7. API RESPONSE HANDLING

Design the following states.

#### STATE 01 — REQUEST ACCEPTED

Backend response:

HTTP 202

Appointment status:

PENDING_CALENDAR_SYNC

UI behavior:

- Display request accepted feedback.
- Do not label the appointment as fully confirmed.
- Pass the returned appointment information to P05.
- Navigate to P05 — Booking Result / Status.

Arabic message:

"تم إرسال طلب الحجز بنجاح."

Supporting message:

"جاري مزامنة الموعد مع تقويم العيادة."

The status must be described as pending synchronization.

#### STATE 02 — SLOT UNAVAILABLE

HTTP 409

Error:
SLOT_UNAVAILABLE

Arabic message:

"عذراً، هذا الموعد لم يعد متاحاً."

Supporting text:

"يرجى اختيار موعد آخر من المواعيد المتاحة."

Actions:

- العودة لاختيار موعد آخر.
- Refresh available slots.

Navigate back to P02.

Preserve service and relevant doctor context.

Invalidate the previous time selection.

#### STATE 03 — IDEMPOTENCY CONFLICT

HTTP 409

Error:
IDEMPOTENCY_CONFLICT

Arabic message:

"تعذر معالجة طلب الحجز بنفس بيانات المحاولة السابقة."

Supporting text:

"يرجى مراجعة تفاصيل الموعد والمحاولة مرة أخرى."

Do not repeatedly send the conflicting request.

Do not silently generate a new idempotency key to bypass a conflict without reconciling the existing attempt.

Provide a controlled recovery action.

#### STATE 04 — INVALID BOOKING INPUT

HTTP 422

Support the following backend validation outcomes:

- DATE_IN_PAST.
- INVALID_DATE.
- OUTSIDE_WORKING_HOURS.
- BLOCKED_PERIOD.
- DOCTOR_SERVICE_MISMATCH.
- TOO_SOON.
- TOO_FAR.

Map each code to a concise Arabic explanation.

Examples:

DATE_IN_PAST:
"لا يمكن حجز موعد في تاريخ سابق."

OUTSIDE_WORKING_HOURS:
"الموعد المختار خارج ساعات عمل العيادة."

BLOCKED_PERIOD:
"الموعد غير متاح خلال هذه الفترة."

DOCTOR_SERVICE_MISMATCH:
"الطبيب المحدد غير متاح لتقديم هذه الخدمة."

TOO_SOON:
"الموعد قريب جداً ولا يمكن حجزه."

TOO_FAR:
"الموعد خارج الفترة الزمنية المتاحة للحجز."

INVALID_DATE:
"التاريخ المحدد غير صالح."

Provide a clear recovery action to return to P02.

#### STATE 05 — MISSING IDEMPOTENCY KEY

HTTP 400

Error:
IDEMPOTENCY_KEY_REQUIRED

Arabic message:

"تعذر إرسال طلب الحجز. يرجى المحاولة مرة أخرى."

This is primarily a frontend implementation issue that should be prevented through proper request construction.

#### STATE 06 — SESSION EXPIRED

HTTP 401

Arabic message:

"انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول مرة أخرى."

Behavior:

- Preserve booking context.
- Navigate to P03.
- Allow the patient to authenticate again.
- Return to P04 after successful authentication if the booking context remains valid.

#### STATE 07 — FORBIDDEN REQUEST

HTTP 403

Show a clear access or request validation message.

Do not expose Origin validation or internal security details.

#### STATE 08 — SERVER ERROR / NETWORK FAILURE

HTTP 500 or network interruption.

Arabic message:

"حدث خطأ أثناء إرسال طلب الحجز."

Supporting text:

"يمكنك المحاولة مرة أخرى دون إعادة اختيار الموعد."

Retry behavior:

- Prevent accidental duplicate bookings.
- Reuse the original idempotency key for the same logical request.
- If the result is uncertain, reconcile the request before starting a new booking attempt.
- Do not assume the first request failed simply because the browser did not receive the response.

---

### 8. BOOKING STATUS LANGUAGE

Use consistent terminology.

Before submission:

"موعد محدد للمراجعة"

After accepted response:

"طلب الحجز قيد المزامنة"

Avoid:

"تم تأكيد الموعد نهائياً"

unless the application receives a corresponding confirmed status from the backend.

The patient must understand the distinction between request acceptance and actual calendar synchronization.

---

### 9. GLOBAL NAVIGATION & CHAT

Keep the global design language consistent.

The chat assistant may remain available as a floating component.

However:

- Do not allow it to cover the final booking CTA.
- Do not allow the chat to submit booking changes without explicit patient confirmation.
- Any assistant-proposed change must return to the patient for review.
- The booking form remains the authoritative submission interface.

---

### 10. RESPONSIVE DESIGN

Desktop:
1440px.

Laptop:
1280px.

Tablet:
768px.

Mobile:
390px and 360px.

Desktop:
- Two-column content where appropriate.
- Main column contains appointment and patient information.
- Secondary column contains final summary and action area.
- Clear visual separation.

Tablet:
- Reduce column spacing.
- Stack summary sections where appropriate.
- Maintain clear action hierarchy.

Mobile:
- Single-column layout.
- Appointment summary at the top.
- Patient information below it.
- Notice section before final CTA.
- Full-width primary CTA.
- Sticky bottom action area is allowed.
- Ensure it does not cover important content.
- Avoid horizontal overflow.
- Maintain comfortable touch targets.

Keep all Arabic content right-aligned.

---

### 11. INTERACTION STATES

Define:

Booking summary:
- Loading.
- Complete.
- Incomplete.
- Invalid.

Patient information:
- Loading.
- Available.
- Missing optional information.

Primary button:
- Disabled.
- Enabled.
- Loading.
- Submitted.

API response:
- Accepted.
- Slot unavailable.
- Idempotency conflict.
- Validation error.
- Session expired.
- Forbidden.
- Network failure.
- Server error.

Include accessible error feedback and clear recovery actions.

---

### 12. ACCESSIBILITY & UX QUALITY

Ensure:

- The selected appointment details are easy to scan.
- Important date and time information is emphasized.
- Labels are understandable.
- Arabic typography remains readable.
- The primary action is visually distinct.
- Keyboard interaction is supported.
- Focus states are visible.
- Error messages are understandable.
- Status is never communicated through color alone.
- The layout works on desktop and mobile.
- Destructive or irreversible operations are not triggered accidentally.

---

### 13. FINAL DESIGN DELIVERY

Generate P04 — Booking Review & Submission only.

Deliver:

1. Full desktop screen.
2. Responsive mobile screen.
3. Tablet responsive behavior.
4. Booking summary card.
5. Authenticated patient information card.
6. Booking progress indicator.
7. Final review section.
8. Booking information notice.
9. Primary and secondary action buttons.
10. Loading state.
11. HTTP 202 accepted state.
12. HTTP 409 conflict states.
13. HTTP 422 validation states.
14. Session expiration state.
15. Network and server error states.
16. Complete Arabic UI copy.

Maintain the approved:
- Cairo typography.
- Medical Teal.
- Medical Blue.
- Soft Mint.
- White card system.
- Spacing scale.
- Border radius.
- Responsive behavior.

Do not create an unrelated visual direction.

Do not generate P05.

Do not claim that an HTTP 202 response means the appointment is fully confirmed.

NEXT SCREEN:

**P05 — BOOKING RESULT / STATUS**

P05 must display the result of the booking request, its appointment information, and the calendar synchronization status in a clear patient-friendly interface.

Stop after completing P04 and wait for the user's instruction.