# P09 — PATIENT FEEDBACK
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare UI/UX Designer, Product Designer, and UX Architect.

Design a professional, modern, responsive patient feedback page for a healthcare clinic web application.

Screen ID: P09  
Screen Name: Patient Feedback  
Phase: 04 — Patient Follow-up

Previous Screen in Inventory:
P08 — Confirm Attendance

Entry Point:
A single-use feedback link delivered through an email after a completed clinic visit.

Next Screen:
No additional screen in the approved inventory.

Final Destination:
Thank You / Feedback Submitted State.

This is a standalone public feedback page.

The patient must NOT be required to log in.

IMPORTANT:
- Design P09 only.
- Do not generate other screens.
- Follow the approved Design System.
- Use Cairo as the mandatory font.
- Use Arabic RTL as the default.
- Preserve the feedback token securely.
- Do not invent unsupported feedback fields.
- Do not invent clinic ratings or patient testimonials.
- Require backend validation before displaying a successful submission state.

---

### 2. SCREEN OBJECTIVE

The purpose of this screen is to collect patient feedback after a completed clinic appointment.

The experience should be:

- Simple.
- Friendly.
- Quick.
- Professional.
- Trustworthy.
- Easy to complete on mobile.

The patient should be able to:

1. Open the feedback link from email.
2. Validate the one-time token.
3. Review the relevant visit information.
4. Select a rating.
5. Optionally write a comment.
6. Submit feedback.
7. Receive a thank-you confirmation.

Primary CTA:

"إرسال التقييم"

Secondary action:

"العودة للرئيسية"

The experience should encourage honest feedback without pressuring the patient to provide a positive rating.

---

### 3. BACKEND BUSINESS CONTEXT

The feedback experience is based on existing backend workflows.

WF-22 — Feedback Request Sender.

Purpose:
Send a feedback request email after an appointment has been marked completed by clinic staff.

Scheduling:

- Default feedback delay: 60 minutes after completion.
- Schedule execution: every 15 minutes.
- Each appointment is claimed once for feedback delivery.
- Feedback link validity: 14 days.
- One email per completed visit.

WF-09 — API Token Action.

Endpoint:

POST /webhook/v1/public/token

Supported actions:

- peek.
- confirm.
- feedback.

P09 uses:

- peek: validate the token and retrieve appointment information.
- feedback: submit the patient's rating and comment.

The feedback link is single-use.

Documented error responses:

- HTTP 404: TOKEN_INVALID.
- HTTP 409: ALREADY_SUBMITTED.
- HTTP 400: INVALID_RATING.

Do not invent additional backend operations.

---

### 4. GLOBAL DESIGN SYSTEM

Maintain the same design language as P01–P08.

#### Typography

Mandatory font: Cairo.

Use:

- Cairo Bold for page headings.
- Cairo SemiBold for section titles.
- Cairo Medium for form labels and buttons.
- Cairo Regular for descriptions.

Typography:

- Main Heading: 32–36px.
- Section Heading: 22–24px.
- Rating Heading: 20px.
- Body: 16px.
- Supporting Text: 14px.
- Caption: 12px.

Maintain readable Arabic line height.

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

#### Visual Direction

Use a clean, friendly healthcare experience.

The page should feel warmer than the appointment management dashboard while maintaining the same branding.

Use:
- Soft mint highlights.
- Clean white feedback card.
- Subtle rating interaction.
- Minimal medical illustrations.
- Comfortable whitespace.
- Clear section spacing.

Avoid:
- Excessive gradients.
- Heavy shadows.
- Large decorative graphics.
- Aggressive conversion language.
- Fake five-star testimonial sections.
- Unverified average clinic ratings.

#### Layout

Desktop: 1440px.

Tablet: 768px.

Mobile: 390px and 360px.

Maximum content width: 720px.

Main card radius: 16px.

Input radius: 12px.

Button radius: 10–12px.

Center the feedback form within a calm background.

---

### 5. PAGE STRUCTURE — EXACT SECTION ORDER

## SECTION 01 — SIMPLIFIED PUBLIC HEADER

Create a minimal public header.

Right:
- Clinic logo.
- Clinic name.

