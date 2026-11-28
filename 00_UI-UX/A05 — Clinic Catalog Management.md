# A05 — CLINIC CATALOG MANAGEMENT
## Clinic Booking & Patient Follow-up System

### 1. DESIGN ROLE

Act as a Senior Healthcare SaaS UI/UX Designer, Enterprise Dashboard Designer, and Product Design Architect.

Design a professional, modern, production-quality clinic catalog management interface for a healthcare clinic administrative system.

Screen ID: A05  
Screen Name: Clinic Catalog Management  
Screen Number: 14 / 14  
Phase: 05 — Staff / Admin Application

Previous Screen:
A04 — Feedback Management

Main Dashboard:
A01 — Admin Dashboard

This is the final screen in the approved project screen inventory.

The interface allows authorized clinic staff to manage two main catalog entities:

1. Medical Services.
2. Clinic Doctors.

The design must provide a clear way to browse, add, and update clinic catalog information.

IMPORTANT:
- Design A05 only.
- Do not generate additional pages.
- Reuse the approved administrative dashboard shell.
- Maintain the existing global Design System.
- Use Cairo as the mandatory font.
- Support Arabic RTL as the default interface direction.
- Respect the existing backend capabilities.
- Do not invent unsupported entity fields or operations.
- Do not add delete functionality unless explicitly supported by the backend.

---

### 2. SCREEN OBJECTIVE

Create a unified administrative workspace for managing clinic catalog information.

The staff member should be able to:

- View the available medical services.
- Add a new medical service.
- Update an existing medical service.
- View the available doctors.
- Add a new doctor.
- Update an existing doctor.
- Review the available clinic catalog records.

The main objective is:

**Provide a structured, efficient interface for maintaining the medical services and doctors displayed throughout the clinic website.**

Prioritize:
- Clear catalog organization.
- Fast record discovery.
- Simple form interactions.
- Safe editing.
- Validation before submission.
- Consistent visual components.
- Clear success and error feedback.

Avoid unnecessary administrative complexity.

---

### 3. GLOBAL DESIGN SYSTEM

Maintain the approved design direction from A01–A04.

#### Typography

Mandatory font:

Cairo.

Use:

- Cairo Bold for page headings.
- Cairo SemiBold for section headings.
- Cairo Medium for navigation and form labels.
- Cairo Regular for descriptions and record details.

Typography:

- Main Heading: 30–34px.
- Section Heading: 22–24px.
- Card Heading: 18–20px.
- Body: 14–16px.
- Form Label: 14px.
- Supporting Text: 13–14px.
- Caption: 12px.

Maintain comfortable Arabic line heights.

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

Use:
- Teal for primary actions.
- Medical Blue for supporting interface elements.
- White for content cards.
- Neutral backgrounds for forms and catalog lists.
- Semantic colors for validation and operation feedback.

Avoid excessive gradients and heavy shadows.

#### Spacing and Shape

Use the approved 4px spacing scale.

Card radius: 12–16px.

Input radius: 10–12px.

Button radius: 10–12px.

Form sections must be clearly separated.

---

### 4. GLOBAL ADMIN APPLICATION SHELL

Reuse the exact administrative layout from A01–A04.

#### RIGHT-SIDE SIDEBAR

Navigation:

1. لوحة التحكم → A01.
2. المواعيد → A02.
3. مهام الموظفين → A03.
4. تقييمات المرضى → A04.
5. إدارة العيادة → A05.

Highlight:

"إدارة العيادة"

Keep:
- Same sidebar width.
- Same navigation icons.
- Same active state.
- Same typography.
- Same responsive behavior.

#### TOPBAR

Include:
- Sidebar toggle.
- Breadcrumb.
- Staff profile menu.
- Logout action.

Suggested breadcrumb:

"لوحة التحكم / إدارة العيادة"

Do not create a different administrative navigation layout.

---

### 5. SECTION 01 — PAGE HEADER

Main heading:

"إدارة العيادة"

Supporting description:

"قم بإدارة الخدمات الطبية وبيانات الأطباء المعروضة للمرضى من خلال لوحة تحكم واحدة."

Add a compact informational label:

"إدارة الخدمات والأطباء"

The page should immediately communicate that this screen manages the clinic catalog.

