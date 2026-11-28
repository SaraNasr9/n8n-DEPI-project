# P08 — CONFIRM ATTENDANCE
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare UI/UX Designer, Product Designer, and UX Architect.

Design a professional, modern, responsive attendance confirmation page for a healthcare clinic web application.

Screen ID: P08  
Screen Name: Confirm Attendance  
Phase: 04 — Patient Follow-up

Previous Screen in Screen Inventory:
P07 — Appointment Actions

Next Screen:
P09 — Patient Feedback

Entry Point:
One-time appointment confirmation link delivered through a reminder email.

This screen is a standalone, token-based public page.

The patient must NOT be required to log in to confirm attendance through this email link.

IMPORTANT:
- Design P08 only.
- Do not generate P09.
- Do not generate other pages.
- Follow the previously approved Design System.
- Use Cairo as the mandatory font.
- Use Arabic RTL by default.
- Preserve the one-time token securely.
- Do not expose the token in the UI.
- Do not confirm attendance automatically when the page opens.
- Require an explicit patient action.
- Respect the existing backend capabilities.

---

### 2. SCREEN OBJECTIVE

The primary goal is to allow patients to confirm that they intend to attend a previously booked appointment.

The experience must be extremely simple.

The patient should be able to:

1. Open the confirmation link from the reminder email.
2. Have the system validate the one-time token.
3. Preview the related appointment information.
4. Confirm attendance explicitly.
5. Receive clear confirmation feedback.
6. Understand when the link is invalid, expired, or already used.

Primary CTA:

"تأكيد حضوري"

Secondary action:

"العودة للموقع"

The page must communicate trust and provide a clear next step.

---

### 3. BACKEND BUSINESS CONTEXT

This screen uses the existing token-based appointment action workflow.

Backend:

WF-09 — API Token Action.

Endpoint:

POST /webhook/v1/public/token

Supported actions:

- peek.
- confirm.
- feedback.

P08 must use only:

- peek.
- confirm.

The feedback action belongs to P09.

Workflow behavior:

1. Receive the token from the email confirmation link.
2. Send the token with action = peek.
3. Retrieve appointment information when the token is valid.
4. Display a preview of the appointment.
5. Wait for explicit patient confirmation.
6. Send the same token with action = confirm.
7. Display the corresponding result.

The backend supports:
- Invalid or expired token response: HTTP 404 TOKEN_INVALID.
- Already-submitted action response: HTTP 409 ALREADY_SUBMITTED.

The token is randomly generated with 256 bits of entropy and only its SHA-256 hash is stored by the backend.

The interface does not need to understand the internal token-generation mechanism.

---

### 4. GLOBAL DESIGN SYSTEM

Maintain the approved design system from P01–P07.

#### Typography

Mandatory font: Cairo.

Use:
- Cairo Bold for page headings.
- Cairo SemiBold for appointment headings.
- Cairo Medium for buttons and labels.
- Cairo Regular for descriptions.

Typography scale:

- Main Heading: 32–36px.
- Section Heading: 22–24px.
- Appointment Heading: 20px.
- Body: 16px.
- Secondary Text: 14px.
- Caption: 12px.

Ensure excellent Arabic readability.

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

Semantic usage:

- Teal: Primary confirmation action.
- Blue: Informational sections.
- Green: Successfully confirmed attendance.
- Amber: Waiting or informational states.
- Red: Invalid or failed states.

Do not use green before successful backend confirmation.

Do not rely on colors alone to communicate status.

#### Layout

Desktop: 1440px.

Tablet: 768px.

Mobile: 390px and 360px.

Maximum content width: 680–760px.

Main card radius: 16px.

Button radius: 10–12px.

Main background: #F8FAFC.

Create a calm, centered layout with generous whitespace.

---

### 5. PAGE STRUCTURE

Design all sections in the exact order below.

## SECTION 01 — SIMPLIFIED PUBLIC HEADER

