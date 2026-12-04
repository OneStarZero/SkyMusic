# ==============================================
# SkyMusic 混淆规则
# ==============================================

# 1. 保留 WebView 的 JS 接口，防止 AndroidBridge 失效
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.skymusic.MainActivity$WebAppInterface { *; }

# 2. 保留所有数据模型（JSON 序列化/反序列化）
-keep class com.skymusic.** { *; }
-dontwarn org.json.**

# 3. 保留 Kotlin 协程及反射使用的类
-keepnames class kotlinx.** { *; }

# 4. 保留原生悬浮窗和 Service
-keep class com.skymusic.FloatingWindowService { *; }
-keep class com.skymusic.SkyAccessibilityService { *; }

# 5. R8 内部优化警告忽略
-dontwarn android.webkit.**
-dontwarn androidx.core.**