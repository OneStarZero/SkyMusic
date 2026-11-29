plugins { id("com.android.application") }
android {
    namespace = "com.skymusic"
    compileSdk = 34
    defaultConfig { 
        applicationId = "com.skymusic"
        minSdk = 24
        targetSdk = 34
        versionCode = 20
        versionName = "0.2.0" 
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}
