plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.skymusic"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.skymusic"
        minSdk = 24
        targetSdk = 34
        versionCode = 20
        versionName = "0.2.0"
        
        // 极致瘦身：仅保留中英文
        resourceConfigurations += listOf("zh", "en")
    }

    buildTypes {
    release {
            isMinifyEnabled = true         // ★ 开启 R8 代码混淆与压缩
            isShrinkResources = true       // ★ 开启无用资源剔除（图片等）
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"), // ★ 官方优化版规则
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("release") // 保持你原有的签名配置
        }
    }

    // ★ 打包时去除不需要的架构和资源，进一步减小体积
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}
dependencies {
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("com.google.android.material:material:1.11.0")
}