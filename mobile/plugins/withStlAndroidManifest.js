const { withAndroidManifest, withMainActivity } = require("expo/config-plugins");

module.exports = function withStlAndroidManifest(config) {
  config = withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    const mainActivity = manifest.application[0].activity.find(
      (a) => a.$["android:name"] === ".MainActivity"
    );
    if (!mainActivity) return modConfig;

    mainActivity.$["android:grantUriPermissions"] = "true";

    const filters = mainActivity["intent-filter"] || [];
    for (const filter of filters) {
      const actions = (filter.action || []).map((a) => a.$["android:name"]);
      if (!actions.includes("android.intent.action.VIEW")) continue;

      const dataElements = filter.data || [];
      const schemes = dataElements.map((d) => d.$["android:scheme"]).filter(Boolean);
      const hasFileOrContent = schemes.includes("file") || schemes.includes("content");

      if (!hasFileOrContent) continue;

      for (const data of dataElements) {
        if (data.$["android:scheme"] === "file" || data.$["android:scheme"] === "content") {
          delete data.$["android:host"];
        }
      }

      filter.data = dataElements.filter(
        (d) => !d.$["android:scheme"]?.startsWith("exp+")
      );
    }

    return modConfig;
  });

  config = withMainActivity(config, (modConfig) => {
    let contents = modConfig.modResults.contents;

    const oldOnNewIntent = [
      '  override fun onNewIntent(intent: android.content.Intent) {',
      '    super.onNewIntent(intent)',
      '    setIntent(intent)',
      '',
      '    // Copy content:// URIs to cache so JS can read them reliably.',
      '    // SAFDocumentFile (used by expo-file-system\'s File class) depends on',
      '    // DocumentsContract, which many providers (Drive, Gmail, etc.) don\'t support.',
      '    // Using ContentResolver.openInputStream() directly works with ALL providers.',
      '    val uri = intent.data',
      '    if (uri != null && uri.scheme == "content" && intent.action == android.content.Intent.ACTION_VIEW) {',
      '      try {',
      '        val inputStream = contentResolver.openInputStream(uri)',
      '        if (inputStream != null) {',
      '          val fileName = "imported_stl_" + System.currentTimeMillis() + ".stl"',
      '          val cacheFile = java.io.File(cacheDir, fileName)',
      '          inputStream.use { input ->',
      '            cacheFile.outputStream().use { output ->',
      '              input.copyTo(output)',
      '            }',
      '          }',
      '          val cacheIntent = android.content.Intent(intent)',
      '          cacheIntent.data = android.net.Uri.fromFile(cacheFile)',
      '          setIntent(cacheIntent)',
      '        }',
      '      } catch (_: Exception) {',
      '        // Fallback: JS will receive the original content URI and can retry',
      '      }',
      '    }',
      '  }',
    ].join("\n");

    const newOnNewIntent = [
      '  override fun onNewIntent(intent: android.content.Intent) {',
      '    val uri = intent.data',
      '    var processedIntent = intent',
      '    if (uri != null && uri.scheme == "content" && intent.action == android.content.Intent.ACTION_VIEW) {',
      '      try {',
      '        val inputStream = contentResolver.openInputStream(uri)',
      '        if (inputStream != null) {',
      '          val fileName = "imported_stl_" + System.currentTimeMillis() + ".stl"',
      '          val cacheFile = java.io.File(cacheDir, fileName)',
      '          inputStream.use { input ->',
      '            cacheFile.outputStream().use { output ->',
      '              input.copyTo(output)',
      '            }',
      '          }',
      '          processedIntent = android.content.Intent(intent)',
      '          processedIntent.data = android.net.Uri.fromFile(cacheFile)',
      '        }',
      '      } catch (_: Exception) {',
      '        // Fallback: JS will receive the original content URI and can retry',
      '      }',
      '    }',
      '    super.onNewIntent(processedIntent)',
      '    setIntent(processedIntent)',
      '  }',
    ].join("\n");

    const helperMethod = [
      '  private fun copyContentToCache(intent: android.content.Intent?) {',
      '    val uri = intent?.data ?: return',
      '    if (uri.scheme != "content" || intent.action != android.content.Intent.ACTION_VIEW) return',
      '    try {',
      '      val inputStream = contentResolver.openInputStream(uri) ?: return',
      '      val fileName = "imported_stl_" + System.currentTimeMillis() + ".stl"',
      '      val cacheFile = java.io.File(cacheDir, fileName)',
      '      inputStream.use { input ->',
      '        cacheFile.outputStream().use { output ->',
      '          input.copyTo(output)',
      '        }',
      '      }',
      '      val cacheIntent = android.content.Intent(intent)',
      '      cacheIntent.data = android.net.Uri.fromFile(cacheFile)',
      '      setIntent(cacheIntent)',
      '    } catch (_: Exception) {',
      '      // Fallback: JS will receive the original content URI and can retry',
      '    }',
      '  }',
    ].join("\n");

    // Replace old onNewIntent with new one, or append if not present
    if (contents.includes(oldOnNewIntent)) {
      contents = contents.replace(oldOnNewIntent, newOnNewIntent);
    } else if (!contents.includes("override fun onNewIntent")) {
      const classCloseIdx = contents.lastIndexOf("\n}");
      if (classCloseIdx !== -1) {
        contents =
          contents.slice(0, classCloseIdx) +
          "\n" +
          newOnNewIntent +
          contents.slice(classCloseIdx);
      }
    }

    // Add copyContentToCache call in onCreate after super.onCreate(null)
    const onCreateSentinel = "    super.onCreate(null)";
    const onCreateInsertion = "    copyContentToCache(intent)";
    if (contents.includes(onCreateSentinel) && !contents.includes(onCreateInsertion)) {
      contents = contents.replace(
        onCreateSentinel,
        onCreateSentinel + "\n" + onCreateInsertion
      );
    }

    // Add helper method if not present
    if (!contents.includes("private fun copyContentToCache")) {
      const classCloseIdx = contents.lastIndexOf("\n}");
      if (classCloseIdx !== -1) {
        contents =
          contents.slice(0, classCloseIdx) +
          "\n" +
          helperMethod +
          contents.slice(classCloseIdx);
      }
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });

  return config;
};
