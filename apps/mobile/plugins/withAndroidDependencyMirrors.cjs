const fs = require("node:fs");
const path = require("node:path");
const {
  withDangerousMod,
  withProjectBuildGradle,
  withSettingsGradle,
} = require("expo/config-plugins");

const MAVEN_MIRRORS = [
  "https://maven.aliyun.com/repository/google",
  "https://maven.aliyun.com/repository/central",
  "https://maven.aliyun.com/repository/gradle-plugin",
];
const GRADLE_DISTRIBUTION = "https\\://mirrors.huaweicloud.com/gradle/gradle-9.4.1-bin.zip";
const GRADLE_SHA256 = "2ab2958f2a1e51120c326cad6f385153bb11ee93b3c216c5fccebfdfbb7ec6cb";

function mavenRepositories(indent) {
  return MAVEN_MIRRORS.map((url) => `${indent}maven { url '${url}' }`).join("\n");
}

function insertAfter(contents, anchor, insertion, description) {
  if (!anchor.test(contents)) {
    throw new Error(
      `withAndroidDependencyMirrors：找不到${description}，请检查 Expo 模板是否变更。`,
    );
  }
  return contents.replace(anchor, (match) => `${match}${insertion}`);
}

function withMavenRepositories(config) {
  return withProjectBuildGradle(config, (nextConfig) => {
    if (nextConfig.modResults.language !== "groovy") {
      throw new Error("withAndroidDependencyMirrors：Android 根构建脚本必须使用 Groovy。");
    }
    let contents = nextConfig.modResults.contents;
    for (const scope of ["buildscript", "allprojects"]) {
      const marker = `// t3code：${scope} 依赖镜像`;
      if (contents.includes(marker)) continue;
      contents = insertAfter(
        contents,
        new RegExp(`${scope}\\s*\\{\\s*repositories\\s*\\{\\r?\\n`),
        `    ${marker}\n${mavenRepositories("    ")}\n`,
        `${scope}.repositories`,
      );
    }
    nextConfig.modResults.contents = contents;
    return nextConfig;
  });
}

function withPluginRepositories(config) {
  return withSettingsGradle(config, (nextConfig) => {
    if (nextConfig.modResults.language !== "groovy") {
      throw new Error("withAndroidDependencyMirrors：Android settings 脚本必须使用 Groovy。");
    }
    const marker = "// t3code：主工程插件镜像，保留官方仓库作为补充";
    if (!nextConfig.modResults.contents.includes(marker)) {
      nextConfig.modResults.contents = insertAfter(
        nextConfig.modResults.contents,
        /pluginManagement\s*\{\r?\n/,
        `  ${marker}\n  repositories {\n${mavenRepositories("    ")}\n    google()\n    mavenCentral()\n    gradlePluginPortal()\n  }\n`,
        "pluginManagement",
      );
    }
    return nextConfig;
  });
}

function withGradleDistribution(config) {
  return withDangerousMod(config, [
    "android",
    (nextConfig) => {
      const propertiesPath = path.join(
        nextConfig.modRequest.platformProjectRoot,
        "gradle",
        "wrapper",
        "gradle-wrapper.properties",
      );
      let contents = fs.readFileSync(propertiesPath, "utf8");
      // 校验值仅对应当前版本，模板升级时不能沿用旧值或悄悄降级。
      if (!/^distributionUrl=.*\/gradle-9\.4\.1-bin\.zip\r?$/m.test(contents)) {
        throw new Error(
          "withAndroidDependencyMirrors：Gradle 版本已变更，请重新核实镜像和官方 SHA-256。",
        );
      }
      contents = contents.replace(
        /^distributionUrl=.*$/m,
        `distributionUrl=${GRADLE_DISTRIBUTION}`,
      );
      const checksum = `distributionSha256Sum=${GRADLE_SHA256}`;
      contents = /^distributionSha256Sum=.*$/m.test(contents)
        ? contents.replace(/^distributionSha256Sum=.*$/m, checksum)
        : `${contents.trimEnd()}\n${checksum}\n`;
      fs.writeFileSync(propertiesPath, contents, "utf8");
      return nextConfig;
    },
  ]);
}

module.exports = function withAndroidDependencyMirrors(config) {
  return withGradleDistribution(withPluginRepositories(withMavenRepositories(config)));
};
