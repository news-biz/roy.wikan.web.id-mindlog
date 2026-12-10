import workerScriptRaw from '../../worker.js?raw';

const DISMISS_KEY_PREFIX = 'devlog_worker_update_dismissed_v1';

function extractWorkerVersionFromSource(source: string): string {
  const m = source.match(/const\s+WORKER_SCRIPT_VERSION\s*=\s*['"]([^'"]+)['"]/);
  return m?.[1]?.trim() || '2026-12-10.og-seo-v2';
}

export const EXPECTED_WORKER_VERSION = extractWorkerVersionFromSource(workerScriptRaw);

export function getWorkerScriptSource(): string {
  return workerScriptRaw.trimEnd() + '\n';
}

function normalizeWorkerUrl(workerUrl: string): string {
  return workerUrl.trim().replace(/\/+$/, '');
}

function buildDismissStorageKey(workerUrl: string, version: string): string {
  return `${DISMISS_KEY_PREFIX}::${normalizeWorkerUrl(workerUrl).toLowerCase()}::${version}`;
}

export function isWorkerAlertDismissed(workerUrl: string, version = EXPECTED_WORKER_VERSION): boolean {
  if (typeof window === 'undefined') return false;
  const clean = normalizeWorkerUrl(workerUrl);
  if (!clean) return false;
  try {
    return window.localStorage.getItem(buildDismissStorageKey(clean, version)) === '1';
  } catch {
    return false;
  }
}

export function dismissWorkerAlert(workerUrl: string, version = EXPECTED_WORKER_VERSION): void {
  if (typeof window === 'undefined') return;
  const clean = normalizeWorkerUrl(workerUrl);
  if (!clean) return;
  try {
    window.localStorage.setItem(buildDismissStorageKey(clean, version), '1');
  } catch {
    // ignore storage errors
  }
}

export type WorkerSyncReason =
  | 'up-to-date'
  | 'missing-version'
  | 'version-mismatch'
  | 'unreachable';

export interface WorkerSyncCheckResult {
  upToDate: boolean;
  reason: WorkerSyncReason;
  remoteVersion: string | null;
  expectedVersion: string;
  errorDetail?: string;
}

export async function checkWorkerSyncStatus(workerUrl: string): Promise<WorkerSyncCheckResult> {
  const clean = normalizeWorkerUrl(workerUrl);
  if (!clean) {
    return {
      upToDate: false,
      reason: 'unreachable',
      remoteVersion: null,
      expectedVersion: EXPECTED_WORKER_VERSION,
      errorDetail: 'Worker URL kosong',
    };
  }

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer =
      controller && typeof window !== 'undefined'
        ? window.setTimeout(() => controller.abort(), 6500)
        : null;

    let res: Response;
    try {
      res = await fetch(`${clean}/api/health?t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        signal: controller?.signal,
      });
    } finally {
      if (timer !== null && typeof window !== 'undefined') {
        window.clearTimeout(timer);
      }
    }

    if (!res.ok) {
      return {
        upToDate: false,
        reason: 'unreachable',
        remoteVersion: null,
        expectedVersion: EXPECTED_WORKER_VERSION,
        errorDetail: `HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as { ok?: boolean; version?: unknown };
    const remoteVersion =
      typeof data?.version === 'string' && data.version.trim()
        ? data.version.trim()
        : null;

    if (!remoteVersion) {
      return {
        upToDate: false,
        reason: 'missing-version',
        remoteVersion: null,
        expectedVersion: EXPECTED_WORKER_VERSION,
      };
    }

    if (remoteVersion !== EXPECTED_WORKER_VERSION) {
      return {
        upToDate: false,
        reason: 'version-mismatch',
        remoteVersion,
        expectedVersion: EXPECTED_WORKER_VERSION,
      };
    }

    return {
      upToDate: true,
      reason: 'up-to-date',
      remoteVersion,
      expectedVersion: EXPECTED_WORKER_VERSION,
    };
  } catch (err) {
    return {
      upToDate: false,
      reason: 'unreachable',
      remoteVersion: null,
      expectedVersion: EXPECTED_WORKER_VERSION,
      errorDetail: err instanceof Error ? err.message : 'Network/CORS error',
    };
  }
}