Do not display unnecessary operational statistics.

---

### 6. SECTION 02 — CATALOG NAVIGATION

Create a clean tab-based navigation component.

Two primary tabs:

TAB 01:

"الخدمات الطبية"

Icon:
Stethoscope.

Description:
"إدارة الخدمات التي تقدمها العيادة."

TAB 02:

"الأطباء"

Icon:
User Round.

Description:
"إدارة بيانات الأطباء المتاحين بالعيادة."

Behavior:

- Clicking الخدمات الطبية displays the services catalog.
- Clicking الأطباء displays the doctors catalog.
- Preserve the current page shell.
- Maintain the selected tab when editing a record.
- Do not navigate to unrelated pages.

The active tab should use:
- Medical Teal.
- Clear underline or soft mint background.
- Strong typography.
- Accessible active state.

On mobile, use a full-width segmented control.

The services and doctors sections must remain part of the same A05 screen.

---

### 7. SECTION 03 — SERVICES MANAGEMENT

Display this section when the user selects:

"الخدمات الطبية"

Section heading:

"الخدمات الطبية"

Supporting description:

"استعرض الخدمات المسجلة بالعيادة وأضف خدمات جديدة أو حدّث البيانات الحالية."

Primary action:

"إضافة خدمة جديدة"

Icon:
Plus.

The button opens an Add Service form.

#### SERVICES SEARCH

Add a client-side search input:

"ابحث عن خدمة..."

Search across the currently loaded service records using available text fields.

Do not invent a separate search API.

Optional display filter:

Only include a service-status filter if the catalog response provides the necessary status field.

Do not invent unsupported status values.

---

### 8. SECTION 04 — SERVICES LIST

Display services using a responsive table or card grid.

Each record may contain the following information when available:

1. Service Name.
2. Description.
3. Price.
4. Duration.
5. Preparation Instructions.
6. Active Status, if supported.

Use the actual backend record data.

Do not invent:
- Service prices.
- Duration values.
- Medical descriptions.
- Preparation instructions.
- Service categories.
- Service identifiers.

#### DESKTOP TABLE

Suggested conceptual columns:

| Column | Content |
|---|---|
| الخدمة | Service name |
| الوصف | Description |
| المدة | Duration |
| السعر | Price |
| الحالة | Actual status, if available |
| الإجراءات | Edit |

The exact visible columns must depend on the actual catalog response.

Omit unavailable optional fields.

#### MOBILE SERVICE CARDS

Use compact service cards containing:

- Service name.
- Short description.
- Price when available.
- Duration when available.
- Edit action.

Do not compress desktop tables into unreadable mobile layouts.

---

### 9. SECTION 05 — ADD SERVICE FORM

When staff clicks:

"إضافة خدمة جديدة"

Open a right-side drawer on desktop.

On mobile, use a full-screen form or full-screen drawer.

Form heading:

"إضافة خدمة جديدة"

Supporting text:

"أدخل بيانات الخدمة الطبية لإضافتها إلى قائمة خدمات العيادة."

#### FORM FIELD DESIGN

The documented public clinic data includes:

- Service information.
- Service prices.
- Service duration.
- Preparation instructions.

Use these as candidate UI fields.

The exact upsert_service payload schema must be verified in the existing SQL function before finalizing the implementation.

Design only the fields supported by that actual schema.

Potential fields when supported:

FIELD 01 — SERVICE NAME

Label:

"اسم الخدمة"

Placeholder:

"أدخل اسم الخدمة الطبية"

Required according to the backend contract.

FIELD 02 — DESCRIPTION

Label:

"وصف الخدمة"

Placeholder:

"اكتب وصفاً مختصراً للخدمة..."

Multiline input.

Include only if supported.

FIELD 03 — PRICE

Label:

"سعر الخدمة"

Placeholder:

"أدخل السعر"

Numeric input.

Include only if supported.

Display the actual configured currency.

Do not assume or hardcode an unsupported currency.

FIELD 04 — DURATION

Label:

"مدة الخدمة"

Placeholder:

"أدخل مدة الخدمة بالدقائق"

Numeric input.

Include only if supported.

FIELD 05 — PREPARATION INSTRUCTIONS

Label:

"تعليمات ما قبل الزيارة"

Placeholder:

"اكتب التعليمات التي يجب على المريض اتباعها..."

Multiline input.

Include only if supported.

FIELD 06 — ACTIVE STATUS

Label:

"حالة الخدمة"

Use an active/inactive control only if the upsert_service SQL contract supports this field.

Do not invent a status field.

#### FORM ACTIONS

Primary:

"حفظ الخدمة"

Secondary:

"إلغاء"

Behavior:

- Validate supported fields.
- Show field-level errors.
- Disable duplicate submission.
- Show loading state.
- Submit through the existing backend.
- Close the drawer after confirmed success.
- Refresh the catalog list.
- Display a success toast.

Suggested success message:

"تمت إضافة الخدمة بنجاح."

Do not clear the form when the request fails.

---

### 10. SECTION 06 — EDIT SERVICE FORM

When staff selects:

"تعديل"

Open the same service form in edit mode.

Heading:

"تعديل بيانات الخدمة"

Populate the form using the existing selected service record.

Requirements:

- Preserve current values.
- Allow editing only supported fields.
- Keep the service identifier internally.
- Never replace an existing identifier with a fabricated value.
- Do not expose internal IDs unnecessarily.

Primary CTA:

"حفظ التعديلات"

Secondary CTA:

"إلغاء"

After successful update:

- Close the form.
- Refresh the catalog data.
- Update the corresponding service record.
- Show:

"تم تحديث بيانات الخدمة بنجاح."

Do not implement Delete Service.

The documented backend lists upsert_service but does not explicitly document a delete operation.

---

### 11. SECTION 07 — DOCTORS MANAGEMENT

Display this section when the user selects:

"الأطباء"

Section heading:

"أطباء العيادة"

Supporting description:

"استعرض بيانات الأطباء المسجلين بالعيادة وأضف طبيباً جديداً أو حدّث البيانات الحالية."

Primary CTA:

"إضافة طبيب جديد"

Icon:
Plus.

Search input:

"ابحث عن طبيب..."

Use client-side search on loaded catalog records.

Do not invent server-side search parameters.

#### DOCTOR LIST

Use responsive doctor cards or a clean table.

Each doctor entry may contain supported information such as:

- Doctor name.
- Professional title.
- Medical specialty.
- Related medical services.
- Active status when supported.

Use real data returned by the catalog operation.

Do not invent:
- Doctor names.
- Medical degrees.
- Experience years.
- Professional certificates.
- Ratings.
- Number of patients.
- Profile photo URLs.
- Availability hours.

If an image URL is not available, display a neutral avatar with the doctor's initials when possible.

Do not implement image upload unless the backend explicitly supports it.

#### DESKTOP PRESENTATION

Use a structured table with conceptual columns:

| Column | Content |
|---|---|
| الطبيب | Doctor name |
| التخصص | Specialty, if available |
| المسمى المهني | Title, if available |
| الخدمات | Related services, if available |
| الحالة | Actual status, if available |
| الإجراءات | Edit |

#### MOBILE PRESENTATION

Use doctor cards with:
- Avatar.
- Doctor name.
- Available professional information.
- Edit button.

Keep the display compact and readable.

---

### 12. SECTION 08 — ADD DOCTOR FORM

When staff clicks:

"إضافة طبيب جديد"

Open a right-side drawer on desktop.

On mobile, use a full-screen form.

Form heading:

"إضافة طبيب جديد"

Supporting description:

"أدخل بيانات الطبيب لإضافته إلى قائمة أطباء العيادة."

#### FORM FIELD DESIGN

The public clinic information model provides active doctor information, while the exact doctor upsert request schema is not documented.

The following are candidate UI fields.

Confirm every field against the actual upsert_doctor SQL contract before implementation.

Potential fields when supported:

FIELD 01 — DOCTOR NAME

Label:

"اسم الطبيب"

Placeholder:

"أدخل اسم الطبيب"

FIELD 02 — SPECIALTY

Label:

"التخصص الطبي"

Placeholder:

"أدخل التخصص"

Use only if supported.

FIELD 03 — PROFESSIONAL TITLE

Label:

"المسمى المهني"

Placeholder:

"أدخل المسمى المهني"

Use only if supported.

FIELD 04 — RELATED SERVICES

Label:

"الخدمات الطبية"

