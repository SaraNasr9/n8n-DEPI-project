# A01 — ADMIN DASHBOARD
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior SaaS Dashboard UI/UX Designer, Healthcare Product Designer, and Enterprise UX Architect.

Design a professional, modern, production-quality administrative dashboard for a healthcare clinic management system.

Screen ID: A01  
Screen Name: Admin Dashboard  
Screen Number: 10 / 14  
Phase: 05 — Staff / Admin Application

Previous Flow:
Authorized Staff Authentication.

Next Screens:
- A02 — Appointment Management.
- A03 — Staff Tasks Management.
- A04 — Feedback Management.
- A05 — Clinic Catalog Management.

The Admin Dashboard is the central operational workspace for clinic employees.

Unlike the patient-facing website, this interface is designed for staff members who need to monitor clinic operations and quickly access administrative functions.

IMPORTANT:
- Design A01 only.
- Do not generate A02–A05.
- Do not design patient-facing pages.
- Follow the approved global Design System.
- Maintain the Medical Teal and Medical Blue visual identity.
- Use Cairo as the mandatory font.
- Support Arabic RTL as the default interface direction.
- Use realistic, data-driven dashboard components.
- Never invent operational statistics or backend response fields.

---

### 2. PRODUCT OBJECTIVE

Create a centralized dashboard that helps authorized clinic staff understand the current operational situation.

The dashboard should provide quick access to:

1. Appointment operations.
2. Staff tasks and follow-up.
3. Patient feedback.
4. Doctor and service management.

The main goal is:

**Help clinic staff monitor important operations, identify pending work, and navigate to the appropriate management section quickly.**

The dashboard must prioritize:
- Operational clarity.
- Information hierarchy.
- Fast navigation.
- Data readability.
- Minimal cognitive load.
- Consistent administration workflows.

Avoid unnecessary decorative elements.

---

### 3. TARGET USERS

Primary users:

- Clinic receptionist.
- Clinic staff.
- Clinic manager.
- Authorized administrative personnel.

Common tasks:

- Review today's appointments.
- Monitor appointment statuses.
- Identify unresolved staff tasks.
- Review recent patient feedback.
- Navigate to appointment management.
- Update clinic services.
- Maintain doctor information.

Do not assume different permission levels within the staff role unless the backend introduces them.

The current backend requires a staff role for administrative operations.

---

### 4. GLOBAL DESIGN SYSTEM

Maintain the established product identity while adapting its layout for a professional administrative environment.

#### Typography

Mandatory font:

**Cairo**

Use:

- Cairo Bold for page titles and KPI values.
- Cairo SemiBold for section headings.
- Cairo Medium for navigation and table headings.
- Cairo Regular for descriptions and data labels.

Typography hierarchy:

- Main Dashboard Heading: 30–34px.
- Section Heading: 22–24px.
- Card Heading: 18–20px.
- KPI Number: 28–36px.
- Body: 14–16px.
- Table Text: 14px.
- Supporting Text: 12–13px.

Maintain readable line heights.

Use tabular numerals for numerical values, where supported by the design tool.

#### Color Palette

Primary Medical Teal:
#0F766E

Secondary Teal:
#0D9488

Medical Blue:
#1E40AF

Soft Blue:
#DBEAFE

Soft Mint:
#F0FDFA

Main Background:
#F8FAFC

Surface:
#FFFFFF

Main Text:
#102A43

Secondary Text:
#64748B

Border:
#E2E8F0

Success:
#15803D

Warning:
#B45309

Error:
#B91C1C

#### Administrative Color Usage

- Teal: Primary actions and active navigation.
- Navy/Blue: Secondary actions and informational components.
- Soft Mint: Calm dashboard highlights.
- White: Main cards and tables.
- Light Gray: Dashboard background and separators.
- Green: Completed or successful states.
- Amber: Pending tasks or attention-required states.
- Red: Failed or cancelled states when appropriate.

Do not use bright colors for decoration.

Do not communicate appointment status using color alone.

#### Spacing and Shape

Use the approved spacing scale:

4 / 8 / 12 / 16 / 24 / 32 / 40 / 48 / 64px.

Card radius:
12–16px.

Button radius:
10–12px.

Input radius:
10–12px.

Use:
- Subtle card borders.
- Very soft shadows.
- Consistent content alignment.
- Comfortable table row heights.
- Clear grouping.

---

### 5. ADMIN APPLICATION LAYOUT

Create a dedicated dashboard application shell.

The shell contains:

1. Topbar.
2. Right-side navigation sidebar.
3. Main dashboard content.
4. Responsive mobile navigation drawer.

This is an Arabic RTL application.

The sidebar must therefore appear on the RIGHT side on desktop.

Desktop composition:

Right:
- Persistent navigation sidebar.

Main area:
- Topbar.
- Dashboard introduction.
- KPI cards.
- Appointment overview.
- Staff task overview.
- Feedback summary.
- Quick action sections.

Suggested proportions:

- Sidebar: 250–270px.
- Main content: Remaining viewport width.
- Main content maximum width: 1450px.
- Desktop content padding: 32px.
- Tablet content padding: 24px.
- Mobile content padding: 16–20px.

Keep the dashboard spacious without wasting screen area.

---

### 6. SECTION 01 — ADMIN SIDEBAR

Create a professional, persistent right-side sidebar.

#### SIDEBAR HEADER

Display:
- Clinic logo.
- Clinic name.
- Small label: "لوحة الإدارة"

Use a white or light medical background.

#### MAIN NAVIGATION

Include the following entries in this exact order:

01 — لوحة التحكم

Icon:
Layout Dashboard.

Destination:
A01 — Admin Dashboard.

Default active state.

02 — المواعيد

Icon:
Calendar Days.

Destination:
A02 — Appointment Management.

03 — مهام الموظفين

Icon:
Clipboard List.

Destination:
A03 — Staff Tasks.

04 — تقييمات المرضى

Icon:
Message Square Text.

Destination:
A04 — Feedback Management.

05 — إدارة العيادة

Icon:
Stethoscope or Briefcase Medical.

Destination:
A05 — Clinic Catalog.

Requirements:

- Clear Arabic navigation labels.
- Consistent icon size.
- Active item highlighted with Medical Teal.
- Soft mint or subtle teal active background.
- Clear hover state.
- Comfortable spacing between items.
- Avoid unnecessary nested navigation.

#### SIDEBAR FOOTER

Display:
- Staff profile entry.
- Staff name when available.
- Staff role when available.
- Logout action.

Logout must use the existing authentication logout capability.

Do not invent additional staff profile management functionality.

---

### 7. SECTION 02 — TOPBAR

Create a clean administrative topbar.

Right side:
- Sidebar collapse/expand control where appropriate.
- Page title or breadcrumb.

Left side:
- Current staff information.
- Profile/avatar.
- Logout menu.

The topbar must remain compact.

Suggested breadcrumb:

"لوحة التحكم / الرئيسية"

Optional current-date display:

Use the actual clinic-local current date.

Do not hardcode a static date.

Do not add unsupported notification channels.

If a task count is derived from actual task records, it may be displayed as a task indicator.

Do not create an unread notification count unless a notification feature exists in the backend.

---

### 8. SECTION 03 — DASHBOARD INTRODUCTION

Create a professional welcome section.

Suggested heading:

"مرحباً بك في لوحة إدارة العيادة"

Supporting description:

"تابع المواعيد ومهام الفريق وتقييمات المرضى من مكان واحد."

Display a contextual date label:

"اليوم: [Current Clinic Date]"

Use the actual clinic-local date.

Add a small contextual summary:

"نظرة عامة على عمليات العيادة"

Keep the introduction compact.

Do not use excessive illustrations.

---

### 9. SECTION 04 — OPERATIONAL KPI CARDS

Create a clean dashboard KPI section.

Section heading:

"نظرة عامة"

Create a responsive set of up to four operational summary cards.

Recommended visual concepts:

KPI CARD 01 — APPOINTMENTS

Label:

"المواعيد"

Use the total appointment metric when returned by the dashboard operation.

