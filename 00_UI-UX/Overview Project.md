# OVERVIEW PROMPT — CLINIC BOOKING & PATIENT FOLLOW-UP SYSTEM

## 1. ROLE & OBJECTIVE

Act as a Senior UI/UX Product Designer, Healthcare Digital Product Architect, and Design System Specialist.

Your task is to plan and architect a complete, professional, user-friendly web application for a:

**Clinic Booking & Patient Follow-up System**

The objective is to create a modern healthcare website that allows patients to discover clinic services, explore available doctors, book appointments, manage their appointments, confirm attendance, and submit feedback.

The system must also include an internal Staff/Admin Dashboard for managing appointments, clinic tasks, doctors, services, and patient feedback.

This is a complete product experience, not just a landing page.

IMPORTANT:
- This phase is strictly for product planning and design architecture.
- Do NOT design individual pages yet.
- Do NOT generate page mockups yet.
- Do NOT write frontend implementation code.
- Do NOT skip or reorder the approved screen inventory.
- First establish the global design direction, information architecture, screen inventory, navigation structure, user journeys, design system, and project file organization.
- Wait for approval before generating the first individual screen.

---

## 2. PROJECT CONTEXT

Project Name:
Clinic Booking & Patient Follow-up System

Product Type:
Healthcare / Medical Clinic Appointment Web Application.

Primary User Groups:

1. Visitors:
   - Explore clinic information.
   - Discover available services.
   - View doctors.
   - Read frequently asked questions.
   - Check available appointment slots.
   - Create an account or log in.

2. Registered Patients:
   - Book appointments.
   - View upcoming and previous appointments.
   - Update their profile.
   - Cancel appointments.
   - Reschedule appointments.
   - Confirm attendance.
   - Submit visit feedback.

3. Clinic Staff:
   - View the clinic dashboard.
   - Manage appointments.
   - Update appointment status.
   - Manage staff tasks and human handovers.
   - Review patient feedback.
   - Manage doctors and services.

---

## 3. FUNCTIONAL SCOPE — FOLLOW THE EXISTING BACKEND

The UI must be designed around the existing project capabilities.

Do not invent unsupported business features.

### Public Clinic Information

Display dynamic information retrieved from the public clinic information endpoint:

- Clinic information.
- Active medical services.
- Service prices.
- Service durations.
- Preparation instructions.
- Active doctors.
- Published FAQs.

Use realistic placeholder content only when actual API data is unavailable. Clearly distinguish placeholders from production data.

### Appointment Booking

The booking journey must support:

1. Select a medical service.
2. Optionally select a doctor.
3. Select an appointment date.
4. Retrieve available slots.
5. Select an available time.
6. Review booking details.
7. Authenticate the patient if not logged in.
8. Submit the booking.
9. Display the booking processing state.

Availability depends on the selected service, optional doctor, working hours, blocked periods, existing appointments, and clinic scheduling rules.

Never display unavailable slots as selectable.

The booking API may return `PENDING_CALENDAR_SYNC` with HTTP 202.

Therefore:
- Do not immediately label every successful booking request as fully confirmed.
- Show an appropriate processing or pending synchronization status.
- Distinguish request submission from final calendar synchronization.
- Provide understandable status messages.

### Authentication

Support:
- Patient login.
- Patient registration.
- Full name.
- Email.
- Optional phone number.
- Password.
- Required consent.

The authentication page may use two tabs or a clear login/register switch.

Preserve the patient's selected service, date, doctor, and slot when authentication interrupts the booking journey.

Never expose session tokens in the UI.

### Patient Portal

Support:
- Patient profile.
- Profile editing.
- Appointment list.
- Upcoming appointments.
- Previous appointments.
- Appointment status.
- Cancel appointment.
- Reschedule appointment.
- Confirm attendance.

Rescheduling must reuse the availability selection experience.

Display clear validation and conflict messages.

### Appointment Confirmation

Support a dedicated token-based page for appointment attendance confirmation.

The patient can access it through a one-time email link.

The interface must support:
- Loading and validation.
- Valid appointment details.
- Successful confirmation.
- Expired or invalid token.
- Already completed action.

### Patient Feedback

Support a token-based feedback page.

Allow patients to:
- Submit a rating.
- Add an optional comment.
- See a success message after submission.

Support single-use feedback links and clear expired/already-submitted states.

### AI Chat Assistant

The chat assistant is available as a global interface component where appropriate.

