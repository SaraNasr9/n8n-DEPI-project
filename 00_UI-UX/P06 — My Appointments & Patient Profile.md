# P06 — MY APPOINTMENTS & PATIENT PROFILE
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare UI/UX Designer, Healthcare Product Designer, and UX Architect.

Design a complete, modern, production-quality patient dashboard for a healthcare clinic web application.

Screen ID: P06
Screen Name: My Appointments & Patient Profile
Phase: 03 — Patient Portal

Previous Screen:
P05 — Booking Result / Status

Next Screen:
P07 — Appointment Actions

This screen is the main authenticated area for patients.

It must provide a unified experience for:
- Viewing upcoming appointments.
- Reviewing previous appointments.
- Inspecting appointment details.
- Managing eligible appointment actions.
- Viewing patient profile information.
- Editing supported personal information.
- Navigating back to the clinic website.

IMPORTANT:
- Design P06 only.
- Do not generate P07.
- Do not generate other pages.
- Follow the previously approved Design System.
- Use Cairo as the mandatory font.
- Use Arabic RTL as the default.
- Respect the existing backend data and operations.
- Do not invent patient statistics, appointment statuses, or profile capabilities.

---

### 2. SCREEN OBJECTIVE

Create a centralized patient dashboard that provides an easy way to manage clinic appointments and personal information.

The patient should understand immediately:

1. Their next appointment.
2. The status of their existing appointments.
3. Their appointment history.
4. Where to manage an appointment.
5. How to update their profile information.

Primary actions:
- حجز موعد جديد
- عرض تفاصيل الموعد
- إدارة الموعد
- تعديل بيانات الحساب

The experience must remain simple, calm, and accessible.

---

### 3. GLOBAL DESIGN SYSTEM

Maintain the approved design system from P01–P05.

#### Typography

Mandatory font: Cairo.

Use:
- Cairo Bold for dashboard headings.
- Cairo SemiBold for section titles.
- Cairo Medium for appointment titles and labels.
- Cairo Regular for descriptions and supporting text.

Typography scale:

- Dashboard Heading: 32–36px.
- Section Heading: 24–28px.
- Appointment Heading: 18–20px.
- Body: 16px.
- Secondary Text: 14px.
- Caption: 12px.

Use comfortable Arabic line heights.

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

Semantic colors:

Success: #15803D
Warning: #B45309
Error: #B91C1C

Status colors must be accompanied by readable status labels and appropriate icons.

#### Layout

Desktop: 1440px.

Maximum content width: 1200px.

Desktop gutters: 80–100px.

Tablet gutters: 32px.

Mobile gutters: 20px.

Card radius: 14–16px.

Input radius: 10–12px.

Button radius: 10–12px.

Use consistent spacing based on the approved 4px spacing scale.

---

### 4. GLOBAL PATIENT PORTAL LAYOUT

Create a dedicated patient portal layout visually connected to the public website.

Desktop layout:

- Top navigation header.
- Optional compact left navigation sidebar or dashboard navigation area.
- Main content area.
- Patient profile section.
- Global assistant launcher.

The main content must remain the visual focus.

Suggested navigation:

- نظرة عامة
- مواعيدي
- بياناتي الشخصية

Use clear active navigation styling.

On mobile:
- Replace desktop navigation with a compact menu drawer or bottom-friendly navigation.
- Keep the primary booking CTA accessible.
- Avoid overcrowded mobile navigation.

Do not reuse the admin dashboard sidebar.

The patient portal is a separate role-specific experience.

---

### 5. PAGE STRUCTURE — EXACT SECTION ORDER

## SECTION 01 — PATIENT HEADER

Create a clean authenticated patient header.

Right:
- Clinic logo.
- Clinic name.

Main navigation:
- الرئيسية.
- مواعيدي.
- بياناتي.

Left:
- Patient avatar or neutral profile icon.
- Patient profile dropdown.

Profile dropdown items:

- بياناتي الشخصية.
- تسجيل الخروج.

Requirements:

- White background.
- Subtle bottom border.
- Consistent header height.
- Active navigation state.
- Proper RTL alignment.

Navigation behavior:

- Logo → P01 Home Page.
- الرئيسية → P01.
- مواعيدي → Appointment section in P06.
- بياناتي → Profile section in P06.
- تسجيل الخروج → Existing WF-05 logout operation.

After successful logout, navigate to the public homepage.

---

## SECTION 02 — WELCOME / DASHBOARD INTRODUCTION

Create a welcoming dashboard introduction.

Suggested heading:

"أهلاً بك، {patientName}"

Supporting description:

"يمكنك من هنا متابعة مواعيدك وإدارة بيانات حسابك بسهولة."

Use the authenticated patient's actual full name.