Icon:
Calendar Days.

KPI CARD 02 — UPCOMING / ACTIVE APPOINTMENTS

Label:

"المواعيد القادمة"

Use an actual backend-supported count when available.

Icon:
Calendar Clock.

KPI CARD 03 — STAFF TASKS

Label:

"مهام تحتاج متابعة"

Use the count of relevant unresolved tasks if available.

Icon:
Clipboard List.

KPI CARD 04 — PATIENT FEEDBACK

Label:

"متوسط التقييم"

Display the actual aggregated average only if returned by the relevant dashboard or feedback operation.

Icon:
Star.

IMPORTANT DATA RULES:

The exact dashboard response schema is not specified in the project documentation.

Therefore:

- Treat the KPI cards as proposed UI components.
- Bind each card only to an actual value returned by the backend.
- Do not invent property names or assume a specific response shape.
- If a metric is unavailable, omit the card or replace it with a useful, supported operational metric.
- Never display fake statistics.
- Never use placeholder numbers in the production design.
- If no data is available, show an appropriate empty state.

Do not use:
- Fake revenue figures.
- Fake patient growth percentages.
- Fake appointment completion rates.
- Fake doctor performance scores.
- Fake financial charts.

#### KPI VISUAL STYLE

Each card contains:

- Small icon.
- Metric label.
- Large numeric value.
- Supporting description only when grounded in actual data.

Use four cards in one horizontal row on desktop.

Two columns on tablet.

Two compact columns or stacked cards on mobile.

Keep card visual weight moderate.

---

### 10. SECTION 05 — APPOINTMENTS OVERVIEW

Section heading:

"نظرة عامة على المواعيد"

Supporting text:

"تابع المواعيد المسجلة في العيادة."

Create an appointment overview panel.

Recommended display:

- Compact appointment list.
- Appointment date.
- Appointment time.
- Medical service.
- Doctor name when available.
- Appointment status.
- Relevant action entry point.

Desktop:

Use a clean table-like layout.

Mobile:

Use stacked appointment cards instead of a compressed table.

Suggested columns:

| Column | Content |
|---|---|
| التاريخ | Appointment date |
| الوقت | Appointment time |
| الخدمة | Medical service |
| الطبيب | Doctor |
| الحالة | Appointment status |
| الإجراء | Details / Management navigation |

Use only fields returned from the API.

Do not invent patient names, doctor names, or service names.

Use the actual appointment records supplied by the dashboard or appointments operation.

#### Status Visualization

Show the actual status returned by the backend.

Potential examples when supported:

- Pending Calendar Sync.
- Calendar Sync Failed.
- Completed.
- No Show.
- Cancelled.

Suggested labels:

"قيد المزامنة"

"يحتاج إلى مراجعة"

"مكتمل"

"لم يتم الحضور"

"ملغي"

Do not assume an exhaustive status enum.

#### APPOINTMENT ACTION

Use a secondary action:

"عرض المواعيد"

Navigate to A02 — Appointment Management.

Do not implement appointment editing directly from A01.

Keep A01 focused on operational overview.

---

### 11. SECTION 06 — STAFF TASKS OVERVIEW

Section heading:

"مهام تحتاج متابعة"

Supporting text:

"راجع المهام التي تتطلب متابعة من فريق العيادة."

Create a focused task overview card.

This section should help staff identify operational attention items.

Potential task categories include:

- Urgent patient messages.
- Human handover requests.
- Appointment follow-up tasks.
- Calendar synchronization failure tasks.
- Other staff tasks returned by the backend.

Display only task information returned by the supported operations.

Suggested task row content:

- Task type.
- Short description.
- Relevant status.
- Creation date when available.
- Action: "عرض المهمة".

Use an appropriately restrained warning style for tasks requiring attention.

Do not invent task priority levels or timestamps.

Do not automatically mark tasks as resolved.

Primary action:

"عرض جميع المهام"

Destination:

A03 — Staff Tasks Management.

#### Empty State

Heading:

"لا توجد مهام تحتاج إلى متابعة"

