# 移除所有的日志调用（砍掉大段 Log 代码）
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
    public static *** w(...);
    public static *** e(...);
}

# 保留 JS 桥接和自定义模型
-keepclassmembers class com.skymusic.** {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.skymusic.** { *; }