Do not invent the patient's name.

Place a prominent CTA:

"حجز موعد جديد"

Destination:

P02 — Book Appointment.

Add a small calendar illustration or subtle medical graphic only when useful.

Keep the introduction minimal and professional.

---

## SECTION 03 — APPOINTMENT OVERVIEW

Section title:

"ملخص مواعيدك"

Create a row of compact summary cards.

Recommended information:

1. المواعيد القادمة.
2. المواعيد السابقة.
3. المواعيد قيد المعالجة.

Important data rules:

- Derive counts only from appointment records returned by the backend.
- Use the appointment date to determine upcoming versus past records.
- Count pending appointments only when their actual status supports that classification.
- Do not invent financial statistics, medical statistics, completion rates, or ratings.
- Do not display fake appointment data.

Use subtle icons and clear numerical hierarchy.

Desktop:
- Three cards in one row.

Tablet:
- Two cards per row.

Mobile:
- Compact responsive cards in a two-column or stacked layout.

If the backend does not expose sufficient information for a particular metric, omit that metric rather than inventing its value.

---

## SECTION 04 — UPCOMING APPOINTMENTS

Section title:

"مواعيدي القادمة"

Supporting description:

"تابع المواعيد القادمة وتفاصيل كل موعد."

This is the primary operational section.

Display the patient's future appointment records.

Recommended layout:

Desktop:
- Clean appointment cards or a structured list.

Mobile:
- Stacked appointment cards.

Each appointment card should include:

### Appointment Header

- Medical service name.
- Appointment status badge.
- Relevant doctor name when available.

### Appointment Date and Time

Display:
- Date in Arabic format.
- Clinic-local appointment time.
- Clear calendar and clock icons.

Never expose raw UTC timestamps.

### Appointment Details

Display when provided:
- Doctor name.
- Service name.
- Duration.
- Price.
- Appointment reference.

Do not invent missing fields.

### Appointment Status

Use the actual backend status.

Potentially relevant statuses include:

- Pending Calendar Synchronization.
- Calendar Synchronization Failed.
- Cancelled.
- Completed.
- No Show.

Only display a particular status when it is actually returned by the backend.

Do not assume an exhaustive status enum from the UI specification.

Suggested Arabic presentation:

PENDING_CALENDAR_SYNC:
"طلب الحجز قيد المزامنة"

CALENDAR_SYNC_FAILED:
"الموعد يحتاج إلى مراجعة"

CANCELLED:
"تم إلغاء الموعد"

COMPLETED:
"مكتمل"

NO_SHOW:
"لم يتم الحضور"

Keep labels understandable and visually consistent.

### Appointment Actions

Provide a primary action:

"عرض التفاصيل"

Secondary contextual action:

"إدارة الموعد"

The management action opens P07 — Appointment Actions.

Only show the actions allowed for the current appointment state.

Do not show Cancel, Reschedule, or Confirm for every appointment indiscriminately.

The backend remains the final authority on whether an action is valid.

---

## SECTION 05 — PREVIOUS APPOINTMENTS

Section title:

"سجل المواعيد السابقة"

Supporting description:

"راجع مواعيدك السابقة وحالات الزيارات."

Display historical appointments separately from upcoming appointments.

Each historical appointment card should display:

- Medical service.
- Doctor name, when available.
- Appointment date.
- Appointment time.
- Actual appointment status.
- Relevant appointment details.

For completed appointments:

Display a clear completed status.

Do not introduce unsupported features such as:
- Downloading medical reports.
- Medical prescriptions.
- Clinical notes.
- Diagnoses.
- Laboratory results.

Feedback entry point:

If an appointment is completed and the system has a valid feedback capability, an appropriate feedback action may be shown when the feedback process is made available.

The actual feedback submission is handled through the token-based follow-up flow, not an invented profile-edit endpoint.

Do not make an unverified feedback link.

---

## SECTION 06 — APPOINTMENT FILTERING

Create simple appointment filters.

Recommended tabs:

- الكل
- القادمة
- السابقة

Optional status filtering may be provided when the corresponding status field exists.

Behavior:

- Tabs switch between relevant appointment groups.
- Maintain consistent selected styling.
- Update the appointment list.
- Display the correct empty state for each filter.

If all appointment records are already returned by WF-06, perform simple filtering and sorting in the frontend.

Do not invent server-side pagination or search APIs.

Use client-side filtering only when supported by the loaded records.

Sort:
- Upcoming appointments: nearest date first.
- Previous appointments: most recent first.

Use clinic-local date interpretation.

---

## SECTION 07 — PATIENT PROFILE

Section title:

"بياناتي الشخصية"

Supporting description:

"راجع معلومات حسابك وقم بتحديث البيانات المتاحة."