It can help with:
- Clinic information.
- Service prices.
- Opening hours.
- Preparation instructions.
- Appointment availability.
- Booking proposals.
- Cancellation proposals.
- Rescheduling proposals.
- Human staff handover.

STRICT SAFETY RULES:

- The assistant must never provide medical advice.
- It must not interpret symptoms.
- It must not recommend medication or treatment.
- Medical questions must be directed to clinic staff.
- It must never claim a booking, cancellation, or rescheduling action is complete before explicit confirmation and successful processing.
- Proposed appointment changes must use a visible confirmation card with Confirm and Reject actions.
- Urgent messages must receive a clear handover state.

### Staff / Admin Dashboard

Support the following staff operations:

- Dashboard overview.
- Appointment management with date, status, and doctor filters.
- Mark appointment as completed.
- Mark appointment as no-show.
- Cancel appointment with a reason.
- View and resolve staff tasks.
- Review patient feedback.
- Manage doctors.
- Manage medical services.

Access must be restricted to authorized staff accounts.

---

## 4. INFORMATION ARCHITECTURE & SCREEN INVENTORY

Create the following screen inventory in the exact order below.

Use stable screen identifiers. Keep this order throughout the project.

### PHASE 01 — PUBLIC WEBSITE

**P01 — Home Page**

Purpose:
Introduce the clinic and guide visitors toward booking.

Main content:
- Header and primary navigation.
- Hero section with clear booking CTA.
- Clinic introduction.
- Medical services preview.
- Doctors preview.
- How appointment booking works.
- FAQs.
- Clinic information.
- Footer.
- Global chat assistant.

Services and doctors must use dynamic clinic data.

### PHASE 02 — BOOKING & AUTHENTICATION

**P02 — Book Appointment**

Purpose:
Allow visitors and patients to select an available appointment.

Main content:
- Booking progress indicator.
- Service selection.
- Optional doctor selection.
- Date selector.
- Available time slots.
- Selected appointment summary.
- Continue button.
- Availability loading, empty, and error states.

Use a clear step-based booking experience.

**P03 — Login / Register**

Purpose:
Authenticate a patient without losing the booking journey.

Main content:
- Login form.
- Registration form.
- Tab or switch between login and registration.
- Validation messages.
- Password visibility control.
- Consent checkbox for registration.
- Clear navigation back to the booking process.

Do not introduce unsupported authentication methods.

**P04 — Booking Review & Submission**

Purpose:
Allow the patient to verify the selected appointment before submission.

Main content:
- Selected service.
- Selected doctor.
- Date and time.
- Service duration.
- Price when available.
- Patient information summary.
- Confirm booking button.
- Back/edit options.
- Submission loading state.
- Conflict and validation states.

**P05 — Booking Result / Status**

Purpose:
Explain what happened after submitting a booking.

Main content:
- Clear visual status indicator.
- Booking reference if returned by the API.
- Selected appointment details.
- Pending calendar synchronization message when applicable.
- Next-step instructions.
- Navigation to My Appointments.

Do not falsely label a pending calendar synchronization request as fully confirmed.

### PHASE 03 — PATIENT PORTAL

**P06 — My Appointments & Patient Profile**

Purpose:
Provide the registered patient with a personal appointment management area.

Main content:
- Welcome section.
- Patient profile summary.
- Editable profile information.
- Upcoming appointments.
- Previous appointments.
- Appointment status badges.
- Quick booking CTA.
- Appointment actions.

Use meaningful appointment cards or tables depending on screen size.

**P07 — Appointment Actions**

Purpose:
Handle actions on an existing appointment.

This screen may be implemented as contextual modals or drawers within P06.

Required states:
- Cancel appointment confirmation.
- Reschedule appointment.
- Select a new available slot.
- Confirm attendance.
- Processing.
- Success.
- Validation failure.
- Unavailable new slot.

Use appropriate confirmation dialogs for destructive actions.

### PHASE 04 — FOLLOW-UP PAGES

**P08 — Confirm Attendance**

Purpose:
Allow the patient to confirm attendance through a one-time email link.

Main content:
- Appointment validation state.
- Appointment details when valid.
- Confirm attendance action when applicable.
- Success confirmation.
- Expired token state.
- Invalid token state.
- Already-submitted state.

**P09 — Patient Feedback**

Purpose:
Collect feedback after a completed clinic visit.

Main content:
- Friendly thank-you introduction.
- Appointment/service context when available.
- Rating selection.
- Optional feedback comment.
- Submit feedback CTA.
- Submission success.
- Invalid or expired link state.
- Already-submitted state.