Create a minimal public header.

Right:

- Clinic logo.
- Clinic name.

Left:

- "الصفحة الرئيسية" navigation.

Requirements:

- White background.
- Subtle bottom border.
- No authenticated patient navigation.
- No patient profile menu.
- No login requirement.
- Compact header.
- Arabic RTL alignment.

The page should feel safe and familiar rather than like a complicated dashboard.

Navigation:

- Clinic logo → P01.
- الصفحة الرئيسية → P01.

Do not add unsupported contact information or external links.

---

## SECTION 02 — CONFIRMATION INTRODUCTION

Create a centered introductory area.

Small label:

"تأكيد موعدك"

Main heading:

"نحن في انتظار زيارتك"

Supporting description:

"يمكنك تأكيد حضورك للموعد من خلال الخطوات التالية."

Add a subtle calendar or healthcare-related visual icon.

Do not use large medical stock photographs.

Keep the visual focus on the confirmation process.

---

## SECTION 03 — TOKEN VALIDATION / LOADING STATE

When the page first opens, validate the token before displaying appointment information.

Use:

POST /webhook/v1/public/token

Action:

peek

Design a loading state.

Display:

"جاري التحقق من بيانات الموعد..."

Supporting text:

"يرجى الانتظار حتى نتحقق من رابط تأكيد الحضور."

Visual elements:

- Small circular loading indicator.
- Calendar or shield icon.
- Neutral background.
- No confirmation CTA yet.

Important:

- Do not display appointment information before successful token validation.
- Do not claim the token is valid before the backend confirms it.
- Do not confirm attendance automatically.
- Do not repeatedly submit the peek request unnecessarily.

---

## SECTION 04 — VALID APPOINTMENT PREVIEW

Display this section only after a successful `peek` response.

Section title:

"تفاصيل موعدك"

Supporting description:

"راجع بيانات الموعد قبل تأكيد حضورك."

Create a clean appointment summary card.

### Service

Label:

"الخدمة الطبية"

Display the actual service name.

### Doctor

Label:

"الطبيب"

Display the doctor information when available.

### Appointment Date

Label:

"تاريخ الموعد"

Display the clinic-local appointment date.

### Appointment Time

Label:

"وقت الموعد"

Display the actual clinic-local appointment time.

### Appointment Reference

Label:

"رقم الحجز"

Display only if the backend provides an appropriate reference.

### Optional Appointment Information

Display other relevant details only when actually returned.

Do not fabricate:

- Doctor names.
- Medical services.
- Appointment prices.
- Appointment durations.
- Appointment reference numbers.
- Clinic contact information.

Use a neat information grid.

Desktop:
Two-column details layout.

Mobile:
Single-column details layout.

Highlight appointment date and time using soft mint or light teal.

---

## SECTION 05 — ATTENDANCE INFORMATION

Create a short informational card.

Heading:

"تأكيد حضورك يساعدنا على الاستعداد لاستقبالك"

Supporting text:

"يرجى التأكد من إمكانية حضورك في التاريخ والوقت المحددين قبل الضغط على زر التأكيد."

Optional supporting note:

"إذا لم يعد الموعد مناسباً لك، يمكنك التواصل مع فريق العيادة من خلال قنوات التواصل المتاحة."

Do not invent contact details.

Keep the message short.

The purpose is to ensure that the patient understands the meaning of the action.

---

## SECTION 06 — CONFIRM ATTENDANCE ACTION

This is the primary interactive area.

Display a prominent CTA:

"تأكيد حضوري"

Secondary action:

"العودة للموقع"

The primary CTA must be enabled only after a successful token validation and appointment preview.

When clicked:

1. Prevent duplicate submissions.
2. Show the loading state.
3. Submit the original token with action = confirm.
4. Wait for the backend result.
5. Render the corresponding confirmation state.

Suggested loading text:

"جاري تسجيل تأكيد حضورك..."