Left:
- الصفحة الرئيسية.

Requirements:
- White background.
- Subtle bottom border.
- Compact height.
- No patient profile menu.
- No login requirement.
- Arabic RTL alignment.

Navigation:

- Logo → P01 Home Page.
- الصفحة الرئيسية → P01.

Do not introduce unsupported external contact links.

---

## SECTION 02 — FEEDBACK INTRODUCTION

Create a friendly introductory section.

Small label:

"تقييم زيارتك"

Main heading:

"نود معرفة رأيك"

Supporting description:

"رأيك يساعدنا على تحسين تجربتك وتقديم خدمة أفضل لكل مريض."

Add a small friendly healthcare icon or subtle illustration.

Use a professional and welcoming appearance.

The page should communicate appreciation rather than pressure.

Avoid exaggerated statements such as:

"تقييمك سيغير حياتنا."

Keep the message natural and concise.

---

## SECTION 03 — TOKEN VALIDATION STATE

When the patient opens the feedback URL, validate the token first.

Use:

POST /webhook/v1/public/token

Action:

peek

Display a loading state:

Heading:

"جاري التحقق من رابط التقييم"

Supporting text:

"يرجى الانتظار حتى نتحقق من بيانات الزيارة."

Visual elements:

- Small loading indicator.
- Calendar or shield icon.
- Neutral background.
- No active rating form yet.

Requirements:

- Do not display appointment information before validation succeeds.
- Do not allow feedback submission before token validation.
- Do not expose the token.
- Avoid unnecessary repeated requests.

After successful validation, display the feedback form.

---

## SECTION 04 — VISIT INFORMATION CARD

Display this section only when the token is valid.

Section title:

"تفاصيل الزيارة"

Supporting text:

"هذه هي الزيارة التي نرغب في معرفة رأيك حولها."

Create a compact information card.

Display only information returned by the backend.

Possible fields:

### Medical Service

Label:

"الخدمة الطبية"

Display the actual service name.

### Doctor

Label:

"الطبيب"

Display doctor name when available.

### Appointment Date

Label:

"تاريخ الزيارة"

Display the clinic-local date.

### Appointment Reference

Label:

"رقم الزيارة"

Display only if an appropriate reference is returned.

Do not invent:
- Doctor names.
- Service names.
- Visit dates.
- Appointment references.
- Patient identifiers.

Design:
- Compact white card.
- Subtle border.
- Medical teal accent.
- Small calendar and medical icons.
- Two-column layout on desktop.
- Single-column layout on mobile.

Do not overwhelm the patient with unnecessary appointment information.

---

## SECTION 05 — RATING SECTION

This is the main interactive component.

Section heading:

"كيف كانت تجربتك معنا؟"

Supporting description:

"اختر التقييم الذي يعبر عن تجربتك خلال الزيارة."

Create an intuitive star-rating selector.

Proposed visual design:

Five large interactive stars.

Suggested visual scale:

1 Star:
"غير راضٍ جداً"

2 Stars:
"غير راضٍ"

3 Stars:
"مقبول"

4 Stars:
"راضٍ"

5 Stars:
"راضٍ جداً"

IMPORTANT IMPLEMENTATION NOTE:

The current workflow documentation identifies `rating` as an input and supports `INVALID_RATING`, but it does not explicitly document the accepted numerical range or whether the rating field is mandatory.

Use the five-star control as the proposed UI design.

The actual submitted values and validation requirements must match the existing SQL function contract.

Do not assume an unsupported rating range.

### Rating Interaction

States:

- Unselected.
- Hover.
- Selected.
- Keyboard focused.
- Disabled during submission.

Behavior:

- Clicking a star selects the corresponding rating.
- All stars up to the selected rating receive the selected appearance.
- Display the matching Arabic description.
- Allow the patient to change the rating before submission.
- Preserve the selected rating when the comment field is edited.

Visual behavior:

- Use warm, restrained star highlights.
- Avoid flashing animations.
- Provide accessible labels.
- Do not use decorative ratings elsewhere on the page.

Example selected state:

4 stars:

"راضٍ"

The interface must make it easy to understand the selected value.

---