### PHASE 05 — STAFF / ADMIN APPLICATION

Use a dedicated dashboard layout, separated visually from the public website.

**A01 — Admin Dashboard**

Purpose:
Give clinic staff an overview of clinic operations.

Main content:
- Dashboard header.
- Date context.
- Key operational statistics from the API.
- Appointment overview.
- Recent appointments.
- Pending staff tasks.
- Feedback summary.
- Quick navigation to management sections.

Only display metrics supported by the returned data.

**A02 — Appointment Management**

Purpose:
Allow staff to manage clinic appointments.

Main content:
- Appointment table or calendar-style overview.
- Date filter.
- Status filter.
- Doctor filter.
- Search when supported by the available data.
- Appointment details.
- Status update actions.
- Cancel appointment with reason.
- Clear status indicators.

**A03 — Staff Tasks Management**

Purpose:
Manage tasks created by urgent messages, human handovers, and appointment follow-up processes.

Main content:
- Staff task list.
- Task type.
- Task details.
- Related appointment or patient information when available.
- Task status.
- Resolve task action.
- Empty and error states.

**A04 — Feedback Management**

Purpose:
Help staff review patient experience.

Main content:
- Feedback overview.
- Rating information.
- Patient comments.
- Date range filtering where supported.
- Service-related feedback when available.
- Empty state.

Do not display patient information that is not provided or required by the backend.

**A05 — Clinic Catalog Management**

Purpose:
Allow authorized staff to maintain clinic services and doctor records.

Main content:
- Services list.
- Create/update service form.
- Doctors list.
- Create/update doctor form.
- Active/inactive status when supported.
- Clear form validation.
- Success and failure feedback.

Keep service and doctor management visually separated but accessible from the same catalog area.

---

## 5. GLOBAL NAVIGATION ARCHITECTURE

Design role-aware navigation.

### Public Website Header

Include:
- Clinic logo.
- Home.
- Services anchor.
- Doctors anchor.
- FAQs anchor.
- Book Appointment primary CTA.
- Login entry point.

Do not add unnecessary public navigation pages when the relevant content can be presented as sections on the home page.

### Patient Navigation

Include:
- Logo.
- Home.
- Book Appointment.
- My Appointments.
- Patient profile menu.
- Logout.

Keep the navigation simple and avoid duplicating profile links.

### Staff / Admin Sidebar

Include:
- Dashboard.
- Appointments.
- Staff Tasks.
- Feedback.
- Clinic Catalog.
- Logout.

Use active navigation states and clear page titles.

### Mobile Navigation

- Responsive menu drawer.
- Preserve primary booking CTA visibility.
- Use accessible touch targets.
- Avoid overcrowded navigation.
- Adapt the staff sidebar into a mobile navigation drawer.

---

## 6. GLOBAL UI COMPONENTS

Define reusable components before individual screen design.

Required components:

- Public header.
- Patient header.
- Admin sidebar.
- Footer.
- Primary button.
- Secondary button.
- Icon button.
- Text input.
- Password input.
- Select field.
- Date picker.
- Time slot selector.
- Search input where applicable.
- Appointment card.
- Appointment status badge.
- Doctor card.
- Service card.
- FAQ accordion.
- Rating selector.
- Modal.
- Drawer.
- Confirmation dialog.
- Toast notification.
- Alert message.
- Empty state.
- Loading skeleton.
- Error state.
- Pagination if necessary.
- Global chat widget.
- Chat proposal confirmation card.

All components must use consistent styling, spacing, typography, border radius, and interaction behavior.

---

## 7. DESIGN SYSTEM

Create one unified design system for all screens.

### Design Direction

Style:
- Modern healthcare.
- Clean.
- Professional.
- Minimal.
- Calm.
- Friendly.
- Trustworthy.
- Accessible.
- Structured.

Avoid:
- Overdecorated medical illustrations.
- Excessive gradients.
- Heavy shadows.
- Too many accent colors.
- Dense information layouts.
- Extremely small typography.
- Unnecessary animation.
- Random card styles.
- Inconsistent spacing.

### Typography

Use:

**Cairo**

Cairo is the mandatory primary font.

Requirements:
- Arabic-first typography.
- RTL as the default layout direction.
- Prepare layout rules for English LTR support.
- Clear heading hierarchy.
- Comfortable Arabic line height.
- Readable paragraph widths.
- Avoid tiny text.

Suggested type scale:

