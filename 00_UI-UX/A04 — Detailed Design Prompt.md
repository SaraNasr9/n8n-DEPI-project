# A04 — FEEDBACK MANAGEMENT
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare SaaS Dashboard UI/UX Designer, Data Visualization Specialist, and Product Designer.

Design a professional, modern, production-quality patient feedback management interface for a healthcare clinic administrative system.

Screen ID: A04  
Screen Name: Feedback Management  
Screen Number: 13 / 14  
Phase: 05 — Staff / Admin Application

Previous Screen:
A03 — Staff Tasks Management

Main Dashboard:
A01 — Admin Dashboard

Next Screen:
A05 — Clinic Catalog Management

This screen allows authorized clinic staff and managers to review patient feedback and understand the overall patient experience.

The interface must support:
- Feedback overview.
- Rating summaries.
- Rating distribution.
- Feedback related to medical services.
- Written patient comments.
- Feedback filtering based on supported API parameters.

IMPORTANT:
- Design A04 only.
- Do not generate A05.
- Reuse the approved administrative dashboard shell.
- Maintain the established Design System.
- Use Cairo as the mandatory font.
- Use Arabic RTL as the default.
- Do not invent ratings, comments, or patient information.
- Do not introduce unsupported feedback management operations.

---

### 2. SCREEN OBJECTIVE

Create a centralized feedback management workspace.

Clinic managers and authorized staff should be able to:

1. Review patient feedback records.
2. Understand the overall rating.
3. Review the distribution of ratings.
4. Compare feedback across medical services when data is available.
5. Read patient comments.
6. Identify low-rating feedback when the backend identifies it.
7. Filter feedback by a supported time period.

The main objective is:

**Help the clinic understand patient experience through actual feedback data.**

Prioritize:
- Accurate data presentation.
- Clear rating visualization.
- Readable patient comments.
- Meaningful grouping.
- Simple time filtering.
- Calm and professional visual presentation.

Avoid turning this interface into a generic business analytics dashboard.

---

### 3. BACKEND BUSINESS CONTEXT

The current system has two relevant workflows.

#### WF-11 — API Admin

Endpoint:

POST /webhook/v1/admin

Supported operation:

`feedback {days?}`

Purpose:
Retrieve administrative feedback information.

All displayed records must come from the actual response of this operation.

The exact response schema is not specified in the documentation.

Therefore:
- Do not invent response property names.
- Do not assume an exact feedback record structure.
- Do not assume patient names are available.
- Do not assume every feedback record has a comment.
- Do not invent additional filters.

#### WF-23 — Weekly Feedback Summary

This workflow generates a weekly feedback report.

The report includes aggregated information such as:

- Number of responses.
- Average rating.
- Rating distribution.
- Feedback per service.
- Low-rating comments.
- Appointment counts.

The report is sent to the clinic manager by email every Sunday at 09:00 Africa/Cairo.

IMPORTANT:

WF-23 is a scheduled email-report workflow, not a documented direct frontend dashboard endpoint.

Do not call WF-23 directly from the browser.

Do not assume that every weekly report field is returned by WF-11.

Use WF-11 as the frontend data source, and display only the metrics and records it actually provides.

---

### 4. GLOBAL DESIGN SYSTEM

Maintain the approved design system from A01–A03.

#### Typography

Mandatory font:

Cairo.

Use:
- Cairo Bold for main headings and prominent ratings.
- Cairo SemiBold for section titles.
- Cairo Medium for chart labels and feedback headings.
- Cairo Regular for descriptions and comments.

Typography scale:

- Main Heading: 30–34px.
- Section Heading: 22–24px.
- Card Heading: 18–20px.
- Rating Value: 32–40px.
- Body: 14–16px.
- Supporting Text: 13–14px.
- Caption: 12px.

Maintain clear Arabic typography and comfortable line heights.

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

#### Data Visualization Color Rules

