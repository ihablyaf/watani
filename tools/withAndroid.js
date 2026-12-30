const {
  withAppBuildGradle,
  withAndroidManifest,
} = require("expo/config-plugins");
module.exports = (config) => {
  withAppBuildGradle(config, (c) => {
    const a = c.modResults;
    if (!a.contents.includes("CMAKE_OBJECT_PATH_MAX"))
      a.contents = a.contents.replace(
        "defaultConfig {",
        'defaultConfig {\n        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=265" } }',
      );
    return c;
  });
  return withAndroidManifest(config, (c) => {
    c.modResults.manifest.application[0].$["android:networkSecurityConfig"] =
      "@xml/watani_local";
    const fs = require("fs"),
      path = require("path");
    const dir = path.join(
      c.modRequest.platformProjectRoot,
      "app/src/main/res/xml",
    );
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "watani_local.xml"),
      '<network-security-config><base-config cleartextTrafficPermitted="false"/><domain-config cleartextTrafficPermitted="true"><domain includeSubdomains="false">127.0.0.1</domain><domain includeSubdomains="false">localhost</domain></domain-config></network-security-config>',
    );
    return c;
  });
};
