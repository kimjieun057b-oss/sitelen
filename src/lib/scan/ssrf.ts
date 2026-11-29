import { isIP } from "node:net";
import { lookup } from "node:dns/promises";

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfBlockedError";
  }
}

function ipv4ToInt(ip: string): number {
  return ip
    .split(".")
    .reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;
}

function isPrivateIpv4(ip: string): boolean {
  const value = ipv4ToInt(ip);
  const ranges: Array<[string, number]> = [
    ["0.0.0.0", 8],
    ["10.0.0.0", 8],
    ["100.64.0.0", 10],
    ["127.0.0.0", 8],
    ["169.254.0.0", 16],
    ["172.16.0.0", 12],
    ["192.0.0.0", 24],
    ["192.0.2.0", 24],
    ["192.168.0.0", 16],
    ["198.18.0.0", 15],
    ["198.51.100.0", 24],
    ["203.0.113.0", 24],
    ["224.0.0.0", 4],
    ["240.0.0.0", 4],
  ];
  return ranges.some(([base, prefix]) => {
    const baseInt = ipv4ToInt(base);
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    return (value & mask) === (baseInt & mask);
  });
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd")) {
    return true;
  }
  const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIpv4(mapped[1]);
  return false;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) return isPrivateIpv6(ip);
  return true; // unrecognized format: fail closed
}

async function assertHostIsPublic(hostname: string): Promise<void> {
  if (isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new SsrfBlockedError(`허용되지 않는 IP 주소입니다: ${hostname}`);
    }
    return;
  }

  const lower = hostname.toLowerCase();
  if (lower === "localhost" || lower.endsWith(".localhost")) {
    throw new SsrfBlockedError("localhost는 진단할 수 없습니다.");
  }

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new SsrfBlockedError(`호스트를 확인할 수 없습니다: ${hostname}`);
  }

  if (addresses.length === 0) {
    throw new SsrfBlockedError(`호스트를 확인할 수 없습니다: ${hostname}`);
  }

  for (const { address } of addresses) {
    if (isPrivateOrReservedIp(address)) {
      throw new SsrfBlockedError(`사설/예약 IP로 연결되는 호스트는 허용되지 않습니다: ${hostname} -> ${address}`);
    }
  }
}

const MAX_REDIRECTS = 5;

/**
 * Validates the scheme, resolves and re-validates every hop of the redirect
 * chain, and returns the final URL that is safe to navigate a browser to.
 *
 * This is a pre-flight check only: it does not fully close the TOCTOU gap
 * between this lookup and the browser's own navigation-time DNS resolution.
 * Full network-level isolation is tracked separately (HARNESS_GUIDE.md 2단계).
 */
export async function resolveValidatedUrl(rawUrl: string): Promise<string> {
  let current: URL;
  try {
    current = new URL(rawUrl);
  } catch {
    throw new SsrfBlockedError("올바른 URL 형식이 아닙니다.");
  }

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (current.protocol !== "http:" && current.protocol !== "https:") {
      throw new SsrfBlockedError(`허용되지 않는 스킴입니다: ${current.protocol}`);
    }

    await assertHostIsPublic(current.hostname);

    if (hop === MAX_REDIRECTS) {
      throw new SsrfBlockedError("리다이렉트 횟수가 너무 많습니다.");
    }

    const response = await fetch(current, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });

    const isRedirect = response.status >= 300 && response.status < 400;
    const location = response.headers.get("location");
    if (!isRedirect || !location) {
      return current.toString();
    }

    current = new URL(location, current);
  }

  throw new SsrfBlockedError("리다이렉트 처리에 실패했습니다.");
}
