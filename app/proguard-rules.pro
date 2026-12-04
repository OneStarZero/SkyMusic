# 保留 WebView 的 JS 接口
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.skymusic.MainActivity$WebAppInterface { *; }

# 保留 JSON 数据类
-keep class com.skymusic.** { *; }
-dontwarn org.json.**


# 移除 Log 日志输出（减小体积 + 提速）
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
    public static *** w(...);
    public static *** e(...);
}