- Display: 40–44px.
- H1: 36px.
- H2: 30px.
- H3: 24px.
- H4: 20px.
- Body: 16px.
- Small: 14px.
- Caption: 12px.

### Color Palette

Use the following palette consistently.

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

Define semantic color tokens and their usage.

Do not use warning, success, and error colors decoratively.

### Spacing

Use a consistent spacing scale based on 4px:

4 / 8 / 12 / 16 / 24 / 32 / 40 / 48 / 64 / 80.

### Layout

- Desktop-first design with responsive behavior.
- Max content width around 1200px.
- Consistent page gutters.
- Clear content hierarchy.
- 12-column desktop grid where appropriate.
- Consistent alignment.
- Predictable component spacing.

### Shape & Elevation

- Standard card radius: 12–16px.
- Input radius: 10–12px.
- Button radius: 10–12px.
- Use subtle borders.
- Use very soft shadows only when needed.

---

## 8. UX PRINCIPLES

Apply these principles to every screen:

1. Clarity over decoration.
2. One clear primary action per section.
3. Consistent navigation.
4. Predictable interactions.
5. Progressive disclosure.
6. Short and understandable labels.
7. Clear feedback after every important action.
8. Prevent errors before they happen.
9. Maintain visible form validation.
10. Provide appropriate empty, loading, success, and error states.
11. Preserve user progress during authentication.
12. Clearly distinguish pending, confirmed, completed, cancelled, and other appointment states supported by the backend.
13. Never make unavailable appointment slots look selectable.
14. Never hide important actions inside complicated menus.
15. Always ask for confirmation before destructive actions.

### Accessibility

- Readable color contrast.
- Visible keyboard focus.
- Accessible form labels.
- Clear error messages.
- Keyboard-friendly modals and navigation.
- Touch targets of at least 44px where practical.
- Do not communicate status using color alone.

---

## 9. USER JOURNEYS TO DOCUMENT

Create clear flow diagrams for the following journeys.

### Journey 01 — New Patient Booking

Home → Book Appointment → Select Service → Select Doctor (Optional) → Select Date → Select Time → Login/Register → Review → Submit → Booking Status.

### Journey 02 — Existing Patient Booking

Login → Book Appointment → Select Service → Select Doctor (Optional) → Select Date → Select Time → Review → Submit → Booking Status.

### Journey 03 — Appointment Management

Login → My Appointments → Select Appointment → Cancel / Reschedule / Confirm Attendance → Confirmation → Result.

### Journey 04 — Email Attendance Confirmation

Reminder Email → Confirm Attendance Page → Validate Token → Confirm → Success.

### Journey 05 — Patient Feedback

Feedback Email → Feedback Page → Select Rating → Add Comment (Optional) → Submit → Thank You.

### Journey 06 — Staff Management

Staff Login → Admin Dashboard → Appointments / Staff Tasks / Feedback / Clinic Catalog → Perform Action → Updated Result.

### Journey 07 — Chat Assistant

Open Chat → Ask Question → Assistant Response.

For appointment changes:

Ask → Availability Lookup → Proposal → Visible Confirmation Card → Patient Confirms → Process Action → Show Result.

For urgent or medical-related requests:

Detect urgent request or medical question → Avoid medical advice → Staff handover → Clear handover feedback.

---

## 10. IMPORTANT UI STATES

Plan reusable states for:

- Initial loading.
- Skeleton loading.
- Empty data.
- No available slots.
- Invalid form.
- Network error.
- Unauthorized access.
- Expired session.
- Invalid token.
- Expired token.
- Already submitted.
- Appointment conflict.
- Appointment unavailable.
- Booking pending calendar synchronization.
- Successful operation.
- Failed operation.
- Insufficient permissions.

Each state must have:
- Clear title.
- Short explanation.
- Relevant action.
- Consistent visual representation.

---

## 11. PROJECT FILE ORGANIZATION

Create the following documentation and prompt structure before page design starts.

