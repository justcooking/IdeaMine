# Keep JavaScript bridge methods intact
-keepclassmembers class me.nejadihsan.ideamine.bridge.IdeaMineJsBridge {
    @android.webkit.JavascriptInterface <methods>;
}
