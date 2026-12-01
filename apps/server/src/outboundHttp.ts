import * as NodeModule from "node:module";
import * as NodeNet from "node:net";

import type * as Undici from "undici";

// undici is external to the CLI bundle; Node single-executables can load it from disk only with require.
const requireUndici = NodeModule.createRequire(import.meta.url);

/** Node 26 bundles h2-capable undici 8; Node 22/24 and Electron stay on HTTP/1.1 with 6/7. */
export const builtinFetchUsesHttp2 = (bundledUndiciVersion: string | undefined) =>
  Number.parseInt(bundledUndiciVersion ?? "", 10) >= 8;

/**
 * Whether a local HTTP proxy is listening on a port. A short TCP connect is enough: setting
 * HTTP_PROXY for a port nothing listens on would break every outbound request.
 */
export function localProxyIsListening(port: number, host = "127.0.0.1"): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = NodeNet.connect({ host, port });
    const done = (listening: boolean) => {
      socket.destroy();
      resolve(listening);
    };
    socket.setTimeout(500, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
    socket.once("timeout", () => done(false));
  });
}

/**
 * Use a local proxy when one is up, otherwise leave the network untouched. Call before any
 * outbound fetch. Only fills in proxy variables the user has not set, so an explicit
 * HTTP_PROXY/HTTPS_PROXY (including an empty one meaning "no proxy") always wins.
 */
export async function useLocalProxyWhenAvailable(
  port: number,
  env: NodeJS.ProcessEnv = process.env,
  isListening: (port: number) => Promise<boolean> = localProxyIsListening,
): Promise<"enabled" | "unavailable" | "configured"> {
  if (
    env.HTTP_PROXY !== undefined ||
    env.HTTPS_PROXY !== undefined ||
    env.ALL_PROXY !== undefined
  ) {
    return "configured";
  }
  if (!(await isListening(port))) return "unavailable";
  const proxyUrl = `http://127.0.0.1:${port}`;
  env.HTTP_PROXY = proxyUrl;
  env.HTTPS_PROXY = proxyUrl;
  // Loopback must stay direct: the backend talks to its own services (MCP, local models, ACP)
  // over localhost, and EnvHttpProxyAgent proxies loopback unless NO_PROXY excludes it.
  const loopback = ["localhost", "127.0.0.1", "::1"];
  for (const name of ["NO_PROXY", "no_proxy"] as const) {
    const existing =
      env[name]
        ?.split(",")
        .map((part) => part.trim())
        .filter(Boolean) ?? [];
    env[name] = [...new Set([...existing, ...loopback])].join(",");
  }
  // Node reads this flag at startup; setting it here lets EnvHttpProxyAgent take the variables.
  env.NODE_USE_ENV_PROXY = "1";
  const undici = requireUndici("undici") as typeof Undici;
  undici.setGlobalDispatcher(
    new undici.EnvHttpProxyAgent({
      allowH2: false,
      clientFactory: (origin) => new undici.Pool(origin, { allowH2: false }),
    }),
  );
  return "enabled";
}

/** Preserves the EnvHttpProxyAgent installed by --use-env-proxy / NODE_USE_ENV_PROXY. */
export function installHttp1FetchDispatcher(): void {
  const undici = requireUndici("undici") as typeof Undici;
  // Node's agent comes from its internal undici copy, so `instanceof` against the npm class is false.
  const usesEnvProxy = undici.getGlobalDispatcher().constructor.name === "EnvHttpProxyAgent";
  undici.setGlobalDispatcher(
    usesEnvProxy
      ? new undici.EnvHttpProxyAgent({
          allowH2: false,
          // ProxyAgent's connector forces h2 and ignores allowH2; replace it for HTTPS proxies.
          clientFactory: (origin) => new undici.Pool(origin, { allowH2: false }),
        })
      : new undici.Agent({ allowH2: false }),
  );
}

/** Avoids uncaught idle-timeout errors on h2 streams (https://github.com/nodejs/undici/issues/5936). */
export function keepOutboundFetchOnHttp1(): void {
  if (builtinFetchUsesHttp2(process.versions.undici)) installHttp1FetchDispatcher();
}

// @types/node does not declare setTypeOfService yet.
type TypeOfServiceSocket = {
  setTypeOfService?: (this: NodeNet.Socket, typeOfService: number) => NodeNet.Socket;
};

// Bundled undici calls this from a socket callback without catching. On macOS,
// EINVAL after a peer reset must not exit the server over an optional QoS hint.
export function ignoreMacosTypeOfServiceEinval(
  // oxlint-disable-next-line t3code/no-global-process-runtime -- Runs before ACP dispatch without loading the Effect graph.
  platform = process.platform,
  socketPrototype: TypeOfServiceSocket = NodeNet.Socket.prototype as TypeOfServiceSocket,
): void {
  if (platform !== "darwin") return;
  const setTypeOfService = socketPrototype.setTypeOfService;
  if (typeof setTypeOfService !== "function") return;
  socketPrototype.setTypeOfService = function (...args) {
    try {
      return setTypeOfService.apply(this, args);
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "EINVAL") return this;
      throw error;
    }
  };
}

/**
 * Node's 250 ms Happy Eyeballs attempt timeout abandons a working-but-slow IPv4
 * connect when IPv6 is advertised but unroutable, which broke the ACP registry
 * fetch. A larger `--network-family-autoselection-attempt-timeout` still wins.
 */
export function extendConnectionAttemptTimeout(): void {
  NodeNet.setDefaultAutoSelectFamilyAttemptTimeout(
    Math.max(NodeNet.getDefaultAutoSelectFamilyAttemptTimeout(), 1_000),
  );
}
