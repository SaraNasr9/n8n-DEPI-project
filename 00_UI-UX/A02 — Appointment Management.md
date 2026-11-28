# A02 — APPOINTMENT MANAGEMENT
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare SaaS UI/UX Designer, Enterprise Dashboard Designer, and UX Architect.

Design a professional, modern, production-quality appointment management interface for a healthcare clinic administrative system.

Screen ID: A02  
Screen Name: Appointment Management  
Screen Number: 11 / 14  
Phase: 05 — Staff / Admin Application

Previous Screen:
A01 — Admin Dashboard

Next Screen:
A03 — Staff Tasks Management

This screen is the main operational workspace for clinic employees responsible for monitoring and managing appointments.

IMPORTANT:
- Design A02 only.
- Do not generate A03–A05.
- Reuse the approved A01 dashboard shell.
- Preserve the existing navigation sidebar and topbar.
- Use Cairo as the mandatory font.
- Support Arabic RTL as the default.
- Use actual backend-supported operations only.
- Do not invent appointment statuses, patient information, or unsupported operations.

---

### 2. SCREEN OBJECTIVE

Create a centralized appointment management interface.

Staff members must be able to:

1. View clinic appointments.
2. Filter appointments by date.
3. Filter appointments by status.
4. Filter appointments by doctor.
5. Inspect appointment details.
6. Mark an appointment as completed.
7. Mark an appointment as no-show.
8. Cancel an appointment with a reason.
9. Review the updated appointment information.

Primary objective:

Help clinic staff manage daily appointment operations quickly and accurately.

Prioritize:
- Data readability.
- Fast filtering.
- Clear status indicators.
- Safe administrative actions.
- Minimal interaction complexity.
- Strong visual hierarchy.

Avoid:
- Overcrowded tables.
- Excessive dashboard statistics.
- Unnecessary charts.
- Unsupported appointment editing features.

---

### 3. GLOBAL DESIGN SYSTEM

Maintain the approved design system from A01.

#### Typography

Mandatory font:

Cairo.

Use:

- Cairo Bold for page headings.
- Cairo SemiBold for section headings.
- Cairo Medium for table headers and form labels.
- Cairo Regular for appointment details.

Typography:

- Main Heading: 30–34px.
- Section Heading: 22–24px.
- Table Header: 14px.
- Table Content: 14px.
- Supporting Text: 13px.
- KPI Values: 26–32px.
- Buttons: 14–16px.

Maintain readable Arabic line spacing.

#### Color Palette

Primary Medical Teal: #0F766E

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

Use semantic colors consistently.

- Teal: Primary actions.
- Blue: Informational elements.
- Green: Completed appointments.
- Amber: Pending or attention-required states.
- Red: Cancelled or error states.

Always show textual status labels in addition to color.

#### Layout

Desktop: 1440px.

Laptop: 1280px.

Tablet: 768px.

Mobile: 390px and 360px.

Sidebar: 250–270px.

Main content: Remaining viewport width.

Content padding:
- Desktop: 32px.
- Tablet: 24px.
- Mobile: 16–20px.

Card radius: 12–16px.

Button radius: 10–12px.

Input radius: 10–12px.

---

### 4. GLOBAL ADMIN LAYOUT

Reuse the exact administrative application shell from A01.

#### Right-Side Sidebar

Keep the following navigation:

1. لوحة التحكم → A01.
2. المواعيد → A02.
3. مهام الموظفين → A03.
4. تقييمات المرضى → A04.
5. إدارة العيادة → A05.

Highlight:

"المواعيد"

Use the same active navigation treatment as A01.

#### Topbar

Keep:
- Sidebar toggle.
- Breadcrumb.
- Staff profile.
- Logout menu.

Suggested breadcrumb:

"لوحة التحكم / المواعيد"

Do not introduce a new navigation system.

---

### 5. SECTION 01 — PAGE HEADER

Create a clear administrative page heading.

Main title:

"إدارة المواعيد"

Supporting description:

"تابع مواعيد المرضى واستعرض تفاصيل الحجوزات وقم بتحديث حالة الزيارات."

Display a small contextual date label using the actual current clinic-local date.

Primary optional navigation action:

"العودة للوحة التحكم"

Destination:
A01.

Do not crowd the heading area.

---

### 6. SECTION 02 — APPOINTMENT SUMMARY CARDS

Create a compact summary section above the appointment table.

Suggested cards:

CARD 01:
"إجمالي المواعيد المعروضة"

CARD 02:
"قيد المزامنة"

CARD 03:
"مكتملة"

CARD 04:
"تحتاج إلى متابعة"

Requirements:

- Derive values from actual loaded appointment records or supported dashboard data.
- Do not invent additional backend metrics.
- If a status count cannot be calculated reliably, omit that card.
- Clearly indicate whether each metric refers to the current filtered result or a broader dashboard total.
- Do not mix different datasets without labeling them.

