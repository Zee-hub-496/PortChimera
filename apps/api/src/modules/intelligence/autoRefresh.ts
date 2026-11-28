import type { EnergyService } from './energyService.ts';
import type { NewsService } from './newsService.ts';

export const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export interface AutoRefreshDeps {
  news: Pick<NewsService, 'getNews'>;
  energy: Pick<EnergyService, 'getEnergy'>;
  intervalMs?: number;
  logger?: { warn(...a: unknown[]): void };
}

export interface AutoRefresh {
  /** Runs one round now. Resolves when both services have answered. Never rejects. */
  tick(): Promise<void>;
  stop(): void;
}

/**
 * Keeps the news and energy caches warm without anyone opening a page or running a command.
 * Each round only asks the services for their data: they decide by themselves whether the cache is
 * still fresh (news 15 minutes, energy 6 hours), spread requests out and fall back after failures,
 * so a short interval here does not mean more calls to GDELT or EIA. The timer does not keep the
 * process alive.
 */
export function startAutoRefresh(deps: AutoRefreshDeps): AutoRefresh {
  const logger = deps.logger ?? console;
  let running: Promise<void> | null = null;

  const round = async (): Promise<void> => {
    for (const [name, call] of [
      ['news', () => deps.news.getNews()],
      ['energy', () => deps.energy.getEnergy()],
    ] as const) {
      try {
        await call();
      } catch (err) {
        logger.warn('auto_refresh_failed', {
          target: name,
          error: err instanceof Error ? err.name : 'Error',
        });
      }
    }
  };

  const tick = (): Promise<void> => {
    running ??= round().finally(() => {
      running = null;
    });
    return running;
  };

  void tick();
  const timer = setInterval(() => void tick(), deps.intervalMs ?? AUTO_REFRESH_INTERVAL_MS);
  timer.unref();
  return { tick, stop: () => clearInterval(timer) };
}
