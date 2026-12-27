# SASTV — قواعد R8
# المكوّنات المذكورة في AndroidManifest محفوظة تلقائياً.
# ما فيه انعكاس (reflection) ولا واجهات JavaScript، فما نحتاج قواعد إضافية.
-dontwarn javax.annotation.**
# رسائل الأخطاء تبقى مقروءة لو احتجنا نتتبّع مشكلة
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SASTV