- Use Medical Teal as the primary chart accent.
- Use Medical Blue for secondary information.
- Use neutral gray for unavailable or unselected information.
- Use semantic warning colors only when the data genuinely represents attention-required feedback.
- Avoid excessive red or green chart segments.
- Do not introduce random colors for individual rating values.

Maintain sufficient contrast.

#### Layout

Desktop: 1440px.

Laptop: 1280px.

Tablet: 768px.

Mobile: 390px and 360px.

Sidebar: 250–270px.

Main content padding:
- Desktop: 32px.
- Tablet: 24px.
- Mobile: 16–20px.

Card radius: 12–16px.

Use the approved spacing scale.

---

### 5. GLOBAL ADMIN APPLICATION SHELL

Reuse the established administrative application layout.

#### RIGHT-SIDE SIDEBAR

Navigation:

1. لوحة التحكم → A01.
2. المواعيد → A02.
3. مهام الموظفين → A03.
4. تقييمات المرضى → A04.
5. إدارة العيادة → A05.

Highlight:

"تقييمات المرضى"

Use the same:
- Sidebar dimensions.
- Icon style.
- Active navigation state.
- Typography.
- Hover behavior.
- Mobile navigation drawer.

#### TOPBAR

Reuse:
- Sidebar toggle.
- Breadcrumb.
- Staff profile.
- Logout menu.

Suggested breadcrumb:

"لوحة التحكم / تقييمات المرضى"

Do not create a new application layout.

---

### 6. SECTION 01 — PAGE HEADER

Create a professional page heading.

Main title:

"تقييمات المرضى"

Supporting description:

"راجع آراء المرضى وتعرف على مستوى رضاهم عن الخدمات الطبية المقدمة."

Optional contextual label:

"تحليل تجربة المرضى"

Provide a compact data-period indicator when the selected reporting period is available.

Keep the header simple.

Do not include artificial notification badges.

---

### 7. SECTION 02 — FEEDBACK PERIOD FILTER

Create a clear filter toolbar.

Section label:

"الفترة الزمنية"

Use a dropdown or segmented control.

Suggested display options:

- آخر 7 أيام.
- آخر 30 يوماً.
- آخر 90 يوماً.
- كل الفترة، إذا كان مدعوماً.

IMPORTANT:

The documented backend accepts an optional `days` parameter.

The exact permitted values and the meaning of omitting days must be verified against the existing SQL contract.

The UI may present period options only when those values are supported.

Do not invent a separate startDate/endDate API.

#### FILTER BEHAVIOR

When staff selects a period:

1. Update the selected filter.
2. Trigger a loading state.
3. Send the corresponding supported `days` value to WF-11.
4. Retrieve the updated feedback data.
5. Refresh the summary cards and records.
6. Preserve the selected period in the interface.

Reset action:

"إعادة تعيين"

Use a simple, compact toolbar.

Desktop:
Display the filter near the page header.

Mobile:
Use a full-width dropdown.

Display the selected period clearly so staff know which data they are reviewing.

---

### 8. SECTION 03 — FEEDBACK OVERVIEW CARDS

Section heading:

"نظرة عامة على التقييمات"

Create a responsive set of summary cards.

#### CARD 01 — AVERAGE RATING

Label:

"متوسط التقييم"

Display the actual average rating when available.

Use:
- Prominent numerical value.
- Appropriate star visualization.
- Supporting text identifying the reporting period.

Do not hardcode a rating.

Do not invent a rating scale or maximum value.

The star visualization must use the actual scale defined by the backend.

#### CARD 02 — TOTAL RESPONSES

Label:

"عدد التقييمات"

Display the actual number of feedback responses.

Use a compact message icon.

#### CARD 03 — RATING BREAKDOWN

Label:

"توزيع التقييمات"

Display a summary of the actual distribution when available.

Use small visual bars or a compact distribution indicator.

Do not invent rating counts.

#### CARD 04 — FEEDBACK BY SERVICE

Label:

"تقييمات الخدمات"