## SECTION 06 — OPTIONAL FEEDBACK COMMENT

Section heading:

"هل ترغب في مشاركة المزيد من التفاصيل؟"

Supporting text:

"يمكنك كتابة تعليق يساعدنا على فهم تجربتك بشكل أفضل."

Create a clean multiline textarea.

Label:

"تعليقك"

Placeholder:

"اكتب ملاحظاتك أو تجربتك مع الخدمة..."

Requirements:

- Comment is optional.
- Use a comfortable text area height.
- Keep Arabic text aligned RTL.
- Allow multiline input.
- Display a subtle focus state.
- Avoid excessive form decoration.

Do not introduce unsupported additional fields such as:

- Patient satisfaction categories.
- Doctor behavior checklist.
- Clinic cleanliness survey.
- Medical outcome questions.
- Multi-page questionnaire.
- File attachments.
- Voice recordings.

The current backend documents rating and comment as the feedback inputs.

Keep the experience focused.

If a character limit is required, it must match the backend validation. Do not invent a conflicting limit.

---

## SECTION 07 — SUBMISSION GUIDANCE

Create a small reassurance message before the primary CTA.

Suggested text:

"نشكرك على تخصيص وقت لمشاركة رأيك. نقدر ملاحظاتك ونعمل على الاستفادة منها في تحسين تجربة المرضى."

Keep the message short.

Do not promise:
- A personal staff reply.
- A specific response time.
- A reward.
- A discount.
- Any unsupported follow-up action.

---

## SECTION 08 — SUBMIT FEEDBACK

Create the main action section.

Primary CTA:

"إرسال التقييم"

Secondary CTA:

"العودة للرئيسية"

Primary CTA visual:

- Teal background.
- White Cairo SemiBold label.
- Comfortable button height.
- Optional send icon.

Behavior:

1. Ensure the token was successfully validated.
2. Validate the selected rating against actual backend requirements.
3. Include the comment only when supplied.
4. Keep the original token.
5. Prevent repeated submissions.
6. Display loading state.
7. Send action = feedback.
8. Wait for backend response.
9. Show success only after successful submission.

Suggested loading text:

"جاري إرسال تقييمك..."

Disable the submit action while the request is processing.

Do not redirect immediately after clicking.

Do not show a success screen before receiving backend confirmation.

---

## SECTION 09 — FEEDBACK SUCCESS STATE

Display this state only after successful feedback submission.

Use a separate success layout.

Visual design:

- Soft mint background.
- Green check icon.
- Clean confirmation card.
- Friendly but professional appearance.
- Subtle success animation.

Main heading:

"شكراً لمشاركتنا رأيك"

Supporting message:

"تم استلام تقييمك بنجاح. نقدر وقتك وملاحظاتك."

Additional sentence:

"مساهمتك تساعدنا على تحسين تجربتك وتجربة باقي المرضى."

Primary CTA:

"العودة للرئيسية"

Destination:

P01.

Do not:
- Display the token.
- Allow editing the submitted rating through the same consumed link.
- Invent a feedback reference number.
- Promise personal follow-up.
- Display a fake clinic average rating.

The success page should communicate that the feedback was successfully recorded.

---

## SECTION 10 — INVALID OR EXPIRED TOKEN STATE

If the backend returns:

HTTP 404

Error:

TOKEN_INVALID

Display:

Heading:

"رابط التقييم غير صالح"

Supporting text:

"قد يكون الرابط منتهي الصلاحية أو غير صحيح. يرجى مراجعة رسالة البريد الإلكتروني أو التواصل مع العيادة."

Visual treatment:

- Light warning or neutral background.
- Clear alert icon.
- Short explanatory message.
- No rating form.

Primary CTA:

"العودة للرئيسية"

Do not invent a token renewal endpoint.

Do not expose technical token details.

The feedback link is documented as valid for 14 days.

Do not show a countdown unless an authoritative expiration timestamp is provided.

---

## SECTION 11 — ALREADY SUBMITTED STATE

If the backend returns:

HTTP 409

Error:

ALREADY_SUBMITTED

Display a dedicated informational state.

Heading:

"تم إرسال تقييمك بالفعل"

Supporting text:

"شكراً لمشاركتنا رأيك. تم استخدام رابط التقييم هذا سابقاً ولا يمكن إرسال تقييم آخر من خلاله."

Visual treatment:

- Soft neutral background.
- Informational icon.
- Calm tone.
- No active feedback form.

Primary CTA:

"العودة للرئيسية"

Do not allow another submission using the same single-use token.

Do not assume the rating value or comment previously submitted unless the backend explicitly returns them.

---

## SECTION 12 — INVALID RATING STATE

If the backend returns:

HTTP 400

Error:

INVALID_RATING

Display an understandable message:

"يرجى اختيار تقييم صالح قبل الإرسال."

Behavior:

- Keep the form available.
- Preserve the comment.
- Let the patient correct the rating.
- Do not clear the entire form.
- Provide accessible error feedback near the rating component.

Do not expose raw technical error details.

---

## SECTION 13 — NETWORK / SERVER ERROR STATE

If a network error or unexpected server error occurs:

Heading:

"تعذر إرسال تقييمك حالياً"

Supporting message:

"حدثت مشكلة أثناء إرسال التقييم. يرجى المحاولة مرة أخرى."

Primary CTA:

"إعادة المحاولة"

Secondary CTA:

"العودة للرئيسية"

Behavior:

- Preserve the selected rating.
- Preserve the written comment.
- Preserve the original token for the current flow.
- Prevent multiple simultaneous requests.
- Retry the same logical feedback action safely.
- Reconcile the token state when the previous request outcome is uncertain.

IMPORTANT:

The token is single-use.

If a submission may have succeeded but the browser did not receive the response, do not automatically assume that the feedback failed.

Validate the latest token state before offering another submission.

Do not generate a new token.

---

### 6. API INTEGRATION REQUIREMENTS

Use the existing backend endpoint only.

Endpoint:

POST /webhook/v1/public/token

Backend:
WF-09 — API Token Action.

#### INITIAL TOKEN VALIDATION

Request:

{
  "token": "original-email-token",
  "action": "peek"
}

Purpose:
Validate the feedback link and retrieve available appointment information.

#### FEEDBACK SUBMISSION

Request:

{
  "token": "original-email-token",
  "action": "feedback",
  "rating": 5,
  "comment": "اختياري"
}

The example rating value is illustrative only.

Use the actual rating values accepted by the existing SQL validation.

Requirements:

- Use the exact original token.
- Never expose it to the user.
- Never submit using an invented token.
- Do not call the attendance confirmation action.
- Do not create a separate feedback API.
- Respect the standard response envelope.
- Handle INVALID_RATING.
- Handle TOKEN_INVALID.
- Handle ALREADY_SUBMITTED.

Do not introduce undocumented endpoints.

---

### 7. SECURITY & TOKEN HANDLING

The feedback link is a one-time token-based link.

Rules:

- Validate the token before displaying feedback information.
- Keep the token out of the UI.
- Do not store it in localStorage.
- Do not include it in analytics.
- Do not log it to the browser console.
- Do not expose it in error messages.
- Do not copy it to unrelated state.
- Clear transient token data when the flow completes or the page session ends where appropriate.

The patient does not need to authenticate.

Do not create login or registration prompts.

---

### 8. RESPONSIVE DESIGN

Desktop:
1440px.

Laptop:
1280px.

Tablet:
768px.

Mobile:
390px and 360px.

Desktop:
- Centered feedback form.
- Main container around 680–720px.
- Compact visit information card.
- Large accessible star-rating control.
- Spacious textarea.
- Prominent submit CTA.

Tablet:
- Responsive centered card.
- Comfortable form width.
- Rating stars remain clearly clickable.

Mobile:
- Single-column layout.
- Full-width CTA.
- Large star targets with sufficient spacing.
- Comfortable textarea.
- Compact appointment summary.
- Minimal header.
- No horizontal scrolling.
- Proper Arabic RTL alignment.

Make the experience convenient for patients opening the link directly from a mobile email application.

---

### 9. ACCESSIBILITY

Ensure:

- Star rating is keyboard accessible.
- Each star has a meaningful accessible label.
- Selected rating is communicated through