Use a multi-select component only if the backend supports associating doctors with services.

Display actual available clinic services.

Do not invent service relationships.

FIELD 05 — ACTIVE STATUS

Label:

"حالة الطبيب"

Use a status switch only if the upsert_doctor contract supports it.

Do not invent this property.

FIELD 06 — OPTIONAL PROFILE IMAGE

Do not include an image upload control in the baseline design.

Only add this capability when an actual storage mechanism and doctor image field exist in the project.

#### FORM ACTIONS

Primary:

"حفظ الطبيب"

Secondary:

"إلغاء"

Behavior:

- Validate supported fields.
- Preserve values after validation errors.
- Display loading state.
- Submit through the documented upsert operation.
- Refresh the catalog after success.
- Show clear error or success feedback.

Suggested success message:

"تمت إضافة الطبيب بنجاح."

---

### 13. SECTION 09 — EDIT DOCTOR FORM

When staff selects:

"تعديل الطبيب"

Open the same form in edit mode.

Heading:

"تعديل بيانات الطبيب"

Requirements:

- Populate actual doctor values.
- Preserve the original identifier.
- Allow changes only to supported properties.
- Maintain existing doctor-to-service associations when available.
- Do not clear relationships unintentionally.
- Do not invent additional fields.

Primary button:

"حفظ التعديلات"

Secondary button:

"إلغاء"

On success:

"تم تحديث بيانات الطبيب بنجاح."

Refresh the doctors list.

Do not implement Delete Doctor because a delete operation is not documented.

---

### 14. SECTION 10 — CATALOG LOADING STATES

Define loading states for:

- Initial catalog loading.
- Services loading.
- Doctors loading.
- Saving a new service.
- Updating an existing service.
- Saving a new doctor.
- Updating an existing doctor.

Use skeleton cards or rows.

Avoid unnecessary full-page loading when only one tab is updating.

Keep the currently loaded data visible during a background refresh where appropriate.

---

### 15. SECTION 11 — EMPTY STATES

#### NO SERVICES

Heading:

"لا توجد خدمات طبية"

Supporting text:

"لم تتم إضافة أي خدمات طبية إلى قائمة العيادة حتى الآن."

Primary CTA:

"إضافة خدمة جديدة"

#### NO DOCTORS

Heading:

"لا يوجد أطباء مسجلون"

Supporting text:

"يمكنك إضافة بيانات الأطباء لعرضهم ضمن خدمات العيادة."

Primary CTA:

"إضافة طبيب جديد"

#### NO SEARCH RESULTS

Heading:

"لم يتم العثور على نتائج"

Supporting text:

"جرّب البحث باستخدام اسم مختلف."

Action:

"مسح البحث"

---

### 16. SECTION 12 — VALIDATION AND ERROR STATES

Prepare clear feedback for the catalog forms.

#### REQUIRED FIELDS

Show field-level validation based on actual SQL rules.

Do not invent required-field rules.

#### INVALID DATA

Suggested message:

"يرجى مراجعة البيانات المدخلة."

#### DUPLICATE DATA

If the backend returns a duplicate validation error:

Display a readable message indicating that the record already exists.

Do not invent a specific duplicate error code.

#### SAVE FAILURE

Heading:

"تعذر حفظ البيانات"

Supporting text:

"حدث خطأ أثناء حفظ البيانات. يرجى المحاولة مرة أخرى."

Behavior:

- Preserve entered values.
- Allow retry.
- Do not close the form automatically.

#### PERMISSION ERROR

If HTTP 403 is returned:

"ليس لديك صلاحية لتعديل بيانات العيادة."

#### INVALID OPERATION

If HTTP 400 INVALID_OP is returned:

Show a generic operation error.

Do not expose SQL errors or raw backend exceptions.

#### SESSION EXPIRED

Display an authentication expiration message.

Redirect to the existing staff login entry point.

---

### 17. API INTEGRATION REQUIREMENTS

Use the existing administrative endpoint only.

Endpoint:

POST /webhook/v1/admin

Backend:

WF-11 — API Admin.

All catalog operations are handled using the `op` field.

#### LOAD CATALOG

Request concept:

{
  "op": "catalog"
}

Purpose:

Retrieve the available clinic services and doctor records.

Use the actual response structure.

