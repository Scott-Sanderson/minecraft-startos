import type { healthFns } from '@start9labs/start-sdk'
import { StringDecoder } from 'node:string_decoder'
import { i18n } from './i18n'

const WINDOW_15M = 15 * 60
const WINDOW_5M = 5 * 60
const ANSI_RE = /\x1b\[[0-9;]*[A-Za-z]/g
const CHAT_RE =
  /\/INFO\](?: \[[^\]]+\])?: (?:\[Not Secure\] )?(?:<[^>]+>|\[[^\]]+\]|\* )/
const JAVA_OPTIONS_RE = /^Picked up JAVA_TOOL_OPTIONS/
const BOOT_RE = /^\[init\] Image info: /
const LAG_RE = /Can't keep up!/
const ERROR_RE = /\/ERROR\]|\tERROR\t/
const WARN_RE = /\/WARN\]/

const BENIGN = [
  // NeoForge's KQueue appender does not run on Linux.
  /An exception occurred processing Appender/,
  /io\.netty\.channel\.kqueue/,
  /Only supported on OSX\/BSD/,
  /uses unexpected schema/,
  /Advanced terminal features are not available/,
  /Missing data pack mod_data/,
  /Minecraft Services Discovery/,
  /Services are unavailable/,
]

const seriousRules = [
  {
    category: 'crash',
    pattern:
      /Encountered an unexpected exception|Exception in server tick loop|This crash report has been saved to|Considering it to be crashed|Failed to start the minecraft server|can't proceed with server load|Incompatible mods found|Mod resolution failed|Loading errors encountered|Mod loading has failed|Took too long, so killing server process/,
    startupFailure: true,
    describe: (line: string) =>
      i18n('The server crashed in the last 15 minutes: ${line}', { line }),
  },
  {
    category: 'memory',
    pattern: /java\.lang\.OutOfMemoryError|Cannot allocate memory/,
    startupFailure: true,
    describe: (line: string) =>
      i18n(
        'The server ran out of memory. Choose a larger memory profile in Configure Server. ${line}',
        { line },
      ),
  },
  {
    category: 'disk',
    pattern:
      /No space left on device|Read-only file system|Failed to (?:save|store|read) chunk|Couldn't (?:save|read) chunk|Failed to save (?:level|player data)|is truncated/i,
    startupFailure: false,
    describe: (line: string) =>
      i18n('Disk or world save error: ${line}', { line }),
  },
] as const

type SeriousCategory = (typeof seriousRules)[number]['category']

const summarize = (line: string) => {
  const cleaned = line.replace(/\s+/g, ' ').trim()
  return cleaned.length > 200 ? `${cleaned.slice(0, 197)}...` : cleaned
}

type MilestoneRule = readonly [RegExp, (match: RegExpMatchArray) => string]

const milestones: readonly MilestoneRule[] = [
  [/\[init\] Resolving type given/, () => i18n('Preparing server files')],
  [
    /\[mc-image-helper\].*Download/,
    () => i18n('Downloading server files and mods'),
  ],
  [
    /\[mc-image-helper\].*(?:modpack|mrpack)/i,
    () => i18n('Installing modpack'),
  ],
  [
    /Running NeoForge (\S+) installer/,
    ([, build]) => i18n('Installing NeoForge ${build}', { build }),
  ],
  [
    /\[init\] (?:Starting the Minecraft server|Using Forge supplied run\.sh)/,
    () => i18n('Launching Java'),
  ],
  [
    /Installing Fabric Loader ([^\s(]+)/,
    ([, build]) => i18n('Installing Fabric Loader ${build}', { build }),
  ],
  [/Mod List:|NeoForge mod loading/, () => i18n('Loading mods')],
  [
    /Loading (\d+) mods:/,
    ([, count]) => i18n('Loading ${count} mods', { count }),
  ],
  [
    /Starting minecraft server version (\S+)/,
    ([, version]) => i18n('Starting Minecraft ${version}', { version }),
  ],
  [
    /Preparing level "([^"]+)"/,
    ([, name]) => i18n('Loading world "${name}"', { name }),
  ],
  [
    /Preparing spawn area: (?<percent>\d+)%/,
    ([, percent]) => i18n('Preparing spawn area (${percent}%)', { percent }),
  ],
  [
    /Done \(([\d.]+)s\)!/,
    ([, seconds]) =>
      i18n('Started in ${seconds}s, waiting for RCON', { seconds }),
  ],
]

