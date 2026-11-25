// Docker Desktop first: the target group starts Dreck there, not in a terminal
export const START_METHODS = ['desktop', 'run', 'compose', 'kubernetes'] as const;

export type StartMethod = (typeof START_METHODS)[number];

export const DEFAULT_START_METHOD: StartMethod = 'desktop';

/** How each way starts Dreck, as in the README; lets the user recognise their own setup. */
export const START_COMMANDS: Record<StartMethod, string> = {
  desktop: 'ghcr.io/julianhandl/dreck',
  run: 'docker run -d --name dreck -p 127.0.0.1:3000:3000 -v dreck-data:/data ghcr.io/julianhandl/dreck',
  compose: 'docker compose up -d',
  kubernetes: 'ghcr.io/julianhandl/dreck',
};

/** Commands that show the log, per way of starting Dreck (none for Docker Desktop). */
export const LOG_COMMANDS: Record<
  StartMethod,
  { command: string; otherNameCommand?: string } | null
> = {
  desktop: null,
  run: { command: 'docker logs dreck', otherNameCommand: 'docker ps' },
  compose: { command: 'docker compose logs app' },
  kubernetes: { command: 'kubectl logs deployment/dreck' },
};
