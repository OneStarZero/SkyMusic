# ==========================================
# SkyMusic ProGuard Rules (防闪退保命指南)
# ==========================================

# 1. 保留所有 @JavascriptInterface 注解的方法（极其重要！不然 JS 调不到原生）
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# 2. 保留整个 skymusic 包下的所有类名和方法（防止 R8 瞎混淆内部调用）
-keep class com.skymusic.** { *; }
-keep interface com.skymusic.** { *; }

# 3. 保留所有与 JS 交互的 WebView 相关类
-keepclassmembers class * extends android.webkit.WebViewClient { *; }
-keepclassmembers class * extends android.webkit.WebChromeClient { *; }
-keep class android.webkit.** { *; }

# 4. 因为主页面大量使用了反射和 JSON 解析，保留 JSON 相关的泛型
-keep class org.json.** { *; }

# 5. 禁用 R8 的全模式压缩，防止它把动态加载的模块干碎
-dontoptimize

# 6. 如果你用了 Kotlin 协程或反射
-keepclassmembers class kotlinx.coroutines.** { *; }
-keepclassmembers class kotlin.Metadata { *; }