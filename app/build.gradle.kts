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
            // 🌟 开启 R8 混淆与资源压缩（必须配合 proguard-rules.pro 才能防报错）
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // 移除无用的 debug 信息
            ndk {
                debugSymbolLevel = "NONE"
            }
        }
    }

    // 保留全架构，保证老旧设备、模拟器都能安装
    splits {
        abi {
            isEnable = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    // 关闭耗时的 Lint 检查，防止因为误报导致编译失败
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("com.google.android.material:material:1.11.0")
}