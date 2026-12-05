const { withPodfile } = require("expo/config-plugins");

const MARKER = "# 国内镜像仅覆盖 CocoaPods Specs，源码和二进制仍按 Podspec 地址下载。";
const MANAGED_SOURCE =
  /^[ \t]*source[ \t]*(?:\([ \t]*)?(['"])(https:\/\/mirrors\.tuna\.tsinghua\.edu\.cn\/git\/CocoaPods\/Specs\.git\/?|https:\/\/cdn\.cocoapods\.org\/?)\1[ \t]*\)?[ \t]*(#[^\r\n]*)?$/;

module.exports = function withIosDependencyMirrors(config) {
  return withPodfile(config, (nextConfig) => {
    const contents = nextConfig.modResults.contents;
    const newline = contents.includes("\r\n") ? "\r\n" : "\n";
    const lines = contents.split(/\r?\n/).flatMap((line) => {
      if (line.trim() === MARKER) return [];
      const source = MANAGED_SOURCE.exec(line);
      if (!source) return [line];
      return source[3] ? [source[3]] : [];
    });
    while (lines[0]?.trim() === "") lines.shift();

    nextConfig.modResults.contents = [
      MARKER,
      "source 'https://mirrors.tuna.tsinghua.edu.cn/git/CocoaPods/Specs.git'",
      "source 'https://cdn.cocoapods.org/'",
      "",
      ...lines,
    ].join(newline);
    return nextConfig;
  });
};
