# دليل تشغيل مشروع Clinic Booking System خطوة بخطوة (بالترتيب)

هذا الدليل يشرح بالترتيب الدقيق كل خطوة لتشغيل المشروع محلياً على جهازك (Windows / PowerShell أو Bash) باستخدام **Docker Compose**، وربط كل التكاملات (قاعدة البيانات، n8n، الإيميل، Google Calendar، والـ AI Chat)، ثم التأكد من أن كل جزء يعمل بنجاح.

---

## المرحلة 0: المتطلبات الأساسية قبل البدء

تأكد من توفر الآتي على جهازك:

1. **Docker Desktop** (شغّال ومفعّل فيه `docker compose`).
   - للتحقق افتح PowerShell واكتب:
     ```powershell
     docker compose version
     ```
2. **حساب Google** (لاستخدام Google Calendar API وإيميل Gmail SMTP).
3. **مفتاح LLM API** لتشغيل مساعد الشات (الافتراضي **Gemini API** المجاني من [Google AI Studio](https://aistudio.google.com)، أو OpenAI، أو Groq).
4. **ملف المشروع** في المسار `E:\Clinic_Booking_System`.

---

## المرحلة 1: تجهيز ملف البيئة (`.env`) وتشغيل الحاويات

### 1.1 الانتقال لمجلد النشر وإنشاء `.env`
افتح PowerShell داخل مجلد المشروع ثم نفّذ:

```powershell
cd E:\Clinic_Booking_System\06_Deployment
Copy-Item .env.example .env
```

### 1.2 تعديل القيم داخل ملف `.env`
افتح الملف `06_Deployment\.env` وعدّل كل القيم التي تبدأ بـ `change-me-*`:

| المتغير | الوظيفة | القيمة المطلوبة للتشغيل المحلي |
|---|---|---|
| `SITE_ADDRESS` | عنوان الموقع في Caddy | اتركها `:8080` |
| `PUBLIC_URL` | الرابط العام للموقع | اتركها `http://localhost:8080` |
| `POSTGRES_SUPERUSER_PASSWORD` | كلمة سر مستخدم `postgres` | اكتب كلمة سر قوية عشوائية |
| `APP_OWNER_PASSWORD` | كلمة سر مالك قاعدة البيانات `clinic_owner` | اكتب كلمة سر قوية عشوائية |
| `APP_RUNTIME_PASSWORD` | كلمة سر `clinic_runtime` (ستُستخدم في n8n لاحقاً) | اكتب كلمة سر قوية عشوائية واحفظها |
| `N8N_DB_PASSWORD` | كلمة سر قاعدة بيانات `n8n_internal` | اكتب كلمة سر قوية عشوائية |
| `N8N_ENCRYPTION_KEY` | مفتاح تشفير الـ Credentials في n8n | نص عشوائي طويل (**لا تغيّره ولا تفقده أبداً بعد أول تشغيل**) |
| `STAFF_PASSWORD` | كلمة سر حساب الموظف `staff@clinic.local` | اكتب كلمة سر قوية لتسجيل الدخول للوحة الإدارة |

> **تلميح:** لتوليد نص عشوائي سريع في PowerShell:
> ```powershell
> -join ((1..24) | ForEach-Object { "{0:x2}" -f (Get-Random -Maximum 256) })
> ```

### 1.3 تشغيل Docker Compose
من داخل مجلد `06_Deployment`:

```powershell
docker compose up -d
```

### 1.4 التحقق من نجاح المرحلة 1
1. تأكد أن قاعدة البيانات جاهزة (في أول تشغيل فقط يقوم `db-init.sh` بإنشاء قواعد البيانات وتحميل الجداول والبيانات التجريبية):
   ```powershell
   docker compose logs postgres | Select-String "database ready"
   ```
2. تأكد من حالة الخدمات الثلاث (`postgres` healthy، و`n8n` و`caddy` running):
   ```powershell
   docker compose ps
   ```
3. *(اختياري)* تشغيل اختبارات قاعدة البيانات للتأكد من سلامة الجداول والدوال:
   ```powershell
   Get-Content ..\02_Database\05_database_tests.sql -Raw | docker compose exec -T postgres psql -U clinic_runtime -d clinic_app -v ON_ERROR_STOP=1
   ```
   النتيجة المتوقعة في آخر سطر: `ALL DATABASE TESTS PASSED`.

> **ملاحظة:** لو احتجت مسح قاعدة البيانات وإعادة تهيئتها من الصفر لاحقاً، استخدم `docker compose down -v` (يحذف كل البيانات) ثم `docker compose up -d`.

---

## المرحلة 2: ضبط إعدادات العيادة في قاعدة البيانات

1. افتح جلسة `psql` داخل حاوية PostgreSQL بحساب `clinic_owner`:
   ```powershell
   docker compose exec postgres psql -U clinic_owner -d clinic_app
   ```
2. نفّذ أمر التحديث التالي بعد وضع إيميلاتك الحقيقية (لاحظ أن `google_calendar_id` للتقويم الرئيسي هو نفس عنوان Gmail الخاص بك، وليس كلمة `primary`):
   ```sql
   UPDATE app.clinic SET
     staff_alert_email  = 'your-team@gmail.com',
     manager_email      = 'manager@gmail.com',
     google_calendar_id = 'your.account@gmail.com',
     public_base_url    = 'http://localhost:8080',
     allowed_origins    = ARRAY['http://localhost:8080'];
   ```
3. اخرج من `psql` بكتابة `\q` ثم Enter.

---

## المرحلة 3: تجهيز بيانات الاعتماد (Credentials) للربط الخارجي

قبل استيراد الـ Credentials في n8n، جهّز المفاتيح والبيانات التالية:

### 3.1 تجهيز بريد الإرسال (Gmail SMTP)
1. فعّل **التحقق بخطوتين (2-Step Verification)** على حساب Google.
2. ادخل إلى **Google Account → Security → App passwords** وأنشئ App Password جديد (16 حرفاً).
3. ستستخدم:
   - Host: `smtp.gmail.com`
   - Port: `465`
   - SSL/Secure: `true`
   - User: بريد Gmail الخاص بك
   - Password: كلمة مرور التطبيق (16 حرفاً)

### 3.2 تجهيز Google Calendar OAuth2
1. افتح [Google Cloud Console](https://console.cloud.google.com) وأنشئ مشروعاً جديداً.
2. من **APIs & Services → Library** ابحث عن **Google Calendar API** وفعّله (**Enable**).
3. من **OAuth consent screen**:
   - اختر **External**.
   - أضف إيميلك ضمن **Test users**.
   - أضف الصلاحية (Scope): `https://www.googleapis.com/auth/calendar`.
4. من **Credentials → Create credentials → OAuth client ID → Web application**:
   - في **Authorized redirect URI** أضف:
     `http://localhost:5678/rest/oauth2-credential/callback`
   - احفظ **Client ID** و**Client Secret**.

> **تنبيه:** طالما التطبيق في وضع *Testing* في Google Cloud، تنتهي صلاحية الـ Refresh Token كل 7 أيام تقريباً، لذلك أعد خطوة *Sign in with Google* قبل أي عرض أو تسليم بيوم.

### 3.3 تجهيز مفتاح الذكاء الاصطناعي (LLM API)
- **لـ Gemini (مجاني):** أنشئ API Key من [Google AI Studio](https://aistudio.google.com)، والـ Base URL يكون:
  `https://generativelanguage.googleapis.com/v1beta/openai/`
- **أو OpenAI:** استخدم مفتاح OpenAI والرابط `https://api.openai.com/v1`.
- **أو Groq:** استخدم مفتاح Groq والرابط `https://api.groq.com/openai/v1`.

### 3.4 تعبئة ملف الـ Credentials المحلي
1. انسخ القالب إلى ملف مؤقت (تأكد ألا ترفعه على Git أبداً):
   ```powershell
   cd E:\Clinic_Booking_System
   Copy-Item 03_n8n_Workflows\credentials\credentials.template.json creds.local.json
   ```
2. افتح `creds.local.json` واستبدل القيم التالية فقط:
   - `CHANGE_ME_RUNTIME_PASSWORD` ← نفس قيمة `APP_RUNTIME_PASSWORD` من `.env`.
   - `CHANGE_ME_SMTP_USER` ← إيميل Gmail.
   - `CHANGE_ME_SMTP_PASSWORD_OR_APP_PASSWORD` ← الـ App Password (16 حرفاً).
   - `CHANGE_ME_LLM_API_KEY` ← مفتاح Gemini (أو غير Base URL إذا كنت تستخدم OpenAI/Groq).
   - `CHANGE_ME_GOOGLE_CLIENT_ID.apps.googleusercontent.com` ← الـ Client ID من Google Cloud.
   - `CHANGE_ME_GOOGLE_CLIENT_SECRET` ← الـ Client Secret من Google Cloud.

---

## المرحلة 4: إعداد n8n واستيراد الـ Credentials والـ Workflows

### 4.1 إنشاء حساب مدير n8n (Owner)
1. افتح المتصفح على: `http://localhost:5678`
2. أنشئ حساب الـ Owner (الاسم، الإيميل، كلمة المرور).

### 4.2 استيراد الـ Credentials والـ 22 Workflow عبر CLI (الطريقة الموصى بها)
> **مهم:** الاستيراد عبر الـ CLI يحافظ على المعرفات الثابتة (`IDs`) لكل Workflow وCredential، وبالتالي تبقى كل الروابط بين الـ Workflows والـ Sub-workflows شغالة تلقائياً بدون إعادة ربط يدوي.

نفّذ الأوامر التالية من مجلد `06_Deployment`:

```powershell
cd E:\Clinic_Booking_System\06_Deployment

# 1. نسخ ملف الاعتمادات إلى داخل حاوية n8n واستيراده ثم حذفه
docker compose cp ..\creds.local.json n8n:/tmp/creds.json
docker compose exec n8n n8n import:credentials --input=/tmp/creds.json
docker compose exec n8n rm /tmp/creds.json

# 2. استيراد الـ 22 Workflow دفعة واحدة
docker compose exec n8n n8n import:workflow --separate --input=/workflows
```

*(اختياري ولكن مستحسن)* احذف الملف المؤقت `creds.local.json` من جهازك بعد الاستيراد، أو احتفظ به في مكان آمن خارج المشروع.

### 4.3 تفعيل (Publish) جميع الـ Workflows الـ 22
**في PowerShell:**
```powershell
$ids = @(
  "cbSub01Authorize","cbSub02SendEmail","cbSub03Availability","cbSub04CalendarSync","cbSub05StaffAlert","cbSub06ProposeAction",
  "cbWf01PublicInfo","cbWf02Availability","cbWf03Register","cbWf04Login","cbWf05Logout","cbWf06Me",
  "cbWf07Book","cbWf08ApptAction","cbWf09TokenAction","cbWf10Chat","cbWf11Admin",
  "cbWf20OutboxDispatcher","cbWf21Reminders","cbWf22FeedbackSender","cbWf23WeeklySummary","cbWf24ErrorHandler"
)
foreach ($id in $ids) {
  docker compose exec n8n n8n publish:workflow --id=$id
}
docker compose restart n8n
```

*(أو في Git Bash / Linux):*
```bash
for id in cbSub01Authorize cbSub02SendEmail cbSub03Availability cbSub04CalendarSync cbSub05StaffAlert cbSub06ProposeAction \
  cbWf01PublicInfo cbWf02Availability cbWf03Register cbWf04Login cbWf05Logout cbWf06Me cbWf07Book cbWf08ApptAction \
  cbWf09TokenAction cbWf10Chat cbWf11Admin cbWf20OutboxDispatcher cbWf21Reminders cbWf22FeedbackSender \
  cbWf23WeeklySummary cbWf24ErrorHandler; do
  docker compose exec n8n n8n publish:workflow --id=$id
done
docker compose restart n8n
```

### 4.4 التعديلات اليدوية الضرورية داخل محرر n8n (`http://localhost:5678`)
1. **ربط Google Calendar OAuth:**
   - افتح قائمة **Credentials** → اختر **Clinic Google Calendar**.
   - اضغط **Sign in with Google** وامنح الصلاحية لحسابك.
2. **ضبط إيميل المُرسِل في `SUB-02`:**
   - افتح Workflow **`SUB-02_Send_Email`**.
   - افتح العقدة **Send Email**.
   - غيّر حقل **From Email** من `CHANGE_ME_FROM@example.com` إلى إيميلك المطابق لحساب الـ SMTP (مثل: `Clinic <your.account@gmail.com>`).
   - اضغط **Save** ثم أعد **Publish**.
3. **مراجعة اسم الموديل في `WF-10`:**
   - افتح Workflow **`WF-10_API_Chat_Assistant`**.
   - افتح العقدة **Chat Model** وتأكد أن اسم الموديل صحيح وحسب مزودك (مثلاً اسم موديل Gemini الحالي من Google AI Studio، أو `gpt-4o-mini` لـ OpenAI).
   - *(اختياري)* راجع قائمة كلمات الطوارئ في عقدة **Urgent Check + Route**.
   - إذا عدّلت شيئاً اضغط **Save** ثم **Publish**.

---

## المرحلة 5: التحقق من أن كل جزء يعمل بنجاح

### 5.1 فحص الموقع وقاعدة البيانات
- افتح **`http://localhost:8080`** في المتصفح.
- تأكد أن الصفحة الرئيسية تعرض الخدمات والأسعار والأطباء. هذا يثبت أن المسار `Caddy → n8n (WF-01) → PostgreSQL` يعمل.

### 5.2 فحص الشات الذكي (LLM)
- اضغط زر الشات في الموقع واسأل:
  `How much is a dermatology consultation?`
- المتوقع: يجيب بأن السعر **450 EGP** من بيانات العيادة في قاعدة البيانات.
- جرّب رسالة طوارئ مثل `عندي نزيف` ← المتوقع: تظهر تعليمات الطوارئ (123) فوراً وتُسجّل مهمة `URGENT` في لوحة الموظفين.

### 5.3 فحص الحجز ومزامنة Google Calendar والإيميل
1. سجّل حساب مريض جديد (أو استخدم `patient@clinic.local` / `PatientDemo#2026`).
2. احجز موعداً من صفحة **Book** ← ستظهر حالة الموعد **Pending confirmation**.
3. انتظر دقيقة واحدة (يعمل `WF-20` كل دقيقة):
   - يظهر الموعد في **Google Calendar**.
   - تتحول حالة الموعد في صفحة **My Appointments** إلى **Confirmed**.
   - يصل إيميل تأكيد الحجز إلى بريد المريض.

### 5.4 فحص التقرير الأسبوعي والإيميل (اختياري)
- من محرر n8n، افتح **`WF-23_Weekly_Feedback_Summary`** واضغط **Execute workflow**.
- تأكد من وصول إيميل الملخص الأسبوعي إلى `manager_email`.

### 5.5 الدخول للوحة الإدارة (Admin)
- سجّل الدخول بحساب الموظف:
  - البريد: `staff@clinic.local`
  - كلمة المرور: قيمة `STAFF_PASSWORD` التي وضعتها في `.env`
- من صفحة Admin يمكنك متابعة: لوحة المؤشرات، تغيير حالة المواعيد إلى `Completed` أو `No-show`، مراجعة المهام المفتوحة والطارئة، إدارة الخدمات، ومراجعة التقييمات.

---

## المرحلة 6: تشغيل الاختبارات الآلية (اختياري)

1. **اختبار كل الـ Webhooks عبر Python:**
   ```powershell
   pip install requests
   python 05_Testing\api_test_runner.py --base http://localhost:8080/webhook/v1 --origin http://localhost:8080 --staff-email staff@clinic.local --staff-password "<STAFF_PASSWORD>"
   ```
2. **اختبار واجهة المستخدم في Chrome عبر Node.js:**
   ```powershell
   npm install puppeteer-core
   $env:SITE="http://localhost:8080"
   $env:CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
   $env:STAFF_PASSWORD="<STAFF_PASSWORD>"
   node 05_Testing\ui_smoke_test.js
   ```

---

## ملاحظة: تشغيل الواجهة بدون Docker (لو عندك n8n وPostgreSQL مثبتين محلياً)

إذا كنت تشغّل PostgreSQL وn8n مباشرة على نظامك بدون Docker:
1. نفّذ ملفات `02_Database/00` إلى `04` على PostgreSQL محلياً، وعدّل host في credential قاعدة البيانات من `postgres` إلى `localhost`.
2. استورد الـ 22 Workflow لـ n8n (على `http://localhost:5678`) وفعّلهم.
3. شغّل خادم التطوير المرفق مع الواجهة (يعمل كبديل محلي لـ Caddy على نفس الـ Origin):
   ```powershell
   cd E:\Clinic_Booking_System\04_Frontend
   $env:N8N_URL="http://localhost:5678"
   node dev-server.js
   ```
4. افتح `http://localhost:8080`.

---

## حل أشهر المشاكل المحتملة

| المشكلة | السبب المحتمل | الحل |
|---|---|---|
| الموقع يظهر `404` على `/webhook/v1/...` أو لا يصل للسيرفر | الـ Workflows غير مفعّلة (Not published) أو n8n متوقف | نفّذ خطوة التفعيل (4.3) وتأكد من `docker compose logs n8n` |
| خطأ `403 BAD_ORIGIN` | عنوان الموقع في المتصفح غير موجود في `allowed_origins` | تأكد أنك تفتح `http://localhost:8080` أو أضفه في `app.clinic.allowed_origins` |
| تسجيل الدخول ينجح ثم يعيدك لصفحة Login | فتحت الموقع بـ IP الشبكة على HTTP (الكوكيز `Secure`) | افتح دائماً عبر `http://localhost:8080` محلياً أو HTTPS على السيرفر |
| الموعد يظل `Pending confirmation` ولا يتأكد | Google Calendar غير مربوط أو `google_calendar_id` خطأ | اربط Google OAuth في n8n واضبط `google_calendar_id` ثم أعد ضبط صف `dead_letter` في `app.outbox_events` إلى `pending` |
| لا تصل أي إيميلات | خطأ في SMTP أو `From Email` | تأكد من استخدام App Password على port 465 + SSL، وتعديل `From Email` في `SUB-02`، وراجع جدول `app.notification_log` |
| الشات يرد `assistant is temporarily unavailable` | مفتاح الـ LLM أو Base URL أو اسم الموديل غير صحيح | افتح **Executions** في n8n لـ `WF-10` وافحص رسالة الخطأ في عقدة `Chat Model` |
