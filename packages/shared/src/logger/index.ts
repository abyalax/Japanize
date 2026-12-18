import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function loadLoggerConfigFromEnv(): Partial<LoggerConfig> {
  const enabled = process.env.JAPANIZE_LOG_ENABLED !== 'false';
  const levelStr = process.env.JAPANIZE_LOG_LEVEL?.toLowerCase() || 'info';
  const logToFile = process.env.JAPANIZE_LOG_TO_FILE !== 'false';
  const logToConsole = process.env.JAPANIZE_LOG_TO_CONSOLE !== 'false';

  let level = LogLevel.INFO;
  switch (levelStr) {
    case 'debug':
      level = LogLevel.DEBUG;
      break;
    case 'info':
      level = LogLevel.INFO;
      break;
    case 'warn':
      level = LogLevel.WARN;
      break;
    case 'error':
      level = LogLevel.ERROR;
      break;
  }

  return {
    enabled,
    level,
    logToFile,
    logToConsole,
  };
}

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LoggerConfig {
  enabled: boolean;
  level: LogLevel;
  logDir: string;
  logToFile: boolean;
  logToConsole: boolean;
}

const DEFAULT_CONFIG: LoggerConfig = {
  enabled: true,
  level: LogLevel.INFO,
  logDir: join(process.cwd(), 'logs'),
  logToFile: true,
  logToConsole: true,
};

class Logger {
  private config: LoggerConfig;
  private logFile: string;

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.logFile = this.getLogFilePath();
    this.ensureLogDirectory();
  }

  private getLogFilePath(): string {
    const date = new Date().toISOString().split('T')[0];
    return join(this.config.logDir, `japanize-${date}.log`);
  }

  private ensureLogDirectory(): void {
    if (!existsSync(this.config.logDir)) {
      mkdirSync(this.config.logDir, { recursive: true });
    }
  }

  private formatMessage(level: string, message: string, meta?: unknown): string {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level}] ${message}${metaStr}`;
  }

  private shouldLog(level: LogLevel): boolean {
    if (!this.config.enabled) {
      return false;
    }
    return level >= this.config.level;
  }

  private writeToFile(formattedMessage: string): void {
    if (this.config.logToFile) {
      try {
        appendFileSync(this.logFile, formattedMessage + '\n', 'utf-8');
      } catch (error) {
        console.error('Failed to write to log file:', error);
      }
    }
  }

  private writeToConsole(formattedMessage: string, level: string): void {
    if (this.config.logToConsole) {
      switch (level) {
        case 'DEBUG':
          console.debug(formattedMessage);
          break;
        case 'INFO':
          console.info(formattedMessage);
          break;
        case 'WARN':
          console.warn(formattedMessage);
          break;
        case 'ERROR':
          console.error(formattedMessage);
          break;
        default:
          console.log(formattedMessage);
      }
    }
  }

  debug(message: string, meta?: unknown): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      const formatted = this.formatMessage('DEBUG', message, meta);
      this.writeToFile(formatted);
      this.writeToConsole(formatted, 'DEBUG');
    }
  }

  info(message: string, meta?: unknown): void {
    if (this.shouldLog(LogLevel.INFO)) {
      const formatted = this.formatMessage('INFO', message, meta);
      this.writeToFile(formatted);
      this.writeToConsole(formatted, 'INFO');
    }
  }

  warn(message: string, meta?: unknown): void {
    if (this.shouldLog(LogLevel.WARN)) {
      const formatted = this.formatMessage('WARN', message, meta);
      this.writeToFile(formatted);
      this.writeToConsole(formatted, 'WARN');
    }
  }

  error(message: string, meta?: unknown): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      const formatted = this.formatMessage('ERROR', message, meta);
      this.writeToFile(formatted);
      this.writeToConsole(formatted, 'ERROR');
    }
  }

  updateConfig(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
    this.logFile = this.getLogFilePath();
    this.ensureLogDirectory();
  }

  getConfig(): LoggerConfig {
    return { ...this.config };
  }
}

let loggerInstance: Logger | null = null;

export function createLogger(config?: Partial<LoggerConfig>): Logger {
  if (!loggerInstance) {
    loggerInstance = new Logger(config);
  }
  return loggerInstance;
}

export function getLogger(): Logger {
  if (!loggerInstance) {
    loggerInstance = new Logger();
  }
  return loggerInstance;
}

export function resetLogger(): void {
  loggerInstance = null;
}
