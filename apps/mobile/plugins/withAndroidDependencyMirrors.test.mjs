import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeModule from "node:module";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";

const require = NodeModule.createRequire(import.meta.url);
const { compileModsAsync } = require("expo/config-plugins");
const withAndroidDependencyMirrors = require("./withAndroidDependencyMirrors.cjs");
const templateArchive = NodePath.join(
  NodePath.dirname(require.resolve("expo/package.json")),
  "template.tgz",
);
const nativeFiles = {
  build: "build.gradle",
  settings: "settings.gradle",
  wrapper: "gradle/wrapper/gradle-wrapper.properties",
};
const template = Object.fromEntries(
  Object.entries(nativeFiles).map(([key, file]) => [
    key,
    NodeChildProcess.execFileSync("tar", ["-xOf", templateArchive, `package/android/${file}`], {
      encoding: "utf8",
    }),
  ]),
);
const projectRoots = [];

afterEach(() => {
  for (const root of projectRoots.splice(0)) NodeFS.rmSync(root, { recursive: true, force: true });
});

async function applyMirrors(input = template) {
  const projectRoot = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "android-mirrors-"));
  projectRoots.push(projectRoot);
  for (const [key, file] of Object.entries(nativeFiles)) {
    const target = NodePath.join(projectRoot, "android", file);
    NodeFS.mkdirSync(NodePath.dirname(target), { recursive: true });
    NodeFS.writeFileSync(target, input[key]);
  }
  await compileModsAsync(withAndroidDependencyMirrors({ name: "T3 Code", slug: "t3code" }), {
    projectRoot,
    platforms: ["android"],
  });
  return Object.fromEntries(
    Object.entries(nativeFiles).map(([key, file]) => [
      key,
      NodeFS.readFileSync(NodePath.join(projectRoot, "android", file), "utf8"),
    ]),
  );
}

function expectMirrorsBeforeOfficial(contents) {
  const googleMirror = contents.indexOf("https://maven.aliyun.com/repository/google");
  const centralMirror = contents.indexOf("https://maven.aliyun.com/repository/central");
  const pluginMirror = contents.indexOf("https://maven.aliyun.com/repository/gradle-plugin");
  expect(googleMirror).toBeGreaterThanOrEqual(0);
  expect(centralMirror).toBeGreaterThan(googleMirror);
  expect(pluginMirror).toBeGreaterThan(centralMirror);
  expect(contents.indexOf("google()")).toBeGreaterThan(pluginMirror);
  expect(contents.indexOf("mavenCentral()")).toBeGreaterThan(pluginMirror);
}

describe("withAndroidDependencyMirrors", () => {
  it("在 Expo 模板的依赖和插件入口优先使用镜像，并保留官方源与 JitPack", async () => {
    const result = await applyMirrors();
    for (const scope of ["buildscript", "allprojects"]) {
      expectMirrorsBeforeOfficial(result.build.split(`${scope} {`)[1]);
    }
    expectMirrorsBeforeOfficial(result.settings);
    expect(result.settings.indexOf("gradlePluginPortal()")).toBeGreaterThan(
      result.settings.indexOf("https://maven.aliyun.com/repository/gradle-plugin"),
    );
    expect(result.build).toContain("maven { url 'https://www.jitpack.io' }");
    expect(result.build).toContain("classpath('com.android.tools.build:gradle')");
    expect(result.settings).toContain("includeBuild(reactNativeGradlePlugin)");
    expect(result.settings).toContain("includeBuild(expoPluginsPath)");
    expect(result.wrapper).toContain(
      "distributionUrl=https\\://mirrors.huaweicloud.com/gradle/gradle-9.4.1-bin.zip",
    );
    expect(result.wrapper).toContain(
      "distributionSha256Sum=2ab2958f2a1e51120c326cad6f385153bb11ee93b3c216c5fccebfdfbb7ec6cb",
    );
    expect(result.wrapper).toContain("validateDistributionUrl=true");
    expect(await applyMirrors(result)).toEqual(result);
  });

  it("在模板升级 Gradle 后要求重新核实镜像和校验值", async () => {
    await expect(
      applyMirrors({ ...template, wrapper: template.wrapper.replace("9.4.1", "9.5.0") }),
    ).rejects.toThrow("Gradle 版本已变更");
  });

  it("在仓库锚点变化后明确报错", async () => {
    await expect(
      applyMirrors({
        ...template,
        build: template.build.replace("allprojects {", "subprojects {"),
      }),
    ).rejects.toThrow("找不到allprojects.repositories");
  });
});