type Milestone = { step: number; percent: number; message: string }

const milestoneFor = (line: string): Milestone | null => {
  for (let step = milestones.length - 1; step >= 0; step--) {
    const [pattern, message] = milestones[step]
    const match = line.match(pattern)
    if (match) {
      return {
        step,
        percent: Number(match.groups?.percent ?? 0),
        message: message(match),
      }
    }
  }
  return null
}

const CONTEXT_BEFORE = 20
const CONTEXT_AFTER = 40
const CONTEXT_MAX_BYTES = 8_000
const TRACE_DELAY_MS = 5_000
const PARTIAL_LINE_MAX_CHARS = 8_192

const clipUtf8 = (text: string, limit: number) =>
  Buffer.byteLength(text) <= limit
    ? text
    : new StringDecoder().write(Buffer.from(text).subarray(0, limit))

const watchOutput = (
  stream: NodeJS.WriteStream,
  inspect: (line: string) => void,
) => {
  let decoder = new StringDecoder()
  let partial = ''
  return {
    onChunk: (chunk: Buffer | string) => {
      stream.write(chunk)
      const text = typeof chunk === 'string' ? chunk : decoder.write(chunk)
      const lines = (partial + text).split(/\r\n?|\n/)
      partial = (lines.pop() ?? '').slice(0, PARTIAL_LINE_MAX_CHARS)
      for (const line of lines) {
        const raw = line.replace(ANSI_RE, '').trimEnd()
        if (raw) inspect(raw)
      }
    },
    reset: () => {
      decoder = new StringDecoder()
      partial = ''
    },
  }
}

class ServerBoot {
  readonly priorLines: string[] = []
  private readonly startedAt = performance.now()
  private progress: Milestone | null = null
  private crash: string | null = null
  private ready = false

  constructor(private readonly gracePeriod: number) {}

  observeStartup(line: string, failed: boolean) {
    if (this.ready || this.crash) return
    if (failed) {
      this.crash = summarize(line)
      return
    }
    const next = milestoneFor(line)
    if (
      next &&
      (!this.progress ||
        next.step > this.progress.step ||
        (next.step === this.progress.step &&
          next.percent >= this.progress.percent))
    ) {
      this.progress = next
    }
  }

  remember(line: string) {
    this.priorLines.push(line)
    if (this.priorLines.length > CONTEXT_BEFORE) this.priorLines.shift()
  }

  markReady() {
    this.ready = true
  }

  /** Progress applies only before readiness and within the startup grace period. */
  unavailable(message: string): healthFns.HealthCheckResult {
    if (this.crash && !this.ready) {
      return {
        result: 'failure',
        message: i18n('The server stopped while starting: ${line}', {
          line: this.crash,
        }),
      }
    }
    if (!this.ready && performance.now() - this.startedAt < this.gracePeriod) {
      return { result: 'starting', message: this.progress?.message ?? message }
    }
    return { result: 'failure', message }
  }
}

/** Counts one-second buckets without retaining individual log events. */
class RecentCount {
  private readonly buckets: { second: number; count: number }[] = []
  latestLine = ''

  constructor(private readonly seconds: number) {}

  record(second: number, line: string) {
    this.latestLine = summarize(line)
    const slot = second % this.seconds
    const bucket = this.buckets[slot]
    if (bucket?.second === second) bucket.count++
    else this.buckets[slot] = { second, count: 1 }
  }

  count(second: number) {
    return this.buckets.reduce(
      (total, bucket) =>
        total + (bucket.second > second - this.seconds ? bucket.count : 0),
      0,
    )
  }
}

type Incident = { time: number; line: string }
type PendingNotice = {
  boot: ServerBoot
  first: Incident
  before: string
  match: string
  after: string[]
}

const notificationDetails = ({ before, match, after }: PendingNotice) => {
  const context = clipUtf8(
    [before, match, ...after].filter(Boolean).join('\n'),
    CONTEXT_MAX_BYTES,
  )
  return [
    '### Matching log line',
    '```',
    match.replaceAll('```', "'''"),
    '```',
    '',
    '### Log around it',
    '```',
    context.replaceAll('```', "'''"),
    '```',
    '',
    'The full log is under Logs on this service.',
  ].join('\n')
}