Supporting text:

"لا توجد مهام متاحة للعرض حالياً."

Use a neutral empty-state illustration.

---

### 12. SECTION 07 — PATIENT FEEDBACK OVERVIEW

Section heading:

"تقييمات المرضى"

Supporting text:

"تعرف على آراء المرضى حول تجربتهم في العيادة."

Create a compact feedback summary section.

Recommended components:

1. Average rating.
2. Number of responses.
3. Rating distribution when available.
4. Recent patient comments when available.

The visual design may include:

- Average rating highlighted.
- Star distribution.
- Small horizontal rating bars.
- A compact recent feedback list.

IMPORTANT:

All displayed values must come from actual backend aggregation or feedback records.

The project documentation confirms that the feedback operation and weekly summary support:

- Number of responses.
- Average rating.
- Rating distribution.
- Feedback by service.
- Low-rating comments.
- Appointment counts.

Use only metrics actually returned by the relevant operation.

Do not invent:
- Patient names.
- Feedback comments.
- Rating distributions.
- Average scores.
- Total responses.

The weekly feedback summary is an internal scheduled email report and is not automatically a real-time dashboard API response.

If real-time dashboard feedback data is unavailable, show a compact section with a clear link to A04 instead of fabricated charts.

Primary action:

"عرض جميع التقييمات"

Destination:

A04 — Feedback Management.

---

### 13. SECTION 08 — QUICK ACTIONS

Section title:

"الوصول السريع"

Create a compact quick-action area.

Include four navigation cards:

01 — إدارة المواعيد

Description:

"عرض المواعيد وتحديث حالاتها."

Action:
Open A02.

02 — مهام الموظفين

Description:

"متابعة المهام المفتوحة وحلها."

Action:
Open A03.

03 — تقييمات المرضى

Description:

"مراجعة تقييمات وتجارب المرضى."

Action:
Open A04.

04 — إدارة الأطباء والخدمات

Description:

"إدارة بيانات الأطباء والخدمات الطبية."

Action:
Open A05.

Use consistent icons.

Use compact cards with simple descriptions.

Do not repeat unnecessary dashboard statistics.

---

### 14. SECTION 09 — ADMIN FOOTER

Create a compact administrative footer.

Include:

- Clinic identity.
- Current application version only if provided.
- Copyright information when available.

Do not invent company names, release numbers, or legal information.

---

### 15. API INTEGRATION REQUIREMENTS

Use the existing administrative endpoint only.

Endpoint:

POST /webhook/v1/admin

Backend:

WF-11 — API Admin.

This endpoint supports several operations using an `op` field.

#### DASHBOARD DATA

Request concept:

`{ "op": "dashboard" }`

Use the returned values to populate dashboard overview components.

Do not assume undocumented response fields.

#### APPOINTMENTS OVERVIEW

Request concept:

`{ "op": "appointments", "date": "..." }`

Optional filters:
- date.
- status.
- doctorId.

Use this operation to retrieve appointment records when necessary.

#### STAFF TASKS

Request concept:

`{ "op": "tasks" }`

Use this operation to populate the staff-task overview.

#### FEEDBACK

Request concept:

`{ "op": "feedback", "days": 7 }`

Use supported returned feedback data.

Only use a date-range value appropriate to the selected dashboard context.

#### SECURITY

All administrative operations require an authorized staff role.

The system checks staff authorization through SUB-01 and again within SQL.

The UI must:

- Handle HTTP 403 appropriately.
- Never expose internal staff-only data to patients.
- Never trust a frontend-selected role.
- Never display administrative navigation to an unauthorized patient.
- Never send a userId as authoritative identity data.

Do not invent additional administrative endpoints.

---

### 16. DASHBOARD UX PRINCIPLES

Apply these principles throughout the screen:

1. Prioritize actionable information.
2. Keep KPI cards concise.
3. Use tables only when they improve data comparison.
4. Keep task alerts visually noticeable but restrained.
5. Avoid excessive charts.
6. Avoid redundant metrics.
7. Use consistent status badges.
8. Make navigation predictable.
9. Use clear action labels.
10. Maintain good spacing.
11. Keep the dashboard readable during busy clinic operations.
12. Provide useful empty states instead of decorative placeholders.
13. Avoid unnecessary clicks to reach frequently used tasks.
14. Keep all values grounded in backend data.

