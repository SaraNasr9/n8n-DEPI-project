# P07 — APPOINTMENT ACTIONS
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare UI/UX Designer, Product Designer, and UX Architect.

Design a professional appointment management interface for a modern healthcare clinic web application.

Screen ID: P07  
Screen Name: Appointment Actions  
Phase: 03 — Patient Portal

Previous Screen:
P06 — My Appointments & Patient Profile

Next Screen in Screen Inventory:
P08 — Confirm Attendance

Return Destination:
P06 — Updated Appointment List

This interface allows authenticated patients to manage one specific appointment.

Supported actions:

1. Cancel appointment.
2. Reschedule appointment.
3. Confirm attendance.

IMPORTANT:
- Design P07 only.
- Do not generate P08.
- Do not generate other pages.
- Follow the approved Design System.
- Use Cairo as the mandatory font.
- Use Arabic RTL as the default direction.
- Preserve the selected appointment context.
- Do not introduce unsupported appointment operations.
- Do not assume every appointment is eligible for every action.

---

### 2. SCREEN OBJECTIVE

Create a clear and reliable appointment management experience.

The patient must be able to:

- View the selected appointment.
- Understand its current status.
- See which actions are available.
- Cancel an eligible appointment.
- Select a replacement appointment when rescheduling.
- Confirm attendance.
- Understand the result of each operation.

Primary UX goal:

**Make appointment management simple, safe, and predictable.**

The design must prevent accidental cancellation and avoid confusing the patient about whether an operation has actually succeeded.

---

### 3. GLOBAL DESIGN SYSTEM

Maintain the established design language from P01–P06.

#### Typography

Mandatory font: Cairo.

Use:
- Cairo Bold for primary headings.
- Cairo SemiBold for modal titles and section headings.
- Cairo Medium for labels and buttons.
- Cairo Regular for descriptions.

Typography:

- Main Heading: 28–32px.
- Section Heading: 22–24px.
- Card Heading: 18–20px.
- Body: 16px.
- Secondary Text: 14px.
- Caption: 12px.

#### Colors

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

Semantic usage:

- Teal: Main actions.
- Blue: Informational content.
- Warning: Pending operations.
- Red: Cancellation and errors.
- Green: Successful operations only.

Never communicate status using color alone.

#### Layout

Desktop: 1440px.  
Laptop: 1280px.  
Tablet: 768px.  
Mobile: 390px and 360px.

Management dialog width: approximately 520–680px.

Mobile dialog:
- Full-width bottom sheet or full-screen drawer.
- Clear close action.
- Comfortable scrollable content.

Card radius: 14–16px.

Input radius: 10–12px.

Button radius: 10–12px.

---

### 4. MAIN INTERFACE STRUCTURE

Create a contextual appointment management interface.

Recommended desktop behavior:

- A centered modal or right-side drawer in the Arabic RTL layout.
- Background P06 remains visible but slightly dimmed.
- Selected appointment information appears at the top.
- Available actions are displayed below.
- Action-specific content replaces the default action section.

Recommended mobile behavior:

- Full-screen drawer or bottom sheet.
- Sticky action area when appropriate.
- Scrollable appointment and form content.
- Clear close or back navigation.

Avoid creating three unrelated pages.

Use one consistent appointment management interface with three focused action states.

---

### 5. SECTION 01 — APPOINTMENT HEADER

At the top, display:

Small label:

"إدارة الموعد"

Main heading:

"تفاصيل وإدارة موعدك"

Supporting description:

"يمكنك مراجعة تفاصيل الموعد واختيار الإجراء المناسب."

Provide:
- Close button.
- Back navigation when inside an action flow.

The close action returns the patient to P06 without modifying the appointment.

---

### 6. SECTION 02 — SELECTED APPOINTMENT SUMMARY

Display a compact appointment information card.

Section title:

"الموعد المحدد"

Show the information available from the selected appointment:

- Medical service name.
- Doctor name.
- Appointment date.
- Appointment time.
- Appointment status.
- Appointment reference when provided.

