# 保护 WebView 桥接接口
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*

# 保护你的所有代码（最保险的做法）
-keep class com.skymusic.** { *; }

# 保留 JSON 解析能力
-keep class org.json.** { *; }

# 移除 Log 日志输出（减小体积 + 提速）
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
    public static *** w(...);
    public static *** e(...);
}