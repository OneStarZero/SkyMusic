plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.skymusic"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.skymusic"
        minSdk = 26
        targetSdk = 34
        versionCode = 22
        versionName = "0.2.2"
    }

    // ★ Java 与 Kotlin 统一使用 JDK 17 编译，彻底解决 JVM target 不一致问题
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // 仅保留常用语言
            resourceConfigurations += listOf("zh", "en")
        }
    }
    // 剔除除了 arm64 之外的架构
    splits {
        abi {
            isEnable = true
            reset()
            include("arm64-v8a")
            isUniversalApk = false
        }
    }
}

dependencies {
    // 把原本不需要的依赖全部删掉
    // implementation("androidx.appcompat:appcompat:1.x.x")
    // implementation("androidx.core:core-ktx:1.x.x")
}