Display the number of evaluated services or relevant service-level information only when returned.

Do not invent service counts or rankings.

#### IMPORTANT DATA RULES

- Display only metrics supplied by the API.
- Do not assume a fixed response schema.
- Do not calculate a rating average from incomplete records.
- Do not display fabricated patient counts.
- Do not show percentages without a reliable denominator.
- Omit unavailable summary cards.
- Use appropriate empty states.

Visual layout:

Desktop:
Four cards in one row where practical.

Tablet:
Two cards per row.

Mobile:
Two-column or stacked cards.

Maintain consistent card heights.

---

### 9. SECTION 04 — RATING DISTRIBUTION

Section title:

"توزيع التقييمات"

Supporting description:

"تعرف على توزيع آراء المرضى من خلال التقييمات المسجلة."

Create a clear data visualization.

Recommended visual:

Horizontal rating distribution bars.

Each row contains:

- Rating label according to actual backend scale.
- Star icon or equivalent rating indicator.
- Number of responses.
- Percentage only if correctly available or derivable from complete distribution data.

Example visual structure:

Rating Level | Responses | Distribution

Do not hardcode:
- Five-star count.
- Four-star count.
- Three-star count.
- Two-star count.
- One-star count.

The example structure is conceptual only.

Requirements:

- Use actual returned values.
- Include a clear scale label.
- Use consistent bar sizes.
- Avoid unnecessary chart decorations.
- Ensure readable labels in Arabic RTL.

If the actual distribution is unavailable:

Display a compact neutral message:

"تفاصيل توزيع التقييمات غير متاحة حالياً."

Do not generate artificial chart data.

---

### 10. SECTION 05 — FEEDBACK BY SERVICE

Section heading:

"التقييمات حسب الخدمة"

Supporting text:

"قارن تقييمات الخدمات المختلفة عند توفر بيانات كافية."

Create a comparison component.

Recommended visualization:

- Horizontal bar chart.
- Compact comparison table.
- Service cards with actual aggregated ratings.

Each service entry may contain:

- Medical service name.
- Number of responses.
- Average rating.
- Other supported summary information.

Use actual service-level aggregation.

Do not invent:

- Service names.
- Average values.
- Response counts.
- Service rankings.
- Performance percentages.

Do not label a service as the best or worst based only on insufficient data.

Display a meaningful empty state when no service-level data is available.

---

### 11. SECTION 06 — PATIENT COMMENTS

Section heading:

"آراء وملاحظات المرضى"

Supporting description:

"استعرض التعليقات التي شاركها المرضى بعد زياراتهم."

Display written feedback in a structured list.

Each feedback card should contain only available information.

Potential fields:

- Rating.
- Patient comment.
- Related medical service.
- Doctor, if available and relevant.
- Feedback date, if available.

Do not expose:
- Email addresses.
- Internal patient IDs.
- Session identifiers.
- Token values.
- Sensitive medical information not required for the review interface.

#### FEEDBACK CARD DESIGN

Card header:

- Rating visualization.
- Date when available.
- Service label when available.

Card body:

- Full patient comment.
- Readable line wrapping.
- Appropriate spacing.

Avoid truncating essential comments.

For long comments, use a clearly labeled expandable area.

#### EMPTY COMMENTS

Some feedback submissions may contain a rating without a comment.

When the comment is absent:

Display:

"لم تتم إضافة تعليق."

Do not invent a comment.

#### PRIVACY RULE

Only display patient identifiers and personal information if the actual feedback response provides them and the clinic's access policy permits their use.

The existing weekly email summary is aggregated and explicitly excludes patient names and email addresses.

Do not assume that weekly aggregate data includes identifiable patient records.

---

### 12. SECTION 07 — LOW-RATING FEEDBACK

Section heading:

"تقييمات تحتاج إلى اهتمام"

Supporting description:

"راجع التقييمات المنخفضة والملاحظات التي قد تساعد على تحسين تجربة المرضى."