export class ServerLogMonitor {
  private readonly serious = new Map<SeriousCategory, Incident>()
  // Retain each category's first incident until delivery; null marks delivery.
  private readonly notices = new Map<SeriousCategory, PendingNotice | null>()
  private readonly errors = new RecentCount(WINDOW_15M)
  private readonly warnings = new RecentCount(WINDOW_15M)
  private readonly lag = new RecentCount(WINDOW_5M)

  private currentBoot: ServerBoot | undefined
  private readonly stderr = watchOutput(process.stderr, (line) =>
    this.inspect(line),
  )
  readonly onStderr = this.stderr.onChunk
  readonly onStdout = watchOutput(process.stdout, (line) =>
    this.inspectStdout(line),
  ).onChunk

  constructor(private readonly gracePeriod: number) {}

  get boot() {
    return (this.currentBoot ??= new ServerBoot(this.gracePeriod))
  }

  private inspectStdout(raw: string) {
    if (BOOT_RE.test(raw)) {
      // Boot headers reset startup state, not health history or pending notices.
      this.currentBoot = new ServerBoot(this.gracePeriod)
      this.stderr.reset()
    }
    this.inspect(raw)
  }

  private inspect(raw: string) {
    const line = raw.trimStart()
    if (CHAT_RE.test(line) || JAVA_OPTIONS_RE.test(line)) return

    const boot = this.boot
    const detail = clipUtf8(raw, CONTEXT_MAX_BYTES)
    for (const notice of this.notices.values()) {
      if (notice?.boot === boot && notice.after.length < CONTEXT_AFTER) {
        notice.after.push(detail)
      }
    }

    const now = Date.now()
    const serious = seriousRules.filter(({ pattern }) => pattern.test(line))
    boot.observeStartup(
      line,
      serious.some(({ startupFailure }) => startupFailure),
    )
    if (serious.length) {
      const incident = { time: now, line: summarize(line) }
      for (const { category } of serious) {
        this.serious.set(category, incident)
        if (!this.notices.has(category)) {
          this.notices.set(category, {
            boot,
            first: incident,
            before: clipUtf8(boot.priorLines.join('\n'), CONTEXT_MAX_BYTES / 4),
            match: clipUtf8(detail, CONTEXT_MAX_BYTES / 4),
            after: [],
          })
        }
      }
    } else if (!BENIGN.some((pattern) => pattern.test(line))) {
      this.recordOther(line, Math.floor(now / 1_000))
    }
    boot.remember(detail)
  }

  private recordOther(line: string, second: number) {
    if (LAG_RE.test(line)) this.lag.record(second, line)
    else if (ERROR_RE.test(line)) this.errors.record(second, line)
    else if (WARN_RE.test(line)) this.warnings.record(second, line)
  }

  health(): healthFns.HealthCheckResult {
    const now = Date.now()
    for (const { category, describe } of seriousRules) {
      const latest = this.serious.get(category)
      if (latest && now - latest.time < WINDOW_15M * 1_000) {
        return { result: 'failure', message: describe(latest.line) }
      }
    }
    const second = Math.floor(now / 1_000)
    const errors = this.errors.count(second)
    if (errors >= 5) {
      return {
        result: errors >= 20 ? 'failure' : 'loading',
        message: i18n(
          '${count} errors in the last 15 minutes. Latest: ${line}',
          {
            count: errors,
            line: this.errors.latestLine,
          },
        ),
      }
    }
    const lag = this.lag.count(second)
    if (lag >= 3) {
      return {
        result: 'loading',
        message: i18n(
          'The server fell behind ${count} times in 5 minutes. Give it more memory or lower the view distance. ${line}',
          { count: lag, line: this.lag.latestLine },
        ),
      }
    }
    const warnings = this.warnings.count(second)
    return {
      result: 'success',
      message: warnings
        ? i18n(
            'No problems in the logs (${count} warnings in the last 15 minutes)',
            { count: warnings },
          )
        : i18n('No problems in the logs'),
    }
  }

  /** A rejected delivery remains eligible on the next Log Health poll. */
  async deliverNotices(
    send: (message: string, details: string) => Promise<unknown>,
  ) {
    const dueBefore = Date.now() - TRACE_DELAY_MS
    for (const [category, notice] of this.notices) {
      if (!notice || notice.first.time > dueBefore) continue
      try {
        // The notification says what happened, as the health check does.
        const rule = seriousRules.find((r) => r.category === category)
        const message = rule
          ? rule.describe(notice.first.line)
          : notice.first.line
        await send(message, notificationDetails(notice))
      } catch {
        continue
      }
      this.notices.set(category, null)
    }
  }
}