Disable repeated clicks while the request is processing.

Do not change the appointment locally before the backend accepts the confirmation.

The token must never be displayed to the patient.

Do not require:
- Password.
- Email login.
- Account creation.
- OTP.
- Additional identity information.

The one-time email link is the authorization mechanism for this specific action.

---

## SECTION 07 — CONFIRMATION SUCCESS STATE

Display this state only after a successful backend confirmation response.

Use a separate success layout.

Visual design:

- Soft mint background.
- Green success icon.
- Clear confirmation heading.
- Centered content.
- Subtle celebratory transition.

Heading:

"تم تأكيد حضورك بنجاح"

Supporting message:

"شكراً لتأكيد حضورك. نتطلع إلى استقبالك في العيادة."

Display a compact appointment summary:

- Service.
- Doctor.
- Date.
- Time.

Only display information already validated by the backend.

Add secondary supporting sentence:

"يمكنك الرجوع إلى البريد الإلكتروني للاحتفاظ بتفاصيل موعدك."

Primary CTA:

"العودة للرئيسية"

Destination:

P01.

The success state should communicate that the attendance confirmation action was successfully recorded.

Do not imply that this operation changed the appointment time or booked a new appointment.

---

## SECTION 08 — INVALID OR EXPIRED TOKEN

If the backend returns:

HTTP 404

Error:

TOKEN_INVALID

Display an error state.

Heading:

"رابط تأكيد الحضور غير صالح"

Supporting description:

"قد يكون الرابط منتهي الصلاحية أو غير صحيح. يرجى مراجعة رسالة البريد الإلكتروني أو التواصل مع فريق العيادة."

Visual treatment:

- Soft neutral or light warning background.
- Clear link or alert icon.
- Calm and professional appearance.
- No appointment confirmation CTA.

Primary action:

"العودة للموقع"

Do not expose internal token information.

Do not display the invalid token.

Do not invent a token renewal endpoint.

---

## SECTION 09 — ALREADY USED TOKEN

If the backend returns:

HTTP 409

Error:

ALREADY_SUBMITTED

Display a dedicated informational state.

Heading:

"تم استخدام رابط التأكيد بالفعل"

Supporting description:

"تمت معالجة هذا الرابط سابقاً، ولا يمكن استخدامه مرة أخرى."

Use a neutral informational icon.

If the backend explicitly provides the attendance state, display that state accurately.

If it does not provide the previous action result:

- Do not assume attendance was confirmed.
- Do not claim successful confirmation.
- Explain that the link has already been processed.
- Direct the patient to the clinic through available contact channels if clarification is needed.

Primary action:

"العودة للموقع"

Do not offer another confirmation attempt using the same consumed token.

---

## SECTION 10 — NETWORK / SERVER ERROR

If the request fails because of a network or unexpected server failure:

Heading:

"تعذر إكمال الطلب حالياً"

Supporting text:

"حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى."

Primary action:

"إعادة المحاولة"

Secondary action:

"العودة للموقع"

Retry behavior:

- Keep the original token available in application memory for the current page session.
- Do not generate a new token.
- Retry the same intended operation.
- Avoid multiple simultaneous requests.
- Do not assume that a timed-out confirmation request failed.
- Reconcile the action safely before allowing repeated confirmation.

If the previous confirmation request may have succeeded but its response was not received, revalidate through the supported token workflow rather than showing an unverified success state.

---

### 6. TOKEN SECURITY & DATA HANDLING

Security is a critical requirement.

Rules:

- Token is received from the one-time email link.
- The token is sent in the POST request body.
- Never display the token in the interface.
- Never expose it in screenshots or appointment summaries.
- Avoid printing it in console logs.
- Do not store it in localStorage.
- Do not include it in analytics events.
- Avoid copying the token into unrelated application state.
- Clear transient token data when the flow completes or the page session ends where appropriate.

Do not invent the email link URL format.

The frontend should read the token according to the actual generated email-link configuration.

Do not assume a query parameter name or route structure unless defined by the implementation.

---

### 7. API INTEGRATION

Use the existing backend endpoint only.

POST /webhook/v1/public/token

Backend:

WF-09 — API Token Action.

#### Initial Preview Request

Action:

peek

Purpose:

Validate the one-time token and retrieve the appointment preview.

#### Confirmation Request

Action:

confirm

Purpose:

Record the patient's attendance confirmation.

Use the exact same validated token.

Do not use WF-08 for this email-based flow.

WF-08 belongs to the authenticated patient portal.

WF-09 is specifically the token-based public action workflow.

Supported documented outcomes:

- 404 TOKEN_INVALID.
- 409 ALREADY_SUBMITTED.
- 400 INVALID_RATING is relevant to the feedback action, not a normal attendance confirmation input.

Do not invent new backend error codes.

Use the standard backend response envelope:

success, data, error, meta.

Do not expose raw server errors to the patient.

---

### 8. UX BEHAVIOR RULES

The screen must follow these rules:

1. Token validation happens before appointment preview.
2. Appointment preview happens before confirmation.
3. Confirmation requires explicit patient interaction.
4. The confirmation request must not be duplicated.
5. Success appears only after backend confirmation.
6. Expired or invalid tokens receive a dedicated explanation.
7. Already-used links receive a separate informational state.
8. Failed requests never appear as successful confirmations.
9. No login is required.
10. No new appointment booking operation is initiated.

Avoid additional form fields.

Avoid requiring a second email address or patient password.

Keep the action focused on confirming attendance.

---

### 9. RESPONSIVE DESIGN

Desktop:
1440px.

Laptop:
1280px.

Tablet:
768px.

Mobile:
390px and 360px.

Desktop:

- Centered content container.
- Maximum width around 700px.
- Appointment details displayed in two columns.
- Large clear primary confirmation card.
- Comfortable spacing.

Tablet:

- Narrow content container.
- Maintain readable labels and values.
- Compact appointment summary.

Mobile:

- Single-column layout.
- Full-width primary CTA.
- Appointment date and time clearly visible.
- Compact header.
- Comfortable card spacing.
- No horizontal scrolling.
- Keep confirmation action visible without hiding important content.

Maintain Arabic RTL throughout.

---

### 10. ACCESSIBILITY

Ensure:

- Primary CTA has a clear accessible name.
- Loading changes are communicated to assistive technology.
- Successful confirmation uses an appropriate status announcement.
- Error states provide readable text.
- Color is not the only status indicator.
- Keyboard navigation works.
- Focus indicators remain visible.
- Text contrast is accessible.
- Buttons have comfortable touch targets.
- The page has a logical heading hierarchy.

---

### 11. FINAL DESIGN DELIVERY

Generate P08 — Confirm Attendance only.

Deliver:

1. Full desktop screen.
2. Responsive mobile version.
3. Tablet responsive behavior.
4. Simplified public header.
5. Initial token validation/loading state.
6. Valid appointment preview state.
7. Appointment information card.
8. Attendance information card.
9. Confirmation CTA state.
10. Confirmation submission loading state.
11. Successful attendance confirmation state.
12. Invalid/expired token state.
13. Already-used token state.
14. Network/server error state.
15. Retry behavior.
16. Complete Arabic UI copy.

Use the established:
- Cairo typography.
- Medical Teal.
- Medical Blue.
- Soft Mint.
- Clean white cards.
- Comfortable spacing.
- Consistent healthcare component styling.

Do not create a login form.

Do not create a feedback form.

Do not invent email link structures.

Do not generate P09.

NEXT SCREEN:

**P09 — PATIENT FEEDBACK**

P09 is a separate one-time token-based experience accessed after the patient's visit through the feedback request email.

It must use the feedback action of WF-09 independently from attendance confirmation.

Stop after completing P08 and wait for the user's instruction.