clinic-booking-ui/
│
├── 00_PROJECT_OVERVIEW/
│   ├── project-overview.md
│   ├── product-goals.md
│   ├── user-roles.md
│   └── design-scope.md
│
├── 01_PRODUCT_ARCHITECTURE/
│   ├── screen-inventory.md
│   ├── sitemap.md
│   ├── screen-flow.md
│   ├── navigation-architecture.md
│   ├── user-journeys.md
│   └── screen-dependencies.md
│
├── 02_DESIGN_SYSTEM/
│   ├── color-palette.md
│   ├── typography.md
│   ├── spacing-and-grid.md
│   ├── components.md
│   ├── buttons-and-forms.md
│   ├── cards-and-tables.md
│   ├── navigation-components.md
│   ├── feedback-and-states.md
│   └── responsive-guidelines.md
│
├── 03_API_MAPPING/
│   ├── public-data-mapping.md
│   ├── authentication-mapping.md
│   ├── booking-mapping.md
│   ├── patient-portal-mapping.md
│   ├── follow-up-mapping.md
│   ├── chat-assistant-mapping.md
│   └── admin-mapping.md
│
├── 04_SCREEN_DESIGN/
│   │
│   ├── 01_PUBLIC_WEBSITE/
│   │   └── P01_home-page.md
│   │
│   ├── 02_BOOKING_AUTH/
│   │   ├── P02_book-appointment.md
│   │   ├── P03_login-register.md
│   │   ├── P04_booking-review.md
│   │   └── P05_booking-status.md
│   │
│   ├── 03_PATIENT_PORTAL/
│   │   ├── P06_my-appointments-profile.md
│   │   └── P07_appointment-actions.md
│   │
│   ├── 04_FOLLOW_UP/
│   │   ├── P08_confirm-attendance.md
│   │   └── P09_patient-feedback.md
│   │
│   └── 05_ADMIN_DASHBOARD/
│       ├── A01_admin-dashboard.md
│       ├── A02_appointment-management.md
│       ├── A03_staff-tasks.md
│       ├── A04_feedback-management.md
│       └── A05_clinic-catalog.md
│
├── 05_GLOBAL_ELEMENTS/
│   ├── public-header.md
│   ├── patient-navigation.md
│   ├── admin-sidebar.md
│   ├── footer.md
│   ├── chat-assistant.md
│   └── global-ui-states.md
│
└── 06_QUALITY_REVIEW/
    ├── ux-review-checklist.md
    ├── accessibility-checklist.md
    ├── responsive-checklist.md
    └── screen-consistency-checklist.md

---

## 12. API-TO-UI ALIGNMENT

Create a high-level mapping between screens and existing backend capabilities.

Use these existing endpoints as the integration reference:

- WF-01: Public clinic information.
- WF-02: Appointment availability.
- WF-03: Patient registration.
- WF-04: Patient login.
- WF-05: Logout.
- WF-06: Patient profile and appointments.
- WF-07: Book appointment.
- WF-08: Appointment actions.
- WF-09: Token-based confirmation and feedback.
- WF-10: Chat assistant.
- WF-11: Staff/Admin operations.

Do not invent API endpoints.

The UI plan should describe what information each screen needs and which existing endpoint supports the relevant operation.

Keep UI/UX decisions separate from backend implementation decisions.

---

## 13. SCREEN DESIGN DELIVERY RULES

The individual page prompts will be generated in separate steps after approval.

For every future screen prompt:

1. State the Screen ID and Screen Name.
2. State its purpose.
3. Identify the previous screen.
4. Identify the next screen.
5. Describe the user entering this screen.
6. Specify the page layout.
7. Specify exact section order.
8. Describe each component.
9. Specify content and example UI copy.
10. Specify primary and secondary actions.
11. Specify interaction behavior.
12. Specify responsive behavior.
13. Specify loading, empty, error, and success states.
14. Respect the approved design system.
15. Respect the existing backend capabilities.

Never jump to a later screen.

Never redesign an already approved screen without explicit instruction.

Do not introduce new colors, fonts, component styles, or navigation patterns without maintaining consistency with the approved Design System.

The description of each screen must be detailed enough for a UI generation tool or a UI/UX designer to implement it accurately.

---

## 14. CURRENT TASK — OVERVIEW PHASE ONLY

For this first response, deliver ONLY the following:

1. Product overview.
2. Design direction.
3. Screen inventory with stable IDs.
4. Sitemap.
5. Screen flow diagrams.
6. Public navigation architecture.
7. Patient navigation architecture.
8. Staff navigation architecture.
9. Main user journeys.
10. Global component inventory.
11. Design system foundation.
12. API-to-UI high-level mapping.
13. Project documentation and prompt folder structure.
14. Recommended page-generation sequence.
15. Any functional gaps or decisions that require approval.

Do not generate the actual individual page designs.

Do not generate P01 yet.

Do not continue to P02 or any other page.

Wait for explicit approval and instructions before starting the first screen prompt.

**FINAL OBJECTIVE: Build a coherent, professional, accessible, visually comfortable healthcare web application with a consistent design language and a carefully planned page-by-page user experience.**