Visual design:

- Four compact cards on desktop.
- Two columns on tablet.
- Two-column or stacked layout on mobile.

Each card contains:
- Small icon.
- Metric label.
- Numeric value.
- Optional short explanatory text when useful.

Do not display fake percentages or growth comparisons.

---

### 7. SECTION 03 — APPOINTMENT FILTER TOOLBAR

Section title:

"قائمة المواعيد"

Create a structured filtering toolbar.

The existing backend supports:

- Date.
- Status.
- Doctor ID.

Design three primary filter controls.

#### FILTER 01 — DATE

Label:

"التاريخ"

Use an Arabic-friendly date picker.

Include:
- Selected date.
- Calendar icon.
- Clear filter action when appropriate.

Behavior:

Send the selected date to the appointments operation.

Do not hardcode a specific date.

Use clinic-local date interpretation.

#### FILTER 02 — STATUS

Label:

"حالة الموعد"

Use a dropdown.

Populate the filter with valid appointment status values supported by the backend.

Do not invent an exhaustive status enum.

Suggested visual labels may include actual known states when returned:

- قيد مزامنة التقويم.
- مكتمل.
- لم يحضر.
- ملغي.
- يحتاج إلى مراجعة.

The selected value must map to the actual backend status.

Include:
"كل الحالات"

#### FILTER 03 — DOCTOR

Label:

"الطبيب"

Use a searchable dropdown where supported by the available doctor data.

Display actual doctor names.

Use doctor IDs as filter values.

Include:
"كل الأطباء"

Do not invent doctor names.

#### OPTIONAL CLIENT-SIDE SEARCH

You may include a small search input:

"ابحث في المواعيد المعروضة..."

This is a frontend-only search over the records already loaded.

It must not imply that the existing backend provides a dedicated search API.

Do not send undocumented search parameters.

#### FILTER ACTIONS

Provide:

- تطبيق الفلاتر.
- إعادة تعيين.

Behavior:

When the user applies filters:
- Query the backend using supported filter fields.
- Show loading feedback.
- Refresh the appointment table.
- Preserve the active filter selections.

When reset:
- Clear all optional filters.
- Reload the default appointment listing.

Use compact, consistently styled fields.

Desktop:
Place filters in one row where possible.

Tablet:
Allow two-column wrapping.

Mobile:
Stack filters vertically.

---

### 8. SECTION 04 — APPOINTMENTS DATA TABLE

This is the main operational component.

Display a professional appointments table.

Section title:

"جميع المواعيد"

Supporting description:

"استعرض سجلات المواعيد المتاحة وفقاً للفلاتر المحددة."

#### TABLE COLUMNS

Use the following conceptual column order:

01 — المريض

Display actual patient name when returned.

02 — الخدمة الطبية

Display actual service name.

03 — الطبيب

Display actual doctor name.

04 — التاريخ

Display appointment date.

05 — الوقت

Display clinic-local appointment time.

06 — حالة الموعد

Display actual backend status.

07 — الإجراءات

Display the available row actions.

IMPORTANT DATA RULES:

- The exact appointment-list response schema is not documented in the current workflow design.
- Use only actual returned record fields.
- Do not invent names, identifiers, dates, prices, phone numbers, or email addresses.
- Omit unavailable optional columns or display a neutral placeholder such as "غير متاح" where appropriate.
- Do not expose internal session or security information.
- Do not display sensitive patient details unless returned and required for the administrative task.

#### TABLE VISUAL STYLE

Use:
- White surface.
- Subtle horizontal dividers.
- Clear column headings.
- Comfortable row heights.
- Readable Cairo typography.
- Subtle row hover.
- Consistent appointment status badges.
- Right-aligned Arabic text.

Keep action controls compact but accessible.

#### ROW ACTIONS

Each row may provide:

1. عرض التفاصيل.
2. تحديث الحالة.
3. إلغاء الموعد.

Only show actions relevant to the current record state.

Do not provide:
- Staff rescheduling.
- Change doctor.
- Change service.
- Edit appointment date.
- Bulk cancellation.

These operations are not documented in the current WF-11 administrative contract.

---

### 9. SECTION 05 — APPOINTMENT DETAILS DRAWER

When staff selects:

"عرض التفاصيل"

Open a right-side drawer in RTL desktop layout.

On mobile, use a full-screen details view.

Display only fields actually available from the selected record.

Suggested content grouping:

#### Patient Information

- Full name.
- Email when available.
- Phone when available.

#### Appointment Information

- Service.
- Doctor.
- Appointment date.
- Appointment time.
- Duration when available.
- Price when available.
- Reference when available.
- Current status.

#### Operational Information

Display additional details only when returned by the backend.