Do not invent response property names.

#### ADD / UPDATE SERVICE

Operation:

`upsert_service`

Use the exact fields supported by the existing SQL function.

The payload schema must be verified before frontend implementation.

#### ADD / UPDATE DOCTOR

Operation:

`upsert_doctor`

Use the exact fields supported by the existing SQL function.

The payload schema must be verified before frontend implementation.

#### SECURITY

- Only authorized staff can access catalog management.
- SUB-01 validates staff authorization.
- SQL performs its own role validation.
- Never trust a role supplied by the frontend.
- Do not expose catalog mutation actions to patients.
- Do not send userId as an authoritative identity field.

Use the standard response envelope:

- success.
- data.
- error.
- meta.

Do not invent endpoints.

Do not introduce a separate service API or doctor API.

---

### 18. DATA CONSISTENCY AND PUBLIC WEBSITE IMPACT

The clinic catalog is consumed by the public website.

The following screens use catalog information:

P01 — Home Page:
- Services preview.
- Doctors preview.
- FAQ-related clinic information.

P02 — Book Appointment:
- Service selection.
- Doctor selection.
- Service price.
- Service duration.
- Preparation instructions.

Important UX rules:

- After a successful catalog update, refresh the relevant catalog list.
- Do not show stale data after a successful update.
- Do not silently remove previously loaded catalog information.
- Keep the catalog data consistent with the public clinic information endpoint.
- Do not imply an immediate booking availability change unless the backend confirms it.

---

### 19. RESPONSIVE DESIGN

Design for:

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
- Standard admin topbar.
- Horizontal catalog tabs.
- Structured services and doctors tables.
- Right-side create/edit drawers.
- Comfortable form widths.

#### LAPTOP

- Compact tables.
- Consistent field widths.
- Reduced card spacing.
- Maintain form readability.

#### TABLET

- Collapsible sidebar.
- Catalog tabs remain visible.
- Tables may adapt to card layouts.
- Drawers occupy a larger portion of the viewport.

#### MOBILE

- Sidebar becomes a navigation drawer.
- Compact topbar.
- Full-width tab selector.
- Service cards replace the desktop table.
- Doctor cards replace the desktop table.
- Forms use full-screen layouts.
- Full-width primary buttons.
- Single-column fields.
- Comfortable spacing.
- No horizontal overflow.

Maintain Arabic RTL direction.

Do not shrink form inputs to force multiple desktop columns onto mobile.

---

### 20. ACCESSIBILITY

Ensure:

- All form fields have explicit labels.
- Required fields are clearly identified based on actual validation rules.
- Error messages are associated with their inputs.
- Keyboard navigation works.
- Tab switching is accessible.
- Drawers manage focus correctly.
- Buttons have comfortable touch targets.
- Focus indicators are visible.
- Color is not the only method of communicating validation.
- Arabic typography remains readable.
- Mobile controls are comfortably sized.

---

### 21. FINAL DESIGN DELIVERY

Generate A05 — Clinic Catalog Management only.

Deliver:

1. Full desktop catalog management interface.
2. Laptop responsive behavior.
3. Tablet responsive behavior.
4. Mobile responsive layout.
5. Reused administrative sidebar.
6. Reused administrative topbar.
7. Catalog page heading.
8. Services tab.
9. Doctors tab.
10. Services listing.
11. Doctors listing.
12. Add Service form.
13. Edit Service form.
14. Add Doctor form.
15. Edit Doctor form.
16. Search interactions.
17. Loading skeletons.
18. Empty states.
19. Validation states.
20. Save success states.
21. Save failure states.
22. Permission error states.
23. Complete Arabic UI copy.
24. Consistency with all previous screens.

Maintain the approved:
- Cairo typography.
- Medical Teal.
- Medical Blue.
- Soft Mint.
- Neutral medical background.
- Consistent administrative components.
- Approved spacing scale.
- Professional enterprise dashboard style.

Do not introduce Delete Service or Delete Doctor operations.

Do not invent image upload capabilities.

Do not invent doctors' working hours or clinic scheduling configuration.

Do not invent unsupported catalog fields.

THIS IS THE FINAL SCREEN IN THE APPROVED SCREEN INVENTORY.

Stop after completing A05 and wait for the user's instruction.