Create a separate profile card.

Display:

### Profile Avatar

- Patient initials when available.
- Neutral avatar if no image exists.

Do not invent profile image upload functionality.

### Full Name

Label:

"الاسم بالكامل"

Show the authenticated patient's actual full name.

Editable.

### Email

Label:

"البريد الإلكتروني"

Show the authenticated patient's actual email.

Read-only.

Do not create an email update action because the documented profile update operation does not support email editing.

### Phone Number

Label:

"رقم الهاتف"

Show the patient's actual phone number when available.

Editable.

### Profile Edit Mode

Primary button:

"تعديل البيانات"

When clicked:
- Convert fullName into an editable input.
- Convert phone into an editable input.
- Keep email read-only.
- Show حفظ التغييرات.
- Show إلغاء.

Save button:

"حفظ التغييرات"

Cancel button:

"إلغاء"

The edit state must be visually distinct from the normal view state.

#### Profile Validation

- Full name is required.
- Phone is optional according to the existing profile operation.
- Display clear field-level validation.
- Preserve valid entered data when a network error occurs.

After successful update:

Display:

"تم تحديث بياناتك بنجاح."

Use a subtle success toast.

Do not create unsupported fields such as:
- Date of birth.
- Gender.
- Medical history.
- Address.
- Emergency contact.
- Password update.
- Email change.
- Profile photo upload.

Only display additional information if the actual backend provides and supports it.

---

## SECTION 08 — EMPTY STATES

Create clear empty states for all relevant sections.

### No Upcoming Appointments

Heading:

"لا توجد مواعيد قادمة"

Supporting text:

"يمكنك حجز موعد جديد مع الطبيب والخدمة المناسبة لك."

Primary CTA:

"احجز موعدك الآن"

Destination:

P02.

### No Previous Appointments

Heading:

"لا توجد مواعيد سابقة"

Supporting text:

"ستظهر هنا تفاصيل زياراتك السابقة."

Use a subtle calendar illustration.

### No Appointments At All

Heading:

"ابدأ رحلتك مع العناية بصحتك"

Supporting text:

"لم تقم بحجز أي مواعيد حتى الآن."

Primary CTA:

"احجز أول موعد"

### Profile Data Missing

Display available account information only.

Do not generate placeholder personal information that could be mistaken for real patient data.

---

## SECTION 09 — PROFILE AND APPOINTMENT ERROR STATES

Prepare the following states.

### Session Expired

Heading:

"انتهت جلسة تسجيل الدخول"

Supporting text:

"يرجى تسجيل الدخول مرة أخرى لمتابعة مواعيدك."

CTA:

"تسجيل الدخول"

Destination:

P03.

### Appointments Loading

Use skeleton appointment cards.

Avoid layout shifts.

### Appointments Loading Error

Message:

"تعذر تحميل المواعيد حالياً."

CTA:

"إعادة المحاولة"

### Profile Update Failed

Message:

"تعذر تحديث بياناتك. يرجى المحاولة مرة أخرى."

Preserve the entered profile values.

### Unauthorized Access

Show an appropriate session/access message.

Do not expose internal authorization errors.

### Appointment Action Failure

When an action initiated through P07 fails, return readable feedback.

Examples:
- Appointment no longer available.
- Appointment cannot be changed at this time.
- Appointment state does not permit this action.

Do not fabricate backend error codes.

---

## SECTION 10 — DASHBOARD FOOTER

Use a compact footer.

Include:
- Clinic name.
- Return to homepage.
- Appropriate clinic information when provided.

Avoid repeating all public homepage sections.

Keep the patient portal experience focused.

---

### 6. APPOINTMENT ACTION NAVIGATION

P06 must connect to P07.

P07 is responsible for managing an individual appointment.

Supported actions:

1. Cancel.
2. Reschedule.
3. Confirm attendance.

Interaction:

Patient clicks:

"إدارة الموعد"

The application navigates to P07 or opens its contextual management interface.

Pass:
- appointmentId.
- The relevant appointment details.
- Current status.
- Any selection context needed for the requested action.

The backend must determine final action eligibility.

Do not implement appointment changes directly in P06.

Keep P06 focused on viewing and navigating.

---

### 7. API INTEGRATION REQUIREMENTS

Use the existing backend endpoints.

#### PATIENT PROFILE AND APPOINTMENTS

POST /webhook/v1/me

Backend:
WF-06 — API Me.

Retrieve:

`{ "op": "get" }`

Expected data:

- Authenticated patient information.
- Patient appointment records.

Profile update:

`{ "op": "update", "fullName": "...", "phone": "..." }`

Requirements:

- Use the authenticated server session as the source of identity.
- Never trust a userId supplied by the frontend.
- Do not expose other patients' appointments.
- Do not invent response fields.
- Display only data returned by the actual API.

#### APPOINTMENT ACTIONS

POST /webhook/v1/appointments/action

Backend:
WF-08 — API Appointment Action.

Supported actions:

- cancel.
- reschedule.
- confirm.

The action workflow supports:

- Appointment ownership validation.
- Action-state validation.
- Idempotency.
- Appointment cancellation or rescheduling.
- Attendance confirmation.

Possible response behavior:

- HTTP 202 for cancellation/rescheduling.
- HTTP 200 for confirmation.

Do not generate these requests from P06 itself.

P07 will own the interaction and submission flow.

#### LOGOUT

POST /webhook/v1/auth/logout

Backend:
WF-05 — API Logout.

After successful logout:
- Clear the authenticated frontend state.
- Return to the public website.
- Do not preserve sensitive patient details in the unauthenticated interface.

---

### 8. GLOBAL CHAT ASSISTANT

Keep the existing global chat assistant consistent with previous screens.

Position:
Bottom-left for Arabic RTL.

Default:
Compact floating launcher.

Expanded:
Clean chat interface.

Suggested introductory message:

"أهلاً بك، كيف يمكنني مساعدتك في متابعة مواعيدك؟"

Suggested quick prompts:

- ما موعد زيارتي القادمة؟
- كيف يمكنني تغيير موعدي؟
- كيف أؤكد حضوري؟

The assistant must respect the authenticated patient context.

It must not:
- Reveal other patients' information.
- Provide medical advice.
- Change appointment records without explicit confirmation.
- Claim that a cancellation or reschedule succeeded without a successful backend response.

Use WF-10.

---

### 9. RESPONSIVE DESIGN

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
- Full patient navigation header.
- Spacious dashboard layout.
- Three summary cards in one row.
- Appointment cards or structured list.
- Separate patient profile section.

Tablet:
- Compact navigation.
- Summary cards in two columns.
- Balanced appointment cards.
- Profile section below appointment content when appropriate.

Mobile:
- Compact patient header.
- Navigation drawer.
- Single-column appointment list.
- Compact summary cards.
- Large readable status badges.
- Full-width primary booking CTA.
- Responsive profile form.
- Comfortable card spacing.
- No horizontal overflow.

Keep Arabic RTL alignment consistent.

Do not shrink the typography excessively on mobile.

---

### 10. COMPONENT STATES

Create component states for:

Dashboard:
- Initial loading.
- Loaded.
- Partial data.
- Error.

Appointment cards:
- Default.
- Upcoming.
- Historical.
- Pending.
- Completed.
- Cancelled.
- Calendar sync failed.
- Action available.
- Action unavailable.

Profile:
- View mode.
- Edit mode.
- Saving.
- Saved.
- Validation error.
- Update failure.

Navigation:
- Default.
- Active.
- Hover.
- Mobile open.

Buttons:
- Default.
- Hover.
- Pressed.
- Disabled.
- Loading.

Use subtle, consistent transitions.

---

### 11. ACCESSIBILITY

Ensure:

- Every profile input has a label.
- Status labels are readable.
- Appointment actions are accessible by keyboard.
- Active tabs are visually distinguishable.
- Color is not the only status indicator.
- Form errors are associated with the correct inputs.
- Touch targets are comfortable.
- Focus indicators are visible.
- Arabic text remains readable.
- All navigation supports keyboard interaction.

---

### 12. FINAL DESIGN DELIVERY

Generate P06 — My Appointments & Patient Profile only.

Deliver:

1. Full desktop patient dashboard.
2. Responsive mobile dashboard.
3. Tablet responsive behavior.
4. Patient welcome section.
5. Appointment summary cards.
6. Upcoming appointments section.
7. Previous appointments section.
8. Appointment filters.
9. Appointment cards.
10. Patient profile information card.
11. Profile edit mode.
12. Empty states.
13. Loading states.
14. Error states.
15. Session expiration state.
16. Navigation entry points to P07.
17. Logout interaction.
18. Complete Arabic UI copy.

Maintain the approved design language:

- Cairo typography.
- Medical Teal.
- Medical Blue.
- Soft Mint.
- White cards.
- Consistent spacing.
- Responsive layout.

Do not create an admin dashboard here.

Do not add unsupported patient profile fields or functions.

Do not generate P07.

NEXT SCREEN:

**P07 — APPOINTMENT ACTIONS**

P07 must handle the selected appointment's supported operations:

- Cancel Appointment.
- Reschedule Appointment.
- Confirm Attendance.

Each action must include appropriate confirmation, validation, loading, success, and error states.

Stop after completing P06 and wait for the user's instruction.