Do not invent:
- Medical diagnosis.
- Clinical notes.
- Prescription data.
- Medical history.
- Billing details.
- Patient documents.

#### Drawer Actions

Provide contextual actions:

- تحديث الحالة.
- إلغاء الموعد.

Do not execute an action merely by opening the details drawer.

Add a clear close action.

---

### 10. SECTION 06 — UPDATE APPOINTMENT STATUS

The existing administrative backend supports the following status updates:

- completed.
- no_show.

Create a dedicated contextual status update dialog.

#### ACTION A — MARK AS COMPLETED

Title:

"تأكيد إتمام الزيارة"

Description:

"هل تؤكد أن المريض قد أتم الزيارة؟"

Display:
- Patient name when available.
- Service.
- Doctor.
- Appointment date.

Primary action:

"تأكيد إتمام الزيارة"

Secondary action:

"إلغاء"

On confirmation:

1. Validate the selected appointment.
2. Disable duplicate submissions.
3. Show a loading state.
4. Submit the status update.
5. Refresh the appointment record.
6. Show success feedback.

Suggested success message:

"تم تحديث حالة الموعد إلى مكتمل."

#### ACTION B — MARK AS NO-SHOW

Title:

"تسجيل عدم الحضور"

Description:

"هل تؤكد أن المريض لم يحضر الموعد؟"

Display the relevant appointment details.

Primary action:

"تأكيد عدم الحضور"

Secondary action:

"العودة"

On confirmation:

1. Validate selected appointment.
2. Disable repeated submission.
3. Show loading state.
4. Send the update.
5. Refresh the record.
6. Show success feedback.

Suggested success message:

"تم تحديث حالة الموعد إلى لم يحضر."

IMPORTANT:

The documented set_status operation supports only:

- completed.
- no_show.

Do not introduce arbitrary status updates.

Do not create a manual appointment confirmation operation inside the staff dashboard unless it is explicitly implemented in the backend.

---

### 11. SECTION 07 — CANCEL APPOINTMENT

Create a separate cancellation dialog.

Cancellation is a destructive administrative action.

Never execute it immediately from the table row.

#### CANCELLATION DIALOG

Heading:

"إلغاء موعد المريض"

Description:

"يرجى مراجعة تفاصيل الموعد قبل تأكيد الإلغاء."

Display:
- Patient name when available.
- Medical service.
- Doctor.
- Appointment date.
- Appointment time.

Required reason input:

Label:

"سبب الإلغاء"

Multiline textarea.

Placeholder:

"اكتب سبب إلغاء الموعد..."

The current administrative request contract includes a reason field.

Make the reason required in the user interface if the implementation treats it as required, but align the final frontend validation with the SQL validation.

Primary destructive action:

"تأكيد الإلغاء"

Secondary action:

"الاحتفاظ بالموعد"

#### CANCELLATION BEHAVIOR

1. Staff reviews the appointment.
2. Staff enters the cancellation reason.
3. Staff confirms the operation.
4. Generate a unique idempotencyKey for this logical cancellation.
5. Disable repeated clicks.
6. Show a loading indicator.
7. Submit the cancellation operation.
8. Handle the API response.
9. Refresh the appointment list.
10. Display the resulting status only after backend acceptance.

#### SUCCESS

Suggested message:

"تم إرسال طلب إلغاء الموعد بنجاح."

Do not claim Calendar synchronization has completed when the backend returns an asynchronous accepted response.

#### ERROR STATES

422 INVALID_STATE:

"لا يمكن إلغاء الموعد في حالته الحالية."

403:

"ليس لديك صلاحية لتنفيذ هذا الإجراء."

Other validation failures:

Display readable Arabic messages based on the actual backend response.

Prevent duplicate cancellation requests using idempotency.

Do not invent unsupported cancellation error codes.

---

### 12. SECTION 08 — TABLE STATES

Create the following table states.

#### LOADING STATE

Display skeleton rows.

Preserve table structure.

Avoid layout shifts.

#### POPULATED STATE

Display actual appointment records.

Apply selected filters.

#### EMPTY STATE

Heading:

"لا توجد مواعيد"

Supporting description:

"لم يتم العثور على مواعيد تطابق الفلاتر المحددة."

Primary action:

"إعادة تعيين الفلاتر"

#### ERROR STATE

Heading:

"تعذر تحميل المواعيد"

Supporting text:

"حدث خطأ أثناء تحميل بيانات المواعيد. يرجى المحاولة مرة أخرى."

Primary action:

"إعادة المحاولة"

#### PARTIAL DATA STATE

If optional appointment fields are missing:

Display available information without inventing values.

Maintain a consistent column layout where practical.

---

### 13. SECTION 09 — PAGINATION AND DATA VOLUME

The current API documentation does not explicitly define server-side pagination.

Therefore:

- Do not invent page or pageSize parameters.
- Do not invent totalPages metadata.
- Do not simulate backend pagination as a real server capability.

If the frontend receives a complete list and the dataset is manageable, use optional client-side pagination.

If the backend supports pagination later, adapt the UI to the actual contract.

Do not show misleading page counts.

---

### 14. API INTEGRATION REQUIREMENTS

Use the existing administrative endpoint.

POST /webhook/v1/admin

Backend:
WF-11 — API Admin.

All operations use the `op` field.

#### APPOINTMENT LIST

Request concept:

{
  "op": "appointments",
  "date": "YYYY-MM-DD",
  "status": "actual-supported-status",
  "doctorId": "doctor-uuid"
}

Optional filter values may be omitted.

Only send filters actually selected by the staff member.

#### STATUS UPDATE

Request concept:

{
  "op": "set_status",
  "appointmentId": "appointment-uuid",
  "status": "completed"
}

Or:

{
  "op": "set_status",
  "appointmentId": "appointment-uuid",
  "status": "no_show"
}

Only these two values are documented for set_status.

#### CANCEL APPOINTMENT

Request concept:

{
  "op": "cancel",
  "appointmentId": "appointment-uuid",
  "idempotencyKey": "unique-uuid",
  "reason": "cancellation reason"
}

#### SECURITY

- Staff role is required.
- SUB-01 performs authorization.
- SQL checks authorization again.
- Non-staff users must not be able to execute administrative operations.
- Never trust frontend role values.
- Do not expose patient data to unauthorized users.

#### BACKEND RESPONSE

Use the standard response envelope:

- success.
- data.
- error.
- meta.

Documented general errors:
- 403 forbidden.
- 400 INVALID_OP.
- 422 invalid state changes.

Do not expose internal technical errors directly to staff.

Translate them into clear operational messages.

Do not invent additional endpoints.

---

### 15. RESPONSIVE DESIGN

Desktop:
1440px.

Laptop:
1280px.

Tablet:
768px.

Mobile:
390px and 360px.

#### DESKTOP

- Persistent right-side sidebar.
- Full-width main content.
- Four summary cards.
- Horizontal filter toolbar.
- Structured appointment table.
- Right-side details drawer.
- Centered confirmation dialogs.

#### LAPTOP

- Slightly narrower columns.
- Compact filter fields.
- Preserve table readability.
- Allow controlled horizontal table scrolling when necessary.

#### TABLET

- Sidebar becomes collapsible.
- KPI cards appear in two columns.
- Filters wrap into two columns.
- Appointment records may use responsive cards.

#### MOBILE

- Sidebar becomes a navigation drawer.
- Single-column page layout.
- Compact KPI cards.
- Filters stack vertically.
- Appointment table converts into individual appointment cards.
- Show appointment date and patient/service details prominently.
- Row actions become a clear contextual menu or expandable action area.
- Details drawer becomes full-screen.
- Confirmation dialogs become full-width bottom sheets or full-screen dialogs.

Avoid horizontal page overflow.

Maintain clear Arabic RTL alignment.

Do not shrink table text excessively to force it into mobile width.

---

### 16. ACCESSIBILITY

Ensure:

- Table headers are semantic.
- Actions have clear accessible names.
- Dialog focus is managed correctly.
- Destructive actions require clear confirmation.
- Keyboard navigation works.
- Status is not communicated through color alone.
- Form labels are explicit.
- Validation errors appear close to the relevant controls.
- Touch targets are comfortable.
- Focus states are visible.
- Arabic content is readable.

---

### 17. FINAL DESIGN DELIVERY

Generate A02 — Appointment Management only.

Deliver:

1. Full desktop appointment management screen.
2. Laptop responsive behavior.
3. Tablet responsive behavior.
4. Mobile responsive layout.
5. Reused administrative sidebar.
6. Reused topbar.
7. Appointment page heading.
8. Operational summary cards.
9. Date filter.
10. Status filter.
11. Doctor filter.
12. Optional client-side search.
13. Appointment data table.
14. Appointment details drawer.
15. Mark Completed dialog.
16. Mark No-Show dialog.
17. Cancellation confirmation dialog.
18. Cancellation reason field.
19. Loading states.
20. Empty states.
21. API error states.
22. Responsive appointment cards.
23. Complete Arabic UI copy.

Maintain the approved Cairo typography, Medical Teal, Medical Blue, Soft Mint, spacing scale, card system, and enterprise dashboard visual language.

Do not create A03.

Do not create A04.

Do not create A05.

NEXT SCREEN:

**A03 — STAFF TASKS MANAGEMENT**

A03 will focus on operational staff tasks, including urgent patient messages, human handovers, appointment follow-up tasks, and other supported staff tasks.

It must provide task filtering, task details, and task resolution using the existing backend capabilities.

Stop after completing A02 and wait for the user's instruction.