The backend weekly summary includes low-rating comments.

Display this section only when the relevant feedback data is available.

Recommended content:

- Rating.
- Patient comment.
- Related service when available.
- Feedback date when available.

Visual treatment:

- Soft warning or neutral accent.
- Clear card hierarchy.
- No aggressive red panels.
- Keep the text readable.

IMPORTANT:

The actual threshold that defines a low rating is not specified in the workflow documentation.

Therefore:
- Do not invent a low-rating threshold.
- Use backend-classified low-rating entries when provided.
- If backend classification is unavailable, only show the label after the clinic's rating policy is explicitly configured.
- Do not silently assume that ratings of 1 or 2 are low.

Do not add:
- Assign staff.
- Reply to review.
- Resolve feedback.
- Delete feedback.
- Add internal notes.

These functions are not documented in the current backend.

---

### 13. SECTION 08 — FEEDBACK RECORDS FILTERING

If the API provides a collection of feedback records, provide simple filtering where appropriate.

Possible frontend-only filters:

- Rating level.
- Service name.

Only provide these if the required values exist in the loaded records.

Search:

"ابحث في التعليقات..."

Search can filter already-loaded comments on the frontend.

Do not invent backend search parameters.

Do not claim that a filter is server-side unless the API supports it.

If there are no matching results:

"لا توجد تقييمات تطابق البحث."

Provide:

"إعادة تعيين الفلاتر"

Do not invent pagination metadata.

Optional client-side pagination is acceptable only when the dataset is completely loaded and manageable.

---

### 14. SECTION 09 — EMPTY STATES

Prepare clear empty states.

#### NO FEEDBACK RESPONSES

Heading:

"لا توجد تقييمات حتى الآن"

Supporting description:

"ستظهر تقييمات المرضى هنا بعد إرسالهم لملاحظاتهم حول الزيارات."

Use a subtle neutral illustration.

#### NO SERVICE DISTRIBUTION

Heading:

"بيانات الخدمات غير متاحة"

Supporting text:

"لا تتوفر حالياً بيانات كافية لعرض مقارنة الخدمات."

#### NO WRITTEN COMMENTS

Heading:

"لا توجد تعليقات مكتوبة"

Supporting description:

"لم يضف المرضى تعليقات على التقييمات المعروضة."

#### NO LOW-RATING COMMENTS

Heading:

"لا توجد ملاحظات منخفضة التقييم للعرض"

Only display this message when the backend provides enough information to establish the empty condition.

Do not infer that no problems exist simply because comments are missing.

---

### 15. SECTION 10 — LOADING AND ERROR STATES

Create reusable states.

#### DASHBOARD LOADING

- Skeleton summary cards.
- Skeleton chart.
- Skeleton comments list.
- Preserve page structure.

#### FEEDBACK LOADING

Display:

"جاري تحميل التقييمات..."

#### API ERROR

Heading:

"تعذر تحميل بيانات التقييمات"

Supporting text:

"حدث خطأ أثناء تحميل البيانات. يرجى المحاولة مرة أخرى."

Primary action:

"إعادة المحاولة"

#### PARTIAL DATA

If some feedback sections load and others do not:

- Preserve available information.
- Display a localized error within the affected section.
- Do not replace successful data with fake placeholders.

#### UNAUTHORIZED

If the backend returns HTTP 403:

Display an appropriate access-denied message.

Do not expose internal authorization details.

#### SESSION EXPIRED

Display:

"انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول مرة أخرى."

Use the existing staff authentication entry point.

---

### 16. API INTEGRATION REQUIREMENTS

Use the existing administrative API.

Endpoint:

POST /webhook/v1/admin

Backend:

WF-11 — API Admin.

Supported operation:

`feedback {days?}`

Request concept:

{
  "op": "feedback",
  "days": 7
}

The days value is illustrative and must match the verified SQL contract.

Requirements:

- Use supported day values only.
- Display the selected reporting period.
- Refresh relevant sections when the period changes.
- Use the actual response values.
- Do not assume exact response property names.
- Do not invent unsupported endpoint fields.
- Do not expose internal SQL details.
- Do not expose unauthorized patient information.

#### WEEKLY REPORT CONTEXT

WF-23 is a scheduled background workflow.

It aggregates:
- Response count.
- Average rating.
- Rating distribution.
- Feedback per service.
- Low-rating comments.
- Appointment counts.

It sends an email report to the clinic manager.

Do not call this internal workflow directly from the frontend.

Do not assume that its email report is automatically accessible as a real-time API response.

Use WF-11 for the page's interactive data retrieval.

---

### 17. VISUALIZATION REQUIREMENTS

Use clear and professional data visualization.

Recommended components:

1. Average rating card.
2. Response count card.
3. Horizontal rating distribution chart.
4. Service comparison chart.
5. Patient feedback cards.
6. Low-rating comment section.

Design principles:

- Minimize chart decoration.
- Use consistent typography.
- Avoid visual noise.
- Avoid unnecessary 3D graphics.
- Use readable Arabic labels.
- Do not show misleading percentages.
- Distinguish aggregate information from individual comments.
- Always display the reporting period.

Charts must be generated only from actual available data.

If there is insufficient data, use text-based summaries rather than empty decorative charts.

---

### 18. RESPONSIVE DESIGN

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
- Administrative topbar.
- Horizontal filter toolbar.
- Four summary cards where supported.
- Two-column visualization layout.
- Service comparison section.
- Patient comments list.
- Low-rating section.

#### LAPTOP

- Compact summary cards.
- Balanced chart widths.
- Reduced spacing.
- Maintain readable comment cards.

#### TABLET

- Collapsible sidebar.
- Two-column summary cards.
- Charts can stack vertically.
- Comment list uses full content width.

#### MOBILE

- Navigation drawer.
- Compact topbar.
- Summary cards in two columns or a stacked layout.
- Charts displayed vertically.
- Rating distribution bars remain readable.
- Service comparison converts to compact cards.
- Comments use single-column cards.
- Full-width retry buttons.
- No horizontal overflow.

Maintain Arabic RTL throughout.

Do not shrink chart labels to force desktop charts onto mobile.

---

### 19. ACCESSIBILITY

Ensure:

- All charts have meaningful textual summaries.
- Rating values are clearly labeled.
- Color is not the only method of communicating rating differences.
- Keyboard navigation works.
- Expandable comments are accessible.
- Focus states are visible.
- Text contrast remains accessible.
- Arabic comment text is readable.
- Responsive layouts remain usable at small sizes.

Do not use star color as the only representation of the numeric rating.

---

### 20. FINAL DESIGN DELIVERY

Generate A04 — Feedback Management only.

Deliver:

1. Full desktop feedback management screen.
2. Laptop responsive behavior.
3. Tablet responsive behavior.
4. Mobile responsive interface.
5. Reused administrative sidebar.
6. Reused topbar.
7. Feedback page introduction.
8. Time-period filter.
9. Average rating card when available.
10. Total responses card when available.
11. Rating distribution chart when available.
12. Feedback by service visualization when available.
13. Patient comments list.
14. Low-rating feedback section when supported.
15. Feedback loading states.
16. Empty states.
17. API error states.
18. Partial-data states.
19. Unauthorized state.
20. Complete Arabic UI copy.

Maintain the approved:
- Cairo typography.
- Medical Teal.
- Medical Blue.
- Soft Mint.
- Neutral healthcare background.
- Card components.
- Spacing scale.
- Enterprise dashboard visual language.

Do not add unsupported feedback editing or deletion.

Do not add public testimonials.

Do not invent patient ratings.

Do not generate A05.

NEXT SCREEN:

**A05 — CLINIC CATALOG MANAGEMENT**

A05 will manage the clinic's medical services and doctor records, including the available create/update operations.

Stop after completing A04 and wait for the user's instruction.