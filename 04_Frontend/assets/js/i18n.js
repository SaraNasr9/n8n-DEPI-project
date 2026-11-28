// ---------------------------------------------------------------------------
// i18n.js — Bilingual Arabic (RTL, default) & English (LTR) dictionary & helpers
// ---------------------------------------------------------------------------
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cb_lang';
  const CLINIC_TZ = 'Africa/Cairo';

  const DICT = {
    ar: {
      // Brand & Roles
      'brand.defaultName': 'عيادة الرعاية المتكاملة',
      'brand.subtitle': 'مركز الرعاية الطبية والمتابعة المستمرة',
      'brand.adminLabel': 'لوحة الإدارة',
      'role.visitor': 'زائر',
      'role.patient': 'مريض',
      'role.staff': 'موظف العيادة',

      // Navigation
      'nav.home': 'الرئيسية',
      'nav.homeFull': 'الصفحة الرئيسية',
      'nav.services': 'خدماتنا',
      'nav.howItWorks': 'رحلة الحجز',
      'nav.doctors': 'الأطباء',
      'nav.faq': 'الأسئلة الشائعة',
      'nav.book': 'احجز موعدك',
      'nav.bookShort': 'حجز موعد',
      'nav.myAppointments': 'مواعيدي',
      'nav.myProfile': 'بياناتي الشخصية',
      'nav.confirmLink': 'تأكيد الحضور',
      'nav.feedbackLink': 'تقييم الزيارة',
      'nav.adminPortal': 'لوحة الإدارة',
      'nav.login': 'تسجيل الدخول',
      'nav.logout': 'تسجيل الخروج',
      'nav.openMenu': 'فتح القائمة',
      'nav.closeMenu': 'إغلاق القائمة',
      'nav.skipToMain': 'الانتقال إلى المحتوى الرئيسي',
      'nav.langSwitchAria': 'تبديل اللغة إلى الإنجليزية',
      'nav.langLabel': 'EN',
      'nav.mainAria': 'التنقل الرئيسي',

      // Admin Navigation (A01 §6)
      'admin.nav.dashboard': 'لوحة التحكم',
      'admin.nav.appointments': 'المواعيد',
      'admin.nav.tasks': 'مهام الموظفين',
      'admin.nav.feedback': 'تقييمات المرضى',
      'admin.nav.catalog': 'إدارة العيادة',
      'admin.breadcrumbRoot': 'لوحة التحكم',
      'admin.todayLabel': 'اليوم',
      'admin.backToSite': 'العودة للموقع العام',
      'admin.sidebarAria': 'قائمة لوحة الإدارة',

      // Appointment Statuses
      'status.pending_calendar_sync': 'قيد مزامنة التقويم',
      'status.confirmed': 'مؤكد',
      'status.calendar_sync_failed': 'يحتاج إلى مراجعة',
      'status.completed': 'مكتمل',
      'status.cancelled': 'ملغي',
      'status.no_show': 'لم يتم الحضور',
      'status.unknown': 'حالة الموعد غير متاحة',
      'status.patientConfirmed': 'تم تأكيد الحضور',

      // Task Kinds (A03)
      'task.urgent_message': 'رسالة عاجلة',
      'task.handover': 'تحويل لموظف',
      'task.calendar_sync_failure': 'فشل مزامنة التقويم',
      'task.calendar_sync_failed': 'فشل مزامنة التقويم',
      'task.no_response': 'عدم تأكيد الحضور',

      // 17 Standard UI States
      'state.loading.title': 'جاري التحميل...',
      'state.loading.desc': 'يرجى الانتظار لحظات بينما نجهّز البيانات.',
      'state.empty.title': 'لا توجد بيانات للعرض',
      'state.empty.desc': 'لا توجد سجلات متاحة حالياً.',
      'state.noSlots.title': 'لا توجد أوقات متاحة',
      'state.noSlots.desc': 'جرّب اختيار يوم آخر أو طبيب آخر.',
      'state.invalidForm.title': 'يرجى مراجعة الحقول المدخلة',
      'state.network.title': 'تعذر الاتصال بالخادم',
      'state.network.desc': 'تحقق من اتصال الإنترنت ثم أعد المحاولة.',
      'state.unauthorized.title': 'غير مصرح بالوصول',
      'state.unauthorized.desc': 'ليس لديك صلاحية لعرض هذه الصفحة.',
      'state.sessionExpired.title': 'انتهت جلسة تسجيل الدخول',
      'state.sessionExpired.desc': 'يرجى تسجيل الدخول مرة أخرى للمتابعة.',
      'state.tokenInvalid.title': 'الرابط غير صالح أو منتهي الصلاحية',
      'state.tokenInvalid.desc': 'يرجى مراجعة البريد الإلكتروني أو التواصل مع العيادة.',
      'state.alreadySubmitted.title': 'تمت معالجة هذا الطلب بالفعل',
      'state.alreadySubmitted.desc': 'تم استخدام هذا الرابط سابقاً ولا يمكن إعادة إرساله.',
      'state.conflict.title': 'هذا الموعد لم يعد متاحاً',
      'state.conflict.desc': 'يرجى اختيار وقت آخر من المواعيد المتاحة.',
      'state.unavailable.title': 'الموعد غير متاح',
      'state.pendingSync.title': 'طلب الحجز قيد المزامنة',
      'state.pendingSync.desc': 'استلمنا طلبك بنجاح، ويجري حالياً مزامنة الموعد مع تقويم العيادة.',
      'state.success.title': 'تمت العملية بنجاح',
      'state.failed.title': 'تعذر إكمال العملية',
      'state.forbidden.title': 'صلاحيات غير كافية',
      'state.forbidden.desc': 'هذا الحساب لا يملك صلاحية الوصول إلى هذه الصفحة.',
      'state.forbidden.portalCta': 'الانتقال إلى مواعيدي',

      // Backend & Client Error Codes (02_functions.sql + dev-server.js + api.js)
      'err.GENERIC': 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.',
      'err.NETWORK': 'تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت.',
      'err.BAD_RESPONSE': 'حدث خطأ غير متوقع في استجابة الخادم.',
      'err.N8N_UNREACHABLE': 'خدمة النظام غير متاحة حالياً. حاول بعد قليل.',
      'err.BAD_ORIGIN': 'مصدر الطلب غير مسموح به.',
      'err.NOT_AUTHENTICATED': 'يرجى تسجيل الدخول للمتابعة.',
      'err.SESSION_EXPIRED': 'انتهت جلسة تسجيل الدخول. يرجى تسجيل الدخول مجدداً.',
      'err.ACCOUNT_DISABLED': 'تم تعطيل هذا الحساب. يرجى التواصل مع العيادة.',
      'err.FORBIDDEN': 'ليس لديك صلاحية لتنفيذ هذا الإجراء.',
      'err.INVALID_EMAIL': 'يرجى إدخال بريد إلكتروني صحيح.',
      'err.INVALID_PASSWORD': 'يجب أن تكون كلمة المرور من 8 إلى 72 حرفاً.',
      'err.INVALID_NAME': 'يرجى إدخال الاسم بشكل صحيح.',
      'err.INVALID_PHONE': 'يرجى إدخال رقم هاتف صحيح.',
      'err.CONSENT_REQUIRED': 'يرجى الموافقة على إشعار الخصوصية للمتابعة.',
      'err.EMAIL_TAKEN': 'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول.',
      'err.INVALID_CREDENTIALS': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      'err.TOO_MANY_ATTEMPTS': 'تم تجاوز عدد المحاولات المسموح به. يرجى المحاولة بعد 15 دقيقة.',
      'err.INVALID_FIELDS': 'يرجى التحقق من استكمال جميع الحقول المطلوبة بشكل صحيح.',
      'err.INVALID_SERVICE': 'الخدمة المحددة غير صالحة أو غير متاحة.',
      'err.INVALID_DOCTOR': 'الطبيب المحدد غير موجود أو غير متاح.',
      'err.DOCTOR_SERVICE_MISMATCH': 'الطبيب المحدد غير متاح لتقديم هذه الخدمة.',
      'err.INVALID_DATE': 'التاريخ أو الوقت المحدد غير صالح.',
      'err.DATE_IN_PAST': 'لا يمكن حجز موعد في تاريخ أو وقت سابق.',
      'err.TOO_SOON': 'الموعد قريب جداً ولا يمكن حجزه حالياً.',
      'err.TOO_SOON_N': 'يجب الحجز قبل الموعد بـ {n} دقيقة على الأقل.',
      'err.TOO_FAR': 'الموعد خارج الفترة الزمنية المتاحة للحجز.',
      'err.TOO_FAR_N': 'الحجز متاح حتى {n} يوماً مقدماً فقط.',
      'err.OUTSIDE_WORKING_HOURS': 'الموعد المختار خارج ساعات عمل الطبيب أو العيادة.',
      'err.BLOCKED_PERIOD': 'العيادة أو الطبيب غير متاح خلال هذه الفترة.',
      'err.SLOT_UNAVAILABLE': 'عذراً، هذا الموعد لم يعد متاحاً. يرجى اختيار موعد آخر.',
      'err.IDEMPOTENCY_KEY_REQUIRED': 'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.',
      'err.IDEMPOTENCY_CONFLICT': 'تم استخدام مفتاح الطلب السابق ببيانات مختلفة. يرجى المحاولة مجدداً.',
      'err.INVALID_ACTION': 'الإجراء المطلوب غير صالح.',
      'err.NOT_FOUND': 'السجل المطلوب غير موجود.',
      'err.INVALID_STATE': 'لا يمكن تنفيذ هذا الإجراء في حالة الموعد الحالية.',
      'err.CHANGE_CUTOFF': 'تعذر تعديل أو إلغاء الموعد بسبب اقتراب وقت الزيارة. يرجى الاتصال بالعيادة.',
      'err.CHANGE_CUTOFF_N': 'يُسمح بالتعديل أو الإلغاء قبل الموعد بـ {n} دقيقة على الأقل. يرجى الاتصال بالعيادة.',
      'err.TOKEN_INVALID': 'الرابط غير صالح أو منتهي الصلاحية.',
      'err.ALREADY_SUBMITTED': 'تمت معالجة هذا الرابط مسبقاً.',
      'err.INVALID_RATING': 'يرجى اختيار تقييم من 1 إلى 5 قبل الإرسال.',
      'err.COMMENT_TOO_LONG': 'الحد الأقصى للتعليق هو 1000 حرف.',
      'err.NO_PENDING_ACTION': 'لا يوجد إجراء معلق بانتظار التأكيد.',
      'err.ACTION_EXPIRED': 'انتهت صلاحية هذا الطلب. يرجى إعادة المحاولة في المحادثة.',
      'err.NO_SESSION': 'تعذر العثور على جلسة المحادثة.',
      'err.INVALID_OP': 'العملية المطلوبة غير مدعومة.',
      'err.INVALID_STATUS': 'الحالة المحددة غير صالحة.',
      'err.DUPLICATE_NAME': 'توجد خدمة مسجلة بهذا الاسم بالفعل.',

      // Success Meta Codes
      'success.PENDING_CALENDAR_SYNC': 'تم استلام الحجز وهو قيد مزامنة التقويم.',
      'success.CONFIRMED': 'تم تأكيد الموعد بنجاح.',
      'success.CANCELLED': 'تم إلغاء الموعد بنجاح.',
      'success.RESCHEDULED': 'تم تعديل الموعد بنجاح.',
      'success.REGISTERED': 'تم إنشاء الحساب بنجاح.',
      'success.LOGGED_IN': 'تم تسجيل الدخول بنجاح.',
      'success.LOGGED_OUT': 'تم تسجيل الخروج.',
      'success.FEEDBACK_SAVED': 'شكراً لك! تم حفظ تقييمك بنجاح.',
      'success.ACTION_DISCARDED': 'تم إلغاء الإجراء المقترح.',

      // Common Actions
      'action.retry': 'إعادة المحاولة',
      'action.close': 'إغلاق',
      'action.cancel': 'إلغاء',
      'action.confirm': 'تأكيد',
      'action.reject': 'رفض',
      'action.save': 'حفظ التغييرات',
      'action.backHome': 'العودة للرئيسية',
      'action.wait': 'يرجى الانتظار...',

      // Chat Assistant
      'chat.title': 'مساعد العيادة',
      'chat.subtitle': 'مساعدة الحجز والمعلومات',
      'chat.toggle': 'مساعد العيادة',
      'chat.openAria': 'فتح مساعد العيادة',
      'chat.closeAria': 'إغلاق المحادثة',
      'chat.welcome': 'أهلاً بك. أساعدك في معلومات العيادة والأسعار وساعات العمل وحجز أو تعديل المواعيد. لا أقدّم نصائح طبية.',
      'chat.welcomeBooking': 'مرحباً، هل تحتاج إلى مساعدة في اختيار الموعد أو فهم حالة الحجز؟',
      'chat.welcomePortal': 'أهلاً بك، كيف يمكنني مساعدتك في متابعة مواعيدك؟',
      'chat.placeholder': 'اكتب استفسارك هنا...',
      'chat.send': 'إرسال',
      'chat.disclaimer': 'للمساعدة الإدارية والحجز فقط، ولا يقدّم نصائح أو تشخيصاً طبياً.',
      'chat.urgentLabel': 'تنبيه عاجل — يلزم تواصل بشري',
      'chat.handoverLabel': 'تم التحويل لفريق العيادة',
      'chat.proposalTitle': 'اقتراح يحتاج موافقتك',
      'chat.confirm': 'تأكيد',
      'chat.reject': 'رفض',
      'chat.qp.services': 'ما التخصصات والأسعار؟',
      'chat.qp.hours': 'ما ساعات العمل؟',
      'chat.qp.howBook': 'كيف أحجز موعداً؟',
      'chat.qp.pending': 'ما معنى قيد المزامنة؟',
      'chat.qp.prep': 'ما تعليمات التحضير للزيارة؟',
      'chat.qp.nextVisit': 'ما موعد زيارتي القادمة؟',
      'chat.qp.reschedule': 'كيف أغيّر موعدي؟',
      'chat.qp.confirm': 'كيف أؤكد حضوري؟',

      // Footer & Units
      'footer.summary': 'حجز مواعيد واضح ومتابعة منظمة قبل الزيارة وبعدها.',
      'footer.quickLinks': 'روابط سريعة',
      'footer.patientLinks': 'خدمات المرضى',
      'footer.contactTitle': 'التواصل والطوارئ',
      'footer.emergencyPrefix': 'للحالات الطارئة اتصل بالإسعاف:',
      'footer.disclaimer': 'هذا المساعد لا يقدّم نصائح طبية. في الحالات الطارئة اتصل على',
      'footer.securityNote': 'بوابة طبية آمنة تحمي خصوصية بياناتك.',
      'footer.copyright': 'جميع الحقوق محفوظة © {year}',
      'unit.minutes': 'دقيقة',
      'unit.currency.EGP': 'ج.م',
      'unit.currency.SAR': 'ر.س',
      'unit.currency.USD': 'دولار',

      // Page-specific additions (Arabic)
      'hero.badge': 'رعاية طبية تخصصية ومتابعة مستمرة',
      'hero.title': 'عيادة الرعاية المتكاملة',
      'hero.lead': 'منظومة صحية متكاملة تتيح لك حجز مواعيد الكشف والاستشارة ومتابعة خطتك العلاجية والتواصل مع أطبائك بكل سهولة وأمان.',
      'hero.exploreServices': 'استكشف الخدمات',
      'hero.viewMap': 'موقع العيادة على الخريطة',
      'directory.title': 'دليل صفحات النظام وبوابات المستخدمين',
      'directory.subtitle': 'روابط مباشرة لكافة صفحات وبوابات العيادة حسب الأدوار المسجلة',
      'directory.allRoles': 'جميع الحسابات',
      'directory.tokenRole': 'رابط مباشر',
      'directory.p01Desc': 'استعراض خدمات العيادة، مواعيد الأطباء، الأسئلة الشائعة والمساعد الآلي.',
      'directory.p02Desc': 'اختيار الخدمة، الطبيب، التاريخ والأوقات المتاحة مع مراجعة الحجز ومزامنته.',
      'directory.p03Desc': 'تسجيل دخول المرضى والموظفين، أو إنشاء حساب مريض جديد مع حفظ رحلة الحجز.',
      'directory.p06Desc': 'تتبع مواعيدك القادمة، تأكيد الحضور، تغيير الموعد، الإلغاء، وتحديث بياناتك.',
      'directory.p08Desc': 'تأكيد فوري لحضور موعدك عبر رابط التذكير المرسل بالبريد الإلكتروني.',
      'directory.p09Desc': 'مشاركة رأيك وملاحظاتك حول جودة الخدمة الطبية بعد انتهاء الزيارة.',
      'directory.a01Desc': 'إدارة ومتابعة طلبات المواعيد مخصصة حسب الطبيب، متابعة المهام والكتالوج.',
      'journey.title': 'رحلة حجز ومتابعة الموعد',
      'journey.subtitle': 'خطوات بسيطة وواضحة تضمن راحتك من الحجز وحتى ما بعد الزيارة',
      'journey.step1Title': 'اختر الخدمة والطبيب',
      'journey.step1Desc': 'استعرض التخصصات والخدمات المتاحة واختر طبيبك المعالج أو دع النظام يختار لك الموعد الأقرب.',
      'journey.step2Title': 'حدد اليوم والوقت المناسب',
      'journey.step2Desc': 'اطلع على الأوقات الشاغرة بدقة واحجز فترتك المفضلة بدون انتظار أو تعارض في الجداول.',
      'journey.step3Title': 'تأكيد فوري ومتابعة مستمرة',
      'journey.step3Desc': 'احصل على رسائل التذكير، أكّد حضورك برابط مباشر، وأدر مواعيدك بكل سلاسة من بوابتك الشخصية.',
      'services.title': 'الخدمات الطبية والأسعار',
      'services.subtitle': 'خدمات تشخيصية وعلاجية بأعلى معايير الجودة وشفافية الأسعار',
      'doctors.title': 'نخبة أطباء العيادة',
      'doctors.subtitle': 'فريق طبي متميز ذو خبرة واسعة في مختلف التخصصات الطبية',
      'faqs.title': 'الأسئلة الشائعة',
      'faqs.subtitle': 'إجابات وافية على أكثر الاستفسارات تكراراً حول الحجز والزيارات',
      'contact.title': 'معلومات الاتصال وسياسات العيادة',
      'contact.phoneTitle': 'الهاتف والبريد الإلكتروني',
      'contact.phoneLabel': 'الهاتف:',
      'contact.emailLabel': 'البريد الإلكتروني:',
      'contact.emergencyTitle': 'طوارئ العيادة',
      'contact.emergencyNote': 'في الحالات الطارئة العاجلة يرجى الاتصال فوراً برقم الطوارئ المعتمد:',
      'contact.policiesTitle': 'السياسات وإرشادات الحضور',
      'auth.heading': 'بوابة الحسابات والمتابعة',
      'auth.subheading': 'سجّل دخولك للوصول إلى مواعيدك وسجلك الطبي، أو أنشئ حساباً جديداً بسهولة.',
      'auth.registerTab': 'إنشاء حساب جديد',
      'auth.emailLabel': 'البريد الإلكتروني',
      'auth.passwordLabel': 'كلمة المرور',
      'auth.fullNameLabel': 'الاسم بالكامل',
      'auth.phoneLabel': 'رقم الهاتف المحمول (اختياري)',
      'auth.newPasswordLabel': 'كلمة المرور (8 أحرف أو أكثر)',
      'auth.consentText': 'أوافق على قيام العيادة بتخزين بياناتي والتواصل معي لإدارة وتأكيد مواعيدي وإرسال التذكيرات اللازمة.',
      'auth.createAccountBtn': 'إنشاء الحساب ومتابعة الحجز',
      'auth.demoTitle': 'بيانات تجريبية سريعة للفحص والاختبار (Demo Roles):',
      'auth.demoPatient': 'مريض: patient@clinic.local',
      'auth.demoStaff': 'موظف: staff@clinic.local',
      'booking.pageTitle': 'حجز موعد كشف واستشارة',
      'booking.pageSubtitle': 'حدد التخصص الطبي والطبيب المناسب لاختيار الموعد الأنسب لك في جدول العيادة.',
      'booking.stepService': 'الخدمة',
      'booking.stepDoctor': 'الطبيب',
      'booking.stepTime': 'الوقت',
      'booking.stepReview': 'المراجعة',
      'booking.selectServiceLabel': 'اختر الخدمة الطبية',
      'booking.selectDoctorLabel': 'اختر الطبيب المعالج (اختياري)',
      'booking.selectDateLabel': 'اختر تاريخ الزيارة',
      'booking.selectTimeLabel': 'الأوقات المتاحة للحجز',
      'booking.ticketBadge': 'مراجعة بيانات الحجز',
      'booking.ticketHeading': 'تأكيد تفاصيل الموعد قبل الإرسال',
      'booking.confirmBtn': 'إرسال وتأكيد الحجز',
      'booking.loginRequiredNote': 'يلزم تسجيل الدخول أو إنشاء حساب مريض لإتمام الحجز وتأكيده في سجلك الطبي.',
      'booking.serviceLabel': 'الخدمة الطبية',
      'booking.doctorLabel': 'الطبيب المعالج',
      'booking.dateLabel': 'التاريخ',
      'booking.timeLabel': 'الوقت',
      'booking.selectServicePrompt': '--- اختر الخدمة الطبية ---',
      'booking.anyDoctorOption': 'أي طبيب متاح (الموعد الأقرب)',
      'booking.chooseServiceAndDate': 'يرجى اختيار الخدمة والتاريخ لعرض الأوقات المتاحة.',
      'booking.pendingSyncTitle': 'تم استلام طلب الحجز بنجاح',
      'booking.pendingSyncNote': 'طلبك قيد المزامنة الآلية مع جدول مواعيد العيادة. يمكنك متابعة حالة الموعد وتأكيد الحضور من بوابتك الشخصية.',
      'booking.confirmedTitle': 'تم تأكيد موعدك بنجاح!',
      'booking.confirmedNote': 'تم حجز موعدك وتأكيده في جدول العيادة، وتم إرسال تفاصيل الموعد إلى بريدك الإلكتروني.',
      'patient.welcomeTitle': 'مرحباً بك، {name}',
      'patient.welcomeSubtitle': 'بوابة المريض المعتمدة لمتابعة المواعيد، تأكيد الحضور، وإدارة البيانات الشخصية.',
      'patient.newBookingBtn': '+ حجز موعد جديد',
      'patient.upcomingTitle': 'المواعيد القادمة',
      'patient.pastTitle': 'المواعيد السابقة والملغاة',
      'patient.profileTitle': 'بيانات الملف الشخصي',
      'patient.profileSubtitle': 'بيانات التواصل المعتمدة لإرسال تذكيرات المواعيد ونتائج المتابعة',
      'patient.moveTitle': 'تعديل ونقل موعد الكشف',
      'patient.saveNewTime': 'تأكيد النقل للوقت المحدد',
      'patient.actionConfirm': 'سأحضر في الموعد',
      'patient.actionMove': 'تعديل / نقل الموعد',
      'patient.actionCancel': 'إلغاء الموعد',
      'patient.cancelConfirmPrompt': 'هل أنت متأكد من رغبتك في إلغاء موعد "{name}" بتاريخ {time}؟',
      'patient.profileSaved': 'تم حفظ وتحديث بيانات الملف الشخصي بنجاح.',
      'patient.noUpcoming': 'لا توجد مواعيد قادمة مسجلة حالياً.',
      'patient.noPast': 'لا توجد مواعيد سابقة أو ملغاة.',
      'confirm.title': 'تأكيد حضور موعد الكشف',
      'confirm.subtitle': 'يرجى مراجعة تفاصيل موعدك أدناه وتأكيد حضورك لتثبيت حجزك في جدول العيادة.',
      'confirm.actionBtn': 'نعم، أؤكد حضوري في الموعد',
      'confirm.helperText': 'إذا كنت بحاجة إلى تعديل الموعد أو إلغائه، يرجى الانتقال إلى بوابة مواعيدي أو التواصل مع العيادة.',
      'confirm.alreadyConfirmed': 'تم تسجيل تأكيد حضورك مسبقاً. شكراً لك وننتظرك في الموعد!',
      'confirm.missingToken': 'رابط التأكيد غير صالح أو يفتقد رمز التحقق (Token).',
      'confirm.invalidToken': 'رابط التأكيد منتهي الصلاحية أو غير صحيح.',
      'confirm.successNote': 'تم تأكيد حضورك بنجاح. نتمنى لك دوام الصحة والعافية.',
      'feedback.title': 'كيف كانت تجربتك في العيادة؟',
      'feedback.subtitle': 'رأيك يهمنا ويساعدنا في التطوير المستمر للرعاية الطبية والخدمات المقدمة.',
      'feedback.ratePrompt': 'اختر تقييمك العام للزيارة',
      'feedback.commentLabel': 'ملاحظاتك الإضافية (اختياري)',
      'feedback.privacyNotice': 'يرجى عدم تضمين أي معلومات أو تفاصيل طبية خاصة أو تشخيصية في الملاحظات.',
      'feedback.submitBtn': 'إرسال التقييم',
      'feedback.rating1': 'سيء جداً (1/5)',
      'feedback.rating2': 'بحاجة لتحسين (2/5)',
      'feedback.rating3': 'جيد (3/5)',
      'feedback.rating4': 'جيد جداً (4/5)',
      'feedback.rating5': 'ممتاز (5/5)',
      'feedback.alreadySubmitted': 'تم استلام تقييمك لهذه الزيارة مسبقاً. شكراً جزيلاً لمشاركتنا رأيك!',
      'feedback.missingToken': 'رابط التقييم غير صالح أو يفتقد رمز التحقق.',
      'feedback.invalidToken': 'رابط التقييم منتهي الصلاحية أو غير صحيح.',
      'admin.portalSubtitle': 'بوابة الطاقم الطبي والإداري لمتابعة المواعيد حسب الطبيب، حل المهام، وإدارة الخدمات.',
      'admin.doctorFilterLabel': 'تتبع حسب الطبيب:',
      'admin.allDoctorsOption': 'جميع الأطباء (عرض شامل)',
      'admin.tasksHeading': 'قائمة المهام والطلبات العاجلة',
      'admin.serviceFormHeading': 'إضافة أو تعديل خدمة طبية',
      'admin.serviceNameLabel': 'اسم الخدمة',
      'admin.servicePriceLabel': 'السعر (بالجنيه المصري)',
      'admin.serviceDurationLabel': 'المدة المقدرة (بالدقائق)',
      'admin.serviceDescLabel': 'وصف موجز للخدمة',
      'admin.serviceActiveLabel': 'الخدمة نشطة ومتاحة للحجز من قبل المرضى',
      'admin.kpiToday': 'مواعيد اليوم',
      'admin.kpiUnconfirmed': 'مواعيد غير مؤكدة',
      'admin.kpiPendingSync': 'قيد مزامنة التقويم',
      'admin.kpiSyncFailed': 'فشل مزامنة التقويم',
      'admin.kpiOpenTasks': 'مهام الموظفين المفتوحة',
      'admin.kpiUrgentTasks': 'مهام عاجلة تتطلب تدخلاً',
      'admin.kpiCancelled7d': 'إلغاءات (آخر 7 أيام)',
      'admin.kpiNoShows30d': 'عدم حضور (آخر 30 يوماً)',
      'admin.kpiRating': 'متوسط التقييم (30 يوماً)',
      'admin.kpiResponses30d': 'إجمالي التقييمات المستلمة (آخر 30 يوماً)',
      'admin.noAppointmentsFound': 'لا توجد مواعيد مطابقة لخيارات الفرز الحالية.',
      'admin.colTime': 'الوقت',
      'admin.colPatient': 'بيانات المريض',
      'admin.colServiceDoctor': 'الخدمة / الطبيب',
      'admin.colStatus': 'الحالة',
      'admin.colActions': 'إجراءات المتابعة',
      'admin.actionComplete': 'اكتملت الزيارة',
      'admin.actionNoShow': 'لم يحضر',
      'admin.actionCancel': 'إلغاء',
      'admin.cancelReasonPrompt': 'أدخل سبب إلغاء الموعد (سيتم إخطار المريض بالبريد الإلكتروني):',
      'admin.noTasksFound': 'لا توجد مهام مفتوحة حالياً، كل المهام محلولة.',
      'admin.colTaskType': 'نوع المهمة',
      'admin.colCreated': 'تاريخ الإنشاء',
      'admin.colTaskDetails': 'تفاصيل المهمة',
      'admin.actionResolve': 'حل المهمة ✓',
      'admin.anonymousChat': 'محادثة عامة',
      'admin.doctorsHeading': 'قائمة أطباء العيادة ومواعيد العمل',
      'admin.colDoctorName': 'اسم الطبيب',
      'admin.colSpecialty': 'التخصص',
      'admin.colWorkingHours': 'فترات العمل الأسبوعية',
      'admin.colActive': 'نشط',
      'admin.servicesHeading': 'الخدمات الطبية المتاحة',
      'admin.colServiceName': 'اسم الخدمة',
      'admin.noFeedbackYet': 'لم يتم استلام تقييمات خلال هذه الفترة.',
      'admin.colDate': 'التاريخ',
      'admin.colRating': 'التقييم',
      'admin.colComment': 'ملاحظات المريض',
      'service.prepLabel': 'تعليمات التحضير',
      'service.priceLabel': 'السعر',
      'service.durationLabel': 'المدة',
      'service.minLabel': 'دقيقة',
      'action.filter': 'تطبيق الفلترة ⟳',
      'action.refresh': 'تحديث ⟳',
      'action.new': 'جديد',
      'action.edit': 'تعديل',
    },
    en: {
      // Brand & Roles
      'brand.defaultName': 'Integrated Care Clinic',
      'brand.subtitle': 'Medical Care & Continuous Follow-up',
      'brand.adminLabel': 'Admin Portal',
      'role.visitor': 'Visitor',
      'role.patient': 'Patient',
      'role.staff': 'Clinic Staff',

      // Navigation
      'nav.home': 'Home',
      'nav.homeFull': 'Home Page',
      'nav.services': 'Services',
      'nav.howItWorks': 'How It Works',
      'nav.doctors': 'Doctors',
      'nav.faq': 'FAQs',
      'nav.book': 'Book Appointment',
      'nav.bookShort': 'Book',
      'nav.myAppointments': 'My Appointments',
      'nav.myProfile': 'My Profile',
      'nav.confirmLink': 'Confirm Attendance',
      'nav.feedbackLink': 'Visit Feedback',
      'nav.adminPortal': 'Admin Portal',
      'nav.login': 'Log in',
      'nav.logout': 'Log out',
      'nav.openMenu': 'Open menu',
      'nav.closeMenu': 'Close menu',
      'nav.skipToMain': 'Skip to main content',
      'nav.langSwitchAria': 'Switch language to Arabic',
      'nav.langLabel': 'عربي',
      'nav.mainAria': 'Main navigation',

      // Admin Navigation (A01 §6)
      'admin.nav.dashboard': 'Dashboard',
      'admin.nav.appointments': 'Appointments',
      'admin.nav.tasks': 'Staff Tasks',
      'admin.nav.feedback': 'Patient Feedback',
      'admin.nav.catalog': 'Clinic Catalog',
      'admin.breadcrumbRoot': 'Dashboard',
      'admin.todayLabel': 'Today',
      'admin.backToSite': 'Back to Public Site',
      'admin.sidebarAria': 'Admin portal navigation',

      // Appointment Statuses
      'status.pending_calendar_sync': 'Pending Calendar Sync',
      'status.confirmed': 'Confirmed',
      'status.calendar_sync_failed': 'Needs Clinic Review',
      'status.completed': 'Completed',
      'status.cancelled': 'Cancelled',
      'status.no_show': 'No-show',
      'status.unknown': 'Status Unavailable',
      'status.patientConfirmed': 'Attendance Confirmed',

      // Task Kinds (A03)
      'task.urgent_message': 'Urgent Message',
      'task.handover': 'Staff Handover',
      'task.calendar_sync_failure': 'Calendar Sync Failed',
      'task.calendar_sync_failed': 'Calendar Sync Failed',
      'task.no_response': 'No Response',

      // 17 Standard UI States
      'state.loading.title': 'Loading...',
      'state.loading.desc': 'Please wait a moment while we load your data.',
      'state.empty.title': 'No data available',
      'state.empty.desc': 'There are currently no records to display.',
      'state.noSlots.title': 'No available slots',
      'state.noSlots.desc': 'Please try another date or doctor.',
      'state.invalidForm.title': 'Please check your form entries',
      'state.network.title': 'Connection error',
      'state.network.desc': 'Please check your connection and try again.',
      'state.unauthorized.title': 'Access denied',
      'state.unauthorized.desc': 'You do not have permission to view this page.',
      'state.sessionExpired.title': 'Session expired',
      'state.sessionExpired.desc': 'Please log in again to continue.',
      'state.tokenInvalid.title': 'Link invalid or expired',
      'state.tokenInvalid.desc': 'Please check your email or contact the clinic.',
      'state.alreadySubmitted.title': 'Already submitted',
      'state.alreadySubmitted.desc': 'This one-time link has already been used.',
      'state.conflict.title': 'Appointment conflict',
      'state.conflict.desc': 'Please choose another available time slot.',
      'state.unavailable.title': 'Appointment unavailable',
      'state.pendingSync.title': 'Pending Calendar Synchronization',
      'state.pendingSync.desc': 'Your request was received and is currently syncing with the clinic calendar.',
      'state.success.title': 'Completed successfully',
      'state.failed.title': 'Operation failed',
      'state.forbidden.title': 'Insufficient permissions',
      'state.forbidden.desc': 'Your account does not have permission to access this page.',
      'state.forbidden.portalCta': 'Go to My Appointments',

      // Backend & Client Error Codes
      'err.GENERIC': 'An unexpected error occurred. Please try again.',
      'err.NETWORK': 'Cannot reach the server. Check your connection.',
      'err.BAD_RESPONSE': 'Unexpected server response.',
      'err.N8N_UNREACHABLE': 'Service temporarily unreachable. Please retry shortly.',
      'err.BAD_ORIGIN': 'Request origin not allowed.',
      'err.NOT_AUTHENTICATED': 'Please log in to continue.',
      'err.SESSION_EXPIRED': 'Your session has expired. Please log in again.',
      'err.ACCOUNT_DISABLED': 'This account is disabled. Please contact the clinic.',
      'err.FORBIDDEN': 'You do not have permission for this action.',
      'err.INVALID_EMAIL': 'Please enter a valid email address.',
      'err.INVALID_PASSWORD': 'Password must be 8–72 characters.',
      'err.INVALID_NAME': 'Please enter a valid full name.',
      'err.INVALID_PHONE': 'Please enter a valid phone number.',
      'err.CONSENT_REQUIRED': 'Please accept the privacy notice to continue.',
      'err.EMAIL_TAKEN': 'An account with this email already exists. Please log in.',
      'err.INVALID_CREDENTIALS': 'Incorrect email or password.',
      'err.TOO_MANY_ATTEMPTS': 'Too many attempts. Please try again in 15 minutes.',
      'err.INVALID_FIELDS': 'Please ensure all required fields are valid.',
      'err.INVALID_SERVICE': 'The selected service is invalid or unavailable.',
      'err.INVALID_DOCTOR': 'The selected doctor is unavailable.',
      'err.DOCTOR_SERVICE_MISMATCH': 'The selected doctor does not provide this service.',
      'err.INVALID_DATE': 'Selected date or time is invalid.',
      'err.DATE_IN_PAST': 'Cannot book an appointment in the past.',
      'err.TOO_SOON': 'Selected time is too soon to book.',
      'err.TOO_SOON_N': 'Bookings must be at least {n} minutes in advance.',
      'err.TOO_FAR': 'Selected date is too far in the future.',
      'err.TOO_FAR_N': 'Bookings are open up to {n} days ahead.',
      'err.OUTSIDE_WORKING_HOURS': 'Selected time is outside clinic working hours.',
      'err.BLOCKED_PERIOD': 'The clinic or doctor is unavailable during this period.',
      'err.SLOT_UNAVAILABLE': 'Sorry, this slot is no longer available. Please pick another.',
      'err.IDEMPOTENCY_KEY_REQUIRED': 'Could not submit request. Please try again.',
      'err.IDEMPOTENCY_CONFLICT': 'Conflict with a previous request attempt. Please try again.',
      'err.INVALID_ACTION': 'Invalid action requested.',
      'err.NOT_FOUND': 'Requested record was not found.',
      'err.INVALID_STATE': 'This action is not allowed for the appointment’s current status.',
      'err.CHANGE_CUTOFF': 'Cannot change or cancel within the clinic cutoff window. Please call the clinic.',
      'err.CHANGE_CUTOFF_N': 'Changes are allowed up to {n} minutes before the appointment. Please call the clinic.',
      'err.TOKEN_INVALID': 'This link is invalid or has expired.',
      'err.ALREADY_SUBMITTED': 'This link has already been used.',
      'err.INVALID_RATING': 'Please select a rating from 1 to 5 before submitting.',
      'err.COMMENT_TOO_LONG': 'Comment is limited to 1000 characters.',
      'err.NO_PENDING_ACTION': 'There is nothing waiting for confirmation.',
      'err.ACTION_EXPIRED': 'That request expired. Please ask again in chat.',
      'err.NO_SESSION': 'Chat session not found.',
      'err.INVALID_OP': 'Unsupported operation.',
      'err.INVALID_STATUS': 'Invalid status value.',
      'err.DUPLICATE_NAME': 'A service with this name already exists.',

      // Success Meta Codes
      'success.PENDING_CALENDAR_SYNC': 'Booking received and syncing with the clinic calendar.',
      'success.CONFIRMED': 'Appointment confirmed.',
      'success.CANCELLED': 'Appointment cancelled.',
      'success.RESCHEDULED': 'Appointment rescheduled.',
      'success.REGISTERED': 'Account created successfully.',
      'success.LOGGED_IN': 'Logged in successfully.',
      'success.LOGGED_OUT': 'Logged out.',
      'success.FEEDBACK_SAVED': 'Thank you! Your feedback has been saved.',
      'success.ACTION_DISCARDED': 'Proposed action discarded.',

      // Common Actions
      'action.retry': 'Try Again',
      'action.close': 'Close',
      'action.cancel': 'Cancel',
      'action.confirm': 'Confirm',
      'action.reject': 'Reject',
      'action.save': 'Save Changes',
      'action.backHome': 'Back to Home',
      'action.wait': 'Please wait...',

      // Chat Assistant
      'chat.title': 'Clinic Assistant',
      'chat.subtitle': 'Booking & Clinic Info',
      'chat.toggle': 'Chat',
      'chat.openAria': 'Open clinic assistant',
      'chat.closeAria': 'Close chat',
      'chat.welcome': 'Hello! I can help with clinic info, prices, hours, and booking or updating appointments. I cannot provide medical advice.',
      'chat.welcomeBooking': 'Hi! Need help choosing a slot or understanding your booking status?',
      'chat.welcomePortal': 'Welcome back! How can I help you manage your appointments?',
      'chat.placeholder': 'Type your message...',
      'chat.send': 'Send',
      'chat.disclaimer': 'For administrative and booking help only; does not provide medical advice.',
      'chat.urgentLabel': 'Urgent Alert — Human Support Needed',
      'chat.handoverLabel': 'Handed Over to Clinic Staff',
      'chat.proposalTitle': 'Proposed Change — Confirmation Required',
      'chat.confirm': 'Confirm',
      'chat.reject': 'Reject',
      'chat.qp.services': 'Services & prices?',
      'chat.qp.hours': 'Opening hours?',
      'chat.qp.howBook': 'How do I book?',
      'chat.qp.pending': 'What is pending sync?',
      'chat.qp.prep': 'Visit preparation notes?',
      'chat.qp.nextVisit': 'When is my next visit?',
      'chat.qp.reschedule': 'How to reschedule?',
      'chat.qp.confirm': 'How to confirm attendance?',

      // Footer & Units
      'footer.summary': 'Clear clinic booking and structured follow-up before and after your visit.',
      'footer.quickLinks': 'Quick Links',
      'footer.patientLinks': 'Patient Services',
      'footer.contactTitle': 'Contact & Emergency',
      'footer.emergencyPrefix': 'In an emergency call:',
      'footer.disclaimer': 'This assistant does not give medical advice. In an emergency call',
      'footer.securityNote': 'Secure clinic portal protecting your privacy.',
      'footer.copyright': 'All rights reserved © {year}',
      'unit.minutes': 'min',
      'unit.currency.EGP': 'EGP',
      'unit.currency.SAR': 'SAR',
      'unit.currency.USD': 'USD',

      // Page-specific additions (English)
      'hero.badge': 'Specialized Medical Care & Continuous Follow-up',
      'hero.title': 'Integrated Care Clinic',
      'hero.lead': 'A comprehensive healthcare platform allowing you to book appointments, track your care plan, and communicate with your doctors with ease and security.',
      'hero.exploreServices': 'Explore Services',
      'hero.viewMap': 'Clinic Location on Map',
      'directory.title': 'System Pages & Role Portals Directory',
      'directory.subtitle': 'Direct links to all clinic pages and portals tailored by registered role',
      'directory.allRoles': 'All Accounts',
      'directory.tokenRole': 'Direct Link',
      'directory.p01Desc': 'Explore clinic services, doctor availability, FAQs, and global chat assistant.',
      'directory.p02Desc': 'Select service, doctor, date and available slots with booking review and sync.',
      'directory.p03Desc': 'Log in for patients and staff, or register a new patient account with booking state saved.',
      'directory.p06Desc': 'Track your upcoming appointments, confirm attendance, reschedule, cancel, and update profile.',
      'directory.p08Desc': 'Directly confirm your appointment attendance via the email reminder link.',
      'directory.p09Desc': 'Share your feedback and rating on the quality of healthcare received after your visit.',
      'directory.a01Desc': 'Manage and track appointment requests filtered by doctor, resolve tasks, and maintain catalog.',
      'journey.title': 'Appointment Booking & Care Journey',
      'journey.subtitle': 'Simple, transparent steps designed for your comfort from booking through post-visit follow-up',
      'journey.step1Title': 'Select Service & Doctor',
      'journey.step1Desc': 'Browse medical specialties and choose your attending physician or let the system find the earliest opening.',
      'journey.step2Title': 'Choose Date & Time',
      'journey.step2Desc': 'View exact available slots and reserve your preferred time with zero scheduling conflicts.',
      'journey.step3Title': 'Instant Confirmation & Care',
      'journey.step3Desc': 'Receive reminders, confirm your attendance with one click, and manage all your visits from your personal portal.',
      'services.title': 'Medical Services & Pricing',
      'services.subtitle': 'Diagnostic and clinical services delivered with clinical excellence and transparent pricing',
      'doctors.title': 'Our Attending Physicians',
      'doctors.subtitle': 'Distinguished healthcare specialists dedicated to comprehensive patient care',
      'faqs.title': 'Frequently Asked Questions',
      'faqs.subtitle': 'Clear answers to common questions about appointments, attendance, and clinic policies',
      'contact.title': 'Contact Information & Clinic Policies',
      'contact.phoneTitle': 'Phone & Email',
      'contact.phoneLabel': 'Phone:',
      'contact.emailLabel': 'Email:',
      'contact.emergencyTitle': 'Emergency Contact',
      'contact.emergencyNote': 'In case of an urgent emergency, please dial the verified emergency line immediately:',
      'contact.policiesTitle': 'Clinic Policies & Preparation Guidelines',
      'auth.heading': 'Account & Care Portal',
      'auth.subheading': 'Sign in to access your appointments and medical records, or create a new account in seconds.',
      'auth.registerTab': 'Create Account',
      'auth.emailLabel': 'Email Address',
      'auth.passwordLabel': 'Password',
      'auth.fullNameLabel': 'Full Name',
      'auth.phoneLabel': 'Mobile Phone (Optional)',
      'auth.newPasswordLabel': 'Password (8+ characters)',
      'auth.consentText': 'I agree that the clinic stores my information and contacts me to manage, confirm, and remind me of my appointments.',
      'auth.createAccountBtn': 'Create Account & Continue Booking',
      'auth.demoTitle': 'Quick Demo Test Accounts (QA / Testing):',
      'auth.demoPatient': 'Patient: patient@clinic.local',
      'auth.demoStaff': 'Staff: staff@clinic.local',
      'booking.pageTitle': 'Book a Clinic Appointment',
      'booking.pageSubtitle': 'Select your service and doctor to find the most convenient time in our clinic schedule.',
      'booking.stepService': 'Service',
      'booking.stepDoctor': 'Doctor',
      'booking.stepTime': 'Time',
      'booking.stepReview': 'Review',
      'booking.selectServiceLabel': 'Select Medical Service',
      'booking.selectDoctorLabel': 'Select Attending Doctor (Optional)',
      'booking.selectDateLabel': 'Select Visit Date',
      'booking.selectTimeLabel': 'Available Time Slots',
      'booking.ticketBadge': 'Review Booking Summary',
      'booking.ticketHeading': 'Confirm Appointment Details Before Submission',
      'booking.confirmBtn': 'Submit & Confirm Booking',
      'booking.loginRequiredNote': 'You must log in or create a patient account to complete and link this booking to your profile.',
      'booking.serviceLabel': 'Medical Service',
      'booking.doctorLabel': 'Doctor',
      'booking.dateLabel': 'Date',
      'booking.timeLabel': 'Time',
      'booking.selectServicePrompt': '--- Select a Service ---',
      'booking.anyDoctorOption': 'Any available doctor (Earliest slot)',
      'booking.chooseServiceAndDate': 'Please choose a service and date to view available time slots.',
      'booking.pendingSyncTitle': 'Booking Request Received',
      'booking.pendingSyncNote': 'Your request is currently synchronizing with the clinic calendar. You can track status and confirm attendance in your portal.',
      'booking.confirmedTitle': 'Appointment Confirmed!',
      'booking.confirmedNote': 'Your appointment has been confirmed in the clinic schedule, and confirmation details were emailed to you.',
      'patient.welcomeTitle': 'Welcome, {name}',
      'patient.welcomeSubtitle': 'Your authorized patient portal to view appointments, confirm attendance, and manage contact details.',
      'patient.newBookingBtn': '+ New Booking',
      'patient.upcomingTitle': 'Upcoming Appointments',
      'patient.pastTitle': 'Past & Cancelled Appointments',
      'patient.profileTitle': 'Personal Profile',
      'patient.profileSubtitle': 'Verified contact details used to send appointment reminders and follow-up updates',
      'patient.moveTitle': 'Reschedule Appointment',
      'patient.saveNewTime': 'Confirm Move to Selected Time',
      'patient.actionConfirm': 'I Will Attend',
      'patient.actionMove': 'Reschedule',
      'patient.actionCancel': 'Cancel Appointment',
      'patient.cancelConfirmPrompt': 'Are you sure you want to cancel your appointment for "{name}" on {time}?',
      'patient.profileSaved': 'Profile information saved successfully.',
      'patient.noUpcoming': 'No upcoming appointments scheduled at this time.',
      'patient.noPast': 'No past or cancelled appointments found.',
      'confirm.title': 'Confirm Appointment Attendance',
      'confirm.subtitle': 'Please review your appointment details below and confirm your attendance to secure your visit.',
      'confirm.actionBtn': 'Yes, I Will Attend',
      'confirm.helperText': 'If you need to change or cancel this appointment, please go to My Appointments or call the clinic.',
      'confirm.alreadyConfirmed': 'Your attendance was already confirmed. Thank you and we look forward to seeing you!',
      'confirm.missingToken': 'Confirmation link is invalid or missing the required token.',
      'confirm.invalidToken': 'Confirmation link is expired or invalid.',
      'confirm.successNote': 'Your attendance has been confirmed successfully. We wish you good health!',
      'feedback.title': 'How Was Your Clinic Visit?',
      'feedback.subtitle': 'Your feedback helps us continuously improve the medical care and services we provide.',
      'feedback.ratePrompt': 'Select your overall rating for the visit',
      'feedback.commentLabel': 'Additional Comments (Optional)',
      'feedback.privacyNotice': 'Please do not include private medical diagnoses or confidential treatment details in comments.',
      'feedback.submitBtn': 'Submit Feedback',
      'feedback.rating1': 'Very Poor (1/5)',
      'feedback.rating2': 'Needs Improvement (2/5)',
      'feedback.rating3': 'Good (3/5)',
      'feedback.rating4': 'Very Good (4/5)',
      'feedback.rating5': 'Excellent (5/5)',
      'feedback.alreadySubmitted': 'Feedback for this visit was already received. Thank you for sharing your thoughts!',
      'feedback.missingToken': 'Feedback link is invalid or missing token.',
      'feedback.invalidToken': 'Feedback link is expired or invalid.',
      'admin.portalSubtitle': 'Staff and medical portal for tracking appointments by doctor, resolving tasks, and managing catalog.',
      'admin.doctorFilterLabel': 'Track by Doctor:',
      'admin.allDoctorsOption': 'All Doctors (Overview)',
      'admin.tasksHeading': 'Staff Tasks & Urgent Requests',
      'admin.serviceFormHeading': 'Add or Edit Medical Service',
      'admin.serviceNameLabel': 'Service Name',
      'admin.servicePriceLabel': 'Price (EGP)',
      'admin.serviceDurationLabel': 'Duration (Minutes)',
      'admin.serviceDescLabel': 'Short Description',
      'admin.serviceActiveLabel': 'Service is active and bookable by patients',
      'admin.kpiToday': "Today's Appointments",
      'admin.kpiUnconfirmed': 'Upcoming Unconfirmed',
      'admin.kpiPendingSync': 'Waiting Calendar Sync',
      'admin.kpiSyncFailed': 'Calendar Sync Failed',
      'admin.kpiOpenTasks': 'Open Staff Tasks',
      'admin.kpiUrgentTasks': 'Urgent Open Tasks',
      'admin.kpiCancelled7d': 'Cancellations (7 Days)',
      'admin.kpiNoShows30d': 'No-Shows (30 Days)',
      'admin.kpiRating': 'Average Rating (30 Days)',
      'admin.kpiResponses30d': 'Responses (30 Days)',
      'admin.noAppointmentsFound': 'No appointments match the current filters.',
      'admin.colTime': 'Time',
      'admin.colPatient': 'Patient Details',
      'admin.colServiceDoctor': 'Service / Doctor',
      'admin.colStatus': 'Status',
      'admin.colActions': 'Actions',
      'admin.actionComplete': 'Completed',
      'admin.actionNoShow': 'No-Show',
      'admin.actionCancel': 'Cancel',
      'admin.cancelReasonPrompt': 'Enter cancellation reason (patient will be emailed):',
      'admin.noTasksFound': 'No open tasks found. All tasks resolved.',
      'admin.colTaskType': 'Task Type',
      'admin.colCreated': 'Created',
      'admin.colTaskDetails': 'Task Details',
      'admin.actionResolve': 'Resolve Task ✓',
      'admin.anonymousChat': 'Public Chat',
      'admin.doctorsHeading': 'Clinic Doctors Roster & Hours',
      'admin.colDoctorName': 'Doctor Name',
      'admin.colSpecialty': 'Specialty',
      'admin.colWorkingHours': 'Weekly Working Hours',
      'admin.colActive': 'Active',
      'admin.servicesHeading': 'Active Medical Services',
      'admin.colServiceName': 'Service Name',
      'admin.noFeedbackYet': 'No feedback received during this period.',
      'admin.colDate': 'Date',
      'admin.colRating': 'Rating',
      'admin.colComment': 'Patient Comment',
      'service.prepLabel': 'Preparation',
      'service.priceLabel': 'Price',
      'service.durationLabel': 'Duration',
      'service.minLabel': 'min',
      'action.filter': 'Apply Filter ⟳',
      'action.refresh': 'Refresh ⟳',
      'action.new': 'New',
      'action.edit': 'Edit',
    },
  };

  function readStoredLang() {
    try {
      const saved = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  }

  let currentLang = readStoredLang();

  function applyDocumentLang(lang) {
    if (typeof document === 'undefined' || !document.documentElement) return;
    const dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }

  applyDocumentLang(currentLang);

  function getLang() {
    return currentLang;
  }

  function interpolate(template, vars) {
    if (!vars || typeof template !== 'string') return template;
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) =>
      Object.prototype.hasOwnProperty.call(vars, k) && vars[k] != null ? String(vars[k]) : `{${k}}`
    );
  }

  function t(key, vars) {
    const langDict = DICT[currentLang] || DICT.ar;
    const raw = Object.prototype.hasOwnProperty.call(langDict, key)
      ? langDict[key]
      : (Object.prototype.hasOwnProperty.call(DICT.en, key)
          ? DICT.en[key]
          : (Object.prototype.hasOwnProperty.call(DICT.ar, key) ? DICT.ar[key] : key));
    return interpolate(raw, vars);
  }

  function register(dict) {
    if (!dict || typeof dict !== 'object') return;
    if (dict.ar && typeof dict.ar === 'object') Object.assign(DICT.ar, dict.ar);
    if (dict.en && typeof dict.en === 'object') Object.assign(DICT.en, dict.en);
  }

  function translateDom(root = typeof document !== 'undefined' ? document : null) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    root.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (!key) return;
      let vars;
      const rawVars = el.getAttribute('data-i18n-vars');
      if (rawVars) {
        try { vars = JSON.parse(rawVars); } catch { vars = undefined; }
      }
      el.textContent = t(key, vars);
    });

    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key) el.setAttribute('aria-label', t(key));
    });

    root.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', t(key));
    });
  }

  function setLang(lang) {
    const next = lang === 'en' ? 'en' : 'ar';
    currentLang = next;
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    applyDocumentLang(next);
    if (typeof document !== 'undefined') {
      translateDom(document);
      const dir = next === 'en' ? 'ltr' : 'rtl';
      const ev = typeof CustomEvent === 'function'
        ? new CustomEvent('cb:langchange', { bubbles: true, detail: { lang: next, dir } })
        : null;
      if (ev && document.documentElement) {
        document.documentElement.dispatchEvent(ev);
      }
    }
    return next;
  }

  function parseDateInput(isoOrDate) {
    if (!isoOrDate) return null;
    if (isoOrDate instanceof Date) return isNaN(isoOrDate.getTime()) ? null : isoOrDate;
    const str = String(isoOrDate).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return new Date(str + 'T12:00:00Z');
    }
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  }

  function formatDate(isoOrDate, opts = {}) {
    const d = parseDateInput(isoOrDate);
    if (!d) return String(isoOrDate || '');
    const locale = currentLang === 'ar' ? 'ar-EG' : 'en-GB';
    const formatOpts = {
      timeZone: CLINIC_TZ,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...opts,
    };
    try {
      return new Intl.DateTimeFormat(locale, formatOpts).format(d);
    } catch {
      return String(isoOrDate);
    }
  }

  function formatTime(isoOrTime) {
    if (!isoOrTime) return '';
    const str = String(isoOrTime).trim();
    const locale = currentLang === 'ar' ? 'ar-EG' : 'en-GB';
    const hmMatch = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(str);
    if (hmMatch) {
      const h = Number(hmMatch[1]);
      const m = Number(hmMatch[2]);
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        const d = new Date(Date.UTC(2026, 0, 1, h, m, 0));
        try {
          return new Intl.DateTimeFormat(locale, {
            timeZone: 'UTC',
            hour: '2-digit',
            minute: '2-digit',
          }).format(d);
        } catch {
          return str;
        }
      }
    }
    const d = new Date(str);
    if (isNaN(d.getTime())) return str;
    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: CLINIC_TZ,
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
    } catch {
      return str;
    }
  }

  const KNOWN_STATUSES = new Set([
    'pending_calendar_sync',
    'confirmed',
    'calendar_sync_failed',
    'completed',
    'cancelled',
    'no_show',
  ]);

  function statusLabel(status) {
    if (!status) return t('status.unknown');
    if (KNOWN_STATUSES.has(status)) return t('status.' + status);
    const unknownLabel = t('status.unknown');
    return unknownLabel === 'status.unknown' ? String(status) : unknownLabel;
  }

  function errorMessage(code, fallbackMessage = '') {
    const raw = fallbackMessage ? String(fallbackMessage) : '';
    if (code === 'TOO_SOON' || code === 'TOO_FAR' || code === 'CHANGE_CUTOFF') {
      const m = /(\d+)/.exec(raw);
      if (m) return t('err.' + code + '_N', { n: m[1] });
      return t('err.' + code);
    }
    if (code) {
      const key = 'err.' + code;
      const translated = t(key);
      if (translated !== key) return translated;
    }
    return raw || t('err.GENERIC');
  }

  global.I18n = {
    getLang,
    setLang,
    t,
    register,
    translateDom,
    formatDate,
    formatTime,
    statusLabel,
    errorMessage,
  };
})(typeof window !== 'undefined' ? window : globalThis);