Use:
- Calendar icon.
- Clock icon.
- Medical service icon.
- Doctor icon.

Highlight the selected appointment date and time.

Status badge must show the actual backend status.

Do not invent missing appointment information.

Display the selected appointment as context only.

Do not provide a mechanism to select a different appointment inside this dialog.

---

### 7. SECTION 03 — AVAILABLE APPOINTMENT ACTIONS

Create three clearly separated action cards.

#### ACTION 01 — RESCHEDULE

Title:

"إعادة جدولة الموعد"

Description:

"اختر تاريخاً ووقتاً جديدين يناسبانك."

Icon:

Calendar clock.

Primary button:

"تغيير الموعد"

Visual style:

- Medical Teal or Medical Blue accent.
- Neutral surface.
- Clear action label.

Behavior:

Open the rescheduling interface.

This action must only be available when the appointment is eligible for rescheduling.

#### ACTION 02 — CANCEL

Title:

"إلغاء الموعد"

Description:

"يمكنك إلغاء الموعد الحالي بعد مراجعة التفاصيل."

Icon:

Calendar X or X-circle.

Button:

"إلغاء الموعد"

Visual style:

- Neutral card.
- Red accent for the destructive action.
- Avoid excessively alarming backgrounds.

Behavior:

Open the cancellation confirmation interface.

Require an explicit confirmation before submission.

#### ACTION 03 — CONFIRM ATTENDANCE

Title:

"تأكيد الحضور"

Description:

"أكد أنك ستتمكن من الحضور في الموعد المحدد."

Icon:

Calendar check.

Button:

"تأكيد حضوري"

Visual style:

- Soft mint background or subtle teal accent.
- Positive but not exaggerated.

Behavior:

Open an attendance confirmation dialog.

This action must be displayed only when appropriate for the actual appointment state.

---

### 8. ACTION FLOW A — RESCHEDULE APPOINTMENT

When the patient clicks:

"تغيير الموعد"

Display a dedicated rescheduling interface.

#### STEP A — INTRODUCTION

Heading:

"اختر موعداً جديداً"

Description:

"يمكنك اختيار تاريخ ووقت بديلين لهذا الموعد."

Display a compact summary of:
- Existing service.
- Existing doctor, when applicable.
- Current appointment date and time.

#### STEP B — DATE SELECTION

Create a clean date picker.

Requirements:
- Month and year navigation.
- Arabic weekday labels.
- Clear selectable dates.
- Disabled past dates.
- Selected date state.
- Loading state.

Do not assume clinic working days.

Use availability results to determine selectable time slots.

The availability API supports:
- serviceId.
- optional doctorId.
- date.

Use the original appointment's actual service and doctor context when available.

Do not allow selecting a different service through this interface.

Do not silently change the selected doctor.

If the backend appointment data does not expose the service or doctor identifiers required for availability lookup, flag this as a data mapping requirement rather than inventing identifiers.

#### STEP C — AVAILABLE TIME SLOTS

Heading:

"المواعيد المتاحة"

Supporting text:

"اختر الوقت المناسب من المواعيد المتاحة."

Display time slots returned by the availability API.

Each slot must contain:

- Local time.
- Associated doctor name when available.

The slot must retain:
- doctorId.
- startsAt in UTC ISO format.
- local display time.

Use the returned startsAt value exactly when submitting the reschedule request.

Never fabricate appointment slots.

Never use the displayed local time instead of the UTC timestamp in the API request.

States:

- Loading slots.
- Available slots.
- Selected slot.
- No available slots.
- Availability error.

Empty state:

"لا توجد مواعيد متاحة في هذا اليوم."

Supporting text:

"جرّب اختيار تاريخ آخر."

#### STEP D — NEW APPOINTMENT SUMMARY

When a time slot is selected, display:

- Current appointment date and time.
- New appointment date and time.
- Medical service.
- Doctor information when available.

Use a clear before-and-after comparison.

Suggested labels:

"الموعد الحالي"

"الموعد الجديد"

Visually emphasize the new appointment details.

