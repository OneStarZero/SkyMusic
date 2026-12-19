plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    packaging {
        resources {
            excludes += setOf(
                "META-INF/*.version",
                "META-INF/*.md",
                "META-INF/*.txt",
                "META-INF/*.properties",
                "META-INF/AL2.0",
                "META-INF/LGPL2.1",
                "META-INF/LICENSE*",
                "META-INF/NOTICE*",
                "kotlin-tooling-metadata.json",
                "**/*.kotlin_module",
                "**/*.kotlin_metadata",
                "**/*.kotlin_builtins",
                "**/DebugProbesKt.bin",
                "**/*.map"
            )
        }
    }

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }

    namespace = "com.skymusic"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.skymusic"
        minSdk = 24
        targetSdk = 34
        versionCode = 23
        versionName = "0.2.3"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.activity:activity-ktx:1.8.2")
}