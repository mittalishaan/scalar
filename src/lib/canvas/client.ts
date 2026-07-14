import { isAllowedCanvasBaseUrl } from "@/constants/institutions";
import { CanvasError } from "@/lib/canvas/errors";
import type { CanvasConnection } from "@/types/domain";

interface RequestOptions {
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
  maxRetries?: number;
}

const sleep = (milliseconds: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timeout = setTimeout(resolve, milliseconds);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timeout);
        reject(new CanvasError("cancelled", "Canvas request cancelled."));
      },
      { once: true },
    );
  });

const requestError = (status: number, retryAfter: number | undefined): CanvasError => {
  if (status === 401) return new CanvasError("invalid-token", "Canvas rejected the credential.");
  if (status === 403) return new CanvasError("permission-denied", "Canvas denied this request.");
  if (status === 429) return new CanvasError("rate-limited", "Canvas rate limit reached.", retryAfter);
  if (status >= 500) return new CanvasError("service-unavailable", "Canvas is temporarily unavailable.");
  return new CanvasError("unexpected-response", "Canvas returned an unexpected response.");
};

const parseNextLink = (header: string | null): string | null => {
  if (!header) return null;
  const part = header.split(",").find((value) => /rel=["']?next["']?/.test(value));
  return part?.match(/<([^>]+)>/)?.[1] ?? null;
};

export class CanvasApiClient {
  constructor(
    private readonly connection: CanvasConnection,
    private readonly getToken: () => Promise<string | null>,
  ) {}

  private apiUrl(path: string, query?: URLSearchParams): string {
    if (!isAllowedCanvasBaseUrl(this.connection.canvasBaseUrl)) {
      throw new CanvasError("invalid-domain", "Canvas domain is not allowlisted.");
    }
    const base = new URL(this.connection.canvasBaseUrl);
    const url = new URL(`/api/v1/${path.replace(/^\//, "")}`, base.origin);
    if (query) url.search = query.toString();
    return url.toString();
  }

  private async requestUrl<T>(url: string, options: RequestOptions = {}): Promise<{
    value: T;
    next: string | null;
  }> {
    const requestOrigin = new URL(url).origin;
    const allowedOrigin = new URL(this.connection.canvasBaseUrl).origin;
    if (requestOrigin !== allowedOrigin) {
      throw new CanvasError("invalid-domain", "Canvas pagination changed to an untrusted domain.");
    }
    const token = await this.getToken();
    if (!token) throw new CanvasError("expired-token", "Canvas credential is unavailable.");
    const retries = options.maxRetries ?? 2;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const timeoutController = new AbortController();
      const timeout = setTimeout(() => timeoutController.abort(), options.timeoutMs ?? 15_000);
      const abort = (): void => timeoutController.abort();
      options.signal?.addEventListener("abort", abort, { once: true });
      try {
        const response = await fetch(url, {
          headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
          signal: timeoutController.signal,
        });
        const retryAfterHeader = response.headers.get("retry-after");
        const retryAfter = retryAfterHeader ? Number(retryAfterHeader) : undefined;
        if (!response.ok) {
          const error = requestError(response.status, retryAfter);
          if ((response.status === 429 || response.status >= 500) && attempt < retries) {
            await sleep(Math.min((retryAfter ?? 2 ** attempt) * 1_000, 8_000), options.signal);
            continue;
          }
          throw error;
        }
        let value: T;
        try {
          value = (await response.json()) as T;
        } catch {
          throw new CanvasError("unexpected-response", "Canvas returned invalid JSON.");
        }
        return { value, next: parseNextLink(response.headers.get("link")) };
      } catch (error) {
        if (error instanceof CanvasError) throw error;
        if (options.signal?.aborted) throw new CanvasError("cancelled", "Canvas request cancelled.");
        if (attempt < retries) {
          await sleep(500 * 2 ** attempt, options.signal);
          continue;
        }
        throw new CanvasError("network-unavailable", "Canvas network request failed.");
      } finally {
        clearTimeout(timeout);
        options.signal?.removeEventListener("abort", abort);
      }
    }
    throw new CanvasError("network-unavailable", "Canvas network request failed.");
  }

  async get<T>(path: string, query?: URLSearchParams, options?: RequestOptions): Promise<T> {
    const result = await this.requestUrl<T>(this.apiUrl(path, query), options);
    return result.value;
  }

  async getAll<T>(path: string, query = new URLSearchParams(), options?: RequestOptions): Promise<T[]> {
    query.set("per_page", "100");
    let next: string | null = this.apiUrl(path, query);
    const items: T[] = [];
    while (next) {
      const result: { value: T[]; next: string | null } = await this.requestUrl<T[]>(next, options);
      if (!Array.isArray(result.value)) {
        throw new CanvasError("unexpected-response", "Canvas list response was invalid.");
      }
      items.push(...result.value);
      next = result.next;
    }
    return items;
  }
}
