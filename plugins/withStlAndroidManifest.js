const { withAndroidManifest } = require("expo/config-plugins");

module.exports = function withStlAndroidManifest(config) {
  return withAndroidManifest(config, (modConfig) => {
    const mainActivity = modConfig.modResults.manifest.application[0].activity.find(
      (a) => a.$["android:name"] === ".MainActivity"
    );
    if (!mainActivity) return modConfig;

    const filters = mainActivity["intent-filter"] || [];
    for (const filter of filters) {
      const actions = (filter.action || []).map((a) => a.$["android:name"]);
      if (!actions.includes("android.intent.action.VIEW")) continue;

      const dataElements = filter.data || [];
      const schemes = dataElements.map((d) => d.$["android:scheme"]).filter(Boolean);
      const isStlFilter = schemes.includes("file") || schemes.includes("content");

      if (isStlFilter) {
        const categories = (filter.category || []).map((c) => c.$["android:name"]);
        if (!categories.includes("android.intent.category.DEFAULT")) {
          filter.category.push({
            $: { "android:name": "android.intent.category.DEFAULT" },
          });
        }

        filter.data = dataElements.filter(
          (d) => d.$["android:scheme"] !== "exp+stl-viewer-mobile"
        );
      }
    }

    return modConfig;
  });
};