Do not claim the new appointment is saved yet.

#### STEP E — RESCHEDULE CONFIRMATION

Heading:

"تأكيد تغيير الموعد"

Description:

"هل تريد اعتماد الموعد الجديد بدلاً من الموعد الحالي؟"

Primary button:

"تأكيد الموعد الجديد"

Secondary button:

"العودة للتعديل"

Behavior:

1. Validate the selected available slot.
2. Validate the existing appointment context.
3. Generate a unique idempotencyKey for the reschedule action.
4. Disable repeated submissions.
5. Display loading state.
6. Submit the rescheduling request.
7. Handle the backend response.
8. Return to P06 after successful request acceptance.
9. Refresh appointment information.

Do not update the frontend appointment record to the new time until the backend accepts the request.

#### RESCHEDULE SUCCESS

WF-08 returns HTTP 202 for rescheduling.

Suggested message:

"تم إرسال طلب تغيير الموعد بنجاح."

Supporting message:

"جاري تحديث الموعد في تقويم العيادة."

Do not claim that Calendar synchronization has completed merely because the rescheduling request was accepted.

The existing appointment remains untouched when the reschedule operation fails.

#### RESCHEDULE ERROR STATES

SLOT_UNAVAILABLE:

"عذراً، هذا الوقت لم يعد متاحاً."

Action:
- إعادة تحميل المواعيد.
- اختيار وقت آخر.

CHANGE_CUTOFF:

"لا يمكن تغيير الموعد قبل موعد الزيارة بأقل من ساعتين."

Action:
- الرجوع إلى تفاصيل الموعد.

INVALID_STATE:

"لا يمكن تغيير هذا الموعد في حالته الحالية."

Action:
- العودة لمواعيدي.

HTTP 404:

"لم نتمكن من العثور على هذا الموعد."

HTTP 401:

"انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول مرة أخرى."

Network/server failure:

"تعذر إرسال طلب التغيير حالياً."

Use safe retry behavior and prevent accidental duplicate actions.

---

### 9. ACTION FLOW B — CANCEL APPOINTMENT

When the patient clicks:

"إلغاء الموعد"

Open a confirmation dialog.

Do not cancel immediately.

#### CANCELLATION CONFIRMATION DIALOG

Heading:

"هل أنت متأكد من إلغاء الموعد؟"

Description:

"سيتم إرسال طلب إلغاء الموعد. يرجى مراجعة التفاصيل قبل المتابعة."

Display:
- Service name.
- Doctor name when available.
- Appointment date.
- Appointment time.

Optional field:

Label:

"سبب الإلغاء (اختياري)"

Input:
Multiline textarea.

Placeholder:

"يمكنك كتابة سبب الإلغاء إن رغبت."

The reason is optional.

Do not introduce mandatory reason categories unless supplied by the backend product rules.

Buttons:

Primary destructive action:

"تأكيد الإلغاء"

Secondary:

"الاحتفاظ بالموعد"

#### CANCELLATION INTERACTION

1. Patient reviews the appointment.
2. Patient optionally enters a cancellation reason.
3. Patient clicks confirmation.
4. Generate or retrieve the idempotencyKey for this logical action.
5. Disable repeated submissions.
6. Show loading.
7. Send cancellation request through WF-08.
8. Handle API response.
9. Update the displayed appointment information after acceptance.

Do not perform any cancellation action when the user closes the dialog or clicks الاحتفاظ بالموعد.

#### CANCELLATION SUCCESS

Backend response:

HTTP 202.

Suggested message:

"تم إرسال طلب إلغاء الموعد."

Supporting message:

"جاري تحديث حالة الموعد في النظام وتقويم العيادة."

Return to P06 after the accepted response and refresh appointment data.

Do not describe Calendar synchronization as complete until confirmed by an authoritative status.

#### CANCELLATION ERROR STATES

INVALID_STATE:

"لا يمكن إلغاء هذا الموعد في حالته الحالية."

CHANGE_CUTOFF:

"تعذر إلغاء الموعد بسبب اقتراب موعد الزيارة."

HTTP 404:

"الموعد غير موجود أو لم يعد متاحاً لإجراء العملية."

Network failure:

"تعذر إرسال طلب الإلغاء. يرجى المحاولة مرة أخرى."

Provide an appropriate recovery action.

Prevent double-click cancellation requests.

---

### 10. ACTION FLOW C — CONFIRM ATTENDANCE

When the patient clicks:

"تأكيد حضوري"

Display a small attendance confirmation dialog.

Heading:

"تأكيد حضور الموعد"

Description:

"هل تؤكد أنك ستتمكن من الحضور في الموعد المحدد؟"

Display:
- Medical service.
- Doctor.
- Appointment date.
- Appointment time.

Primary button:

"نعم، أؤكد حضوري"

Secondary button:

"إلغاء"

Behavior:

1. Patient reviews appointment details.
2. Patient explicitly confirms attendance.
3. Generate or retrieve the idempotencyKey for the logical action.
4. Send the confirmation request through WF-08.
5. Handle the API response.
6. Refresh appointment information.

#### CONFIRMATION SUCCESS

WF-08 returns HTTP 200 for the confirm action.

Suggested message:

"تم تسجيل تأكيد حضورك بنجاح."

Update the appointment interface according to the returned data and actual supported status.

Avoid treating an attendance confirmation as a new booking.

#### CONFIRMATION ERROR STATES

INVALID_STATE:

"لا يمكن تأكيد الحضور لهذا الموعد في حالته الحالية."

HTTP 404:

"لم نتمكن من العثور على الموعد."

HTTP 401:

"انتهت جلسة تسجيل الدخول."

Network failure:

"تعذر تسجيل تأكيد الحضور حالياً."

Provide a retry option that reuses the idempotency key for the same logical action.

IMPORTANT:

This is the authenticated appointment confirmation action inside the patient portal.

The separate one-time email confirmation experience belongs to P08 and must not be duplicated here.

---

### 11. ACTION VISIBILITY AND ELIGIBILITY

Do not show all three actions as available for every appointment.

Use the current appointment state and backend validation rules.

Examples:

- Cancel may be unavailable for an already cancelled appointment.
- Reschedule may be unavailable for a completed appointment.
- Attendance confirmation may be unavailable when the appointment state does not permit it.
- CHANGE_CUTOFF may reject actions less than two hours before the appointment.
- The backend remains authoritative for all actions.

When an action is unavailable:

- Hide it or render it disabled with a brief explanation.
- Never imply that a disabled action can still be successfully submitted.

Do not invent a complete lifecycle state machine.

Use only the actual appointment state returned by the backend.

---

### 12. BACKEND INTEGRATION

Use existing endpoints only.

#### APPOINTMENT ACTION

POST /webhook/v1/appointments/action

Backend:
WF-08 — API Appointment Action.

Request structure:

{
  "appointmentId": "appointment-uuid",
  "action": "cancel | reschedule | confirm",
  "newStartsAt": "UTC-ISO-timestamp",
  "reason": "optional cancellation reason",
  "idempotencyKey": "unique-uuid"
}

Only send fields relevant to the selected action.

Cancel:
- appointmentId.
- action: cancel.
- optional reason.
- idempotencyKey.

Reschedule:
- appointmentId.
- action: reschedule.
- newStartsAt.
- idempotencyKey.

Confirm:
- appointmentId.
- action: confirm.
- idempotencyKey.

Do not send userId as an authoritative identity field.

The backend identifies the patient from the authenticated session.

#### AVAILABILITY LOOKUP

GET /webhook/v1/public/availability?serviceId=&doctorId=&date=

Backend:
WF-02 — API Availability.

Use this endpoint to retrieve available slots for rescheduling.

Required context:
- Existing serviceId.
- Existing doctorId when applicable.
- Selected new date.

Use actual available slot data.

Do not invent alternative slots.

#### SESSION AUTHORIZATION

Protected requests are authenticated through the existing session cookie.

Use the existing authorization behavior.

Do not expose session tokens.

Do not implement appointment changes locally without API confirmation.

---

### 13. IDEMPOTENCY AND ACTION SAFETY

Idempotency is mandatory.

For each logical appointment action:

1. Create a unique UUID.
2. Associate it with the specific action and appointment.
3. Reuse the same key for safe retries of the same action.
4. Never reuse a key for a different action.
5. Never reuse a key with a different reschedule payload.
6. Prevent duplicate button submissions.

Show clear processing feedback.

When a request times out and its outcome is uncertain:

- Do not blindly create a new logical action.
- Reconcile the latest appointment data before generating another action.
- Preserve the original idempotency key when retrying the same request.

---

### 14. RESPONSIVE DESIGN

Desktop:
1440px.

Laptop:
1280px.

Tablet:
768px.

Mobile:
390px and 360px.

Desktop:
- Centered management modal or right-side drawer.
- Appointment summary at the top.
- Three action cards below.
- Reschedule selection in a spacious panel.

Tablet:
- Narrower dialog.
- Stacked action cards where appropriate.
- Calendar and time slots remain readable.

Mobile:
- Full-screen drawer or bottom sheet.
- Single-column layout.
- Compact summary card.
- Full-width action buttons.
- Scrollable date and time selection.
- Sticky confirmation button where practical.
- Accessible close button.
- No horizontal overflow.

Maintain complete Arabic RTL behavior.

---

### 15. INTERACTION AND ERROR STATES

Prepare the following:

MAIN INTERFACE:
- Default.
- Loading.
- Appointment unavailable.
- Session expired.

CANCEL:
- Confirmation.
- Reason entered.
- Submitting.
- Accepted.
- Failed.
- Invalid state.

RESCHEDULE:
- Initial selection.
- Date selected.
- Loading slots.
- Available slots.
- No slots.
- Time selected.
- Before/after comparison.
- Confirmation.
- Submitting.
- Accepted.
- Slot conflict.
- Cutoff rejection.
- Invalid state.

CONFIRM ATTENDANCE:
- Initial.
- Confirmation dialog.
- Submitting.
- Success.
- Invalid state.

Use subtle feedback.

Do not let multiple action flows remain open simultaneously.

Closing an unsubmitted action must not change appointment data.

---

### 16. ACCESSIBILITY

Ensure:

- Confirmation dialogs have clear headings.
- Destructive actions have understandable labels.
- Modal keyboard focus is managed correctly.
- Escape closes an unsubmitted dialog where appropriate.
- Focus returns to the triggering control after closing.
- Calendar controls are keyboard accessible.
- Time slot buttons provide readable labels.
- Errors are associated with their relevant fields.
- Selected states are not communicated through color alone.
- Touch targets are comfortable.
- Arabic typography remains readable.

---

### 17. FINAL DESIGN DELIVERY

Generate P07 — Appointment Actions only.

Deliver:

1. Desktop appointment management dialog/drawer.
2. Mobile full-screen or bottom-sheet version.
3. Tablet responsive behavior.
4. Selected appointment summary.
5. Main action selection state.
6. Cancel confirmation dialog.
7. Optional cancellation reason field.
8. Reschedule date selection.
9. Available time slot selection.
10. Before/after appointment comparison.
11. Reschedule confirmation state.
12. Attendance confirmation dialog.
13. All action loading states.
14. Successful action states.
15. SLOT_UNAVAILABLE error.
16. CHANGE_CUTOFF error.
17. INVALID_STATE error.
18. Unauthorized and session error states.
19. Complete Arabic UI copy.

Maintain the approved Cairo typography, Medical Teal, Medical Blue, Soft Mint, component styling, and responsive behavior.

Do not create new unsupported backend operations.

Do not generate P08.

NEXT SCREEN:

**P08 — CONFIRM ATTENDANCE**

P08 is a separate token-based confirmation experience accessed through a one-time email link.

It must be designed independently from the authenticated confirmation action inside P07.

Stop after completing P07 and wait for the user's instruction.