The dashboard should feel like a serious operational system, not a generic analytics template.

---

### 17. RESPONSIVE DESIGN

Design or specify behavior for:

Desktop:
1440px.

Laptop:
1280px.

Tablet:
768px.

Mobile:
390px and 360px.

#### Desktop

- Fixed or collapsible right-side sidebar.
- Full topbar.
- Four KPI cards in one row where space permits.
- Spacious appointments panel.
- Tasks and feedback sections arranged in a balanced grid.
- Quick actions clearly visible.

#### Laptop

- Slightly narrower sidebar.
- Reduced card spacing.
- Two-column content sections where necessary.
- Preserve data readability.

#### Tablet

- Sidebar collapses to an accessible drawer.
- KPI cards appear in two columns.
- Tables may become horizontally scrollable or structured cards.
- Avoid tiny typography.

#### Mobile

- Sidebar transforms into a navigation drawer.
- Compact topbar with a menu button.
- KPI cards in two columns or a compact vertical stack.
- Appointment rows become cards.
- Tasks become compact cards.
- Feedback summaries stack vertically.
- Quick actions become two-column cards.
- Avoid horizontal page overflow.
- Keep the most important operational information first.

Maintain Arabic RTL across all sizes.

---

### 18. COMPONENT STATES

Define reusable interaction states for:

Sidebar:
- Expanded.
- Collapsed.
- Active item.
- Hover.
- Mobile open.

Topbar:
- Default.
- Profile menu open.

KPI cards:
- Loading.
- Loaded.
- No data.
- Error.

Appointments:
- Loading.
- Populated.
- Empty.
- Error.

Tasks:
- Loading.
- Populated.
- Empty.
- Error.

Feedback:
- Loading.
- Populated.
- Empty.
- Error.

Buttons:
- Default.
- Hover.
- Pressed.
- Disabled.
- Loading.

Authentication:
- Valid staff session.
- Session expired.
- Unauthorized role.

---

### 19. AUTHENTICATION AND ACCESS CONTROL

A01 assumes the staff member has already authenticated.

Use the existing authentication experience and session infrastructure.

Important implementation constraint:

The documented registration workflow always creates a patient account. It must not be presented as a staff account creation mechanism.

Staff accounts must already exist through the authorized account-provisioning process.

The login experience can be reused as an authentication entry point, with role-aware navigation after successful login.

Only authorized staff users can access A01.

Unauthorized patient sessions must not be able to load administrative dashboard content.

Do not create an additional staff registration flow or unsupported authentication method.

---

### 20. FINAL DESIGN DELIVERY

Generate A01 — Admin Dashboard only.

Deliver:

1. Full desktop administrative dashboard.
2. Laptop responsive behavior.
3. Tablet responsive behavior.
4. Mobile responsive dashboard.
5. Right-side RTL navigation sidebar.
6. Administrative topbar.
7. Dashboard introduction.
8. Data-driven KPI cards.
9. Appointment overview panel.
10. Staff task overview.
11. Patient feedback summary.
12. Quick-action cards.
13. Appointment and task empty states.
14. Loading skeletons.
15. Error states.
16. Unauthorized/session-expired state.
17. Complete Arabic UI copy.
18. All reusable dashboard component states.

Maintain the approved:
- Cairo typography.
- Medical Teal.
- Medical Blue.
- Soft Mint.
- Neutral backgrounds.
- Consistent cards.
- Spacing scale.
- Professional healthcare identity.

Do not create A02.

Do not create A03.

Do not create A04.

Do not create A05.

NEXT SCREEN:

**A02 — APPOINTMENT MANAGEMENT**

A02 will provide the detailed operational interface for staff to filter appointments, inspect their details, mark them completed or no-show, and cancel appointments with an appropriate reason.

Stop after completing A01 and wait for the user's instruction.