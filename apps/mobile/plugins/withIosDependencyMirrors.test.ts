import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { compileModsAsync } from "expo/config-plugins";
import { afterEach, expect, it } from "vite-plus/test";

import withIosDependencyMirrors from "./withIosDependencyMirrors.cjs";

const projectRoots: string[] = [];

afterEach(() => {
  for (const root of projectRoots.splice(0)) NodeFS.rmSync(root, { recursive: true, force: true });
});

async function transformPodfile(contents: string) {
  const projectRoot = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "ios-dependency-mirrors-"));
  projectRoots.push(projectRoot);
  const podfilePath = NodePath.join(projectRoot, "ios/Podfile");
  NodeFS.mkdirSync(NodePath.dirname(podfilePath), { recursive: true });
  NodeFS.writeFileSync(podfilePath, contents);
  await compileModsAsync(withIosDependencyMirrors({ name: "T3 Code", slug: "t3code" }), {
    projectRoot,
    platforms: ["ios"],
  });
  return NodeFS.readFileSync(podfilePath, "utf8");
}

it.each(["\n", "\r\n"])(
  "保留私有源和 Pod 下载地址，并在重复生成时稳定配置公共 Specs 源（换行符 %j）",
  async (newline) => {
    const body = [
      "source 'https://example.com/private/Specs.git'",
      "target 'T3CodePreview' do",
      "  pod 'PrivatePod', :git => 'https://example.com/private/Pod.git', :tag => '1.0.0'",
      "end",
      "",
    ].join(newline);
    const contents = [
      'source "https://cdn.cocoapods.org"',
      "source('https://mirrors.tuna.tsinghua.edu.cn/git/CocoaPods/Specs.git/') # 保留现有说明",
      body,
    ].join(newline);

    const once = await transformPodfile(contents);
    expect(once.split(newline).slice(1, 3)).toEqual([
      "source 'https://mirrors.tuna.tsinghua.edu.cn/git/CocoaPods/Specs.git'",
      "source 'https://cdn.cocoapods.org/'",
    ]);
    expect(once).toContain(`# 保留现有说明${newline}${body}`);
    expect(once.match(/^source .*tuna.*$/gm)).toHaveLength(1);
    expect(once.match(/^source .*cdn\.cocoapods.*$/gm)).toHaveLength(1);
    expect(await transformPodfile(once)).toBe(once);
  },
);
