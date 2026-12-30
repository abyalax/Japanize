# Logging System for Japanize

## Overview

Japanize includes a built-in logging system for debugging and tracing issues. Logs are written to daily rotating files in the `logs/` directory and can be configured via environment variables.

## Features

- **Log Levels**: DEBUG, INFO, WARN, ERROR
- **Multiple Outputs**: Console and/or file
- **Daily Rotation**: Log files are named by date (`japanize-YYYY-MM-DD.log`)
- **Environment Configuration**: Enable/disable logging via environment variables
- **Singleton Pattern**: Shared logger instance across the application
- **Runtime Config Update**: Change logging behavior at runtime

## Configuration

### Environment Variables

Set these in your `.env` file:

```bash
# Enable or disable logging (default: true)
JAPANIZE_LOG_ENABLED=true

# Log level: debug, info, warn, error (default: info)
JAPANIZE_LOG_LEVEL=info

# Write logs to file (default: true)
JAPANIZE_LOG_TO_FILE=true

# Output logs to console (default: true)
JAPANIZE_LOG_TO_CONSOLE=true
```

### Config Object

```typescript
interface LoggerConfig {
  enabled: boolean;      // Enable/disable logging
  level: LogLevel;       // Minimum log level (0=DEBUG, 1=INFO, 2=WARN, 3=ERROR)
  logDir: string;        // Directory for log files (default: ./logs)
  logToFile: boolean;    // Write to file
  logToConsole: boolean;  // Output to console
}
```

## Usage

### Basic Usage

```typescript
import { createLogger, getLogger, loadLoggerConfigFromEnv, LogLevel } from '@japanize/shared';

// Create logger with environment config
const logger = createLogger(loadLoggerConfigFromEnv());

// Or create with custom config
const logger = createLogger({
  enabled: true,
  level: LogLevel.DEBUG,
  logToFile: true,
  logToConsole: true,
});

// Log messages
logger.info('Application started');
logger.debug('Debug info', { userId: 123 });
logger.warn('Warning message');
logger.error('Error occurred', { error: 'Something went wrong' });
```

### Singleton Pattern

```typescript
import { getLogger } from '@japanize/shared';

// Get the shared logger instance
const logger = getLogger();

logger.info('Using shared logger');
```

### Runtime Config Update

```typescript
import { getLogger } from '@japanize/shared';

const logger = getLogger();

// Update config at runtime
logger.updateConfig({
  level: LogLevel.DEBUG,
  logToConsole: false,
});

// Get current config
const config = logger.getConfig();
console.log(config);
```

### Reset Logger

```typescript
import { resetLogger, createLogger } from '@japanize/shared';

// Reset the singleton instance
resetLogger();

// Create a new logger with fresh config
const logger = createLogger({ enabled: false });
```

## Log Format

Logs are formatted as:

```
[2026-12-18T09:30:36.194Z] [INFO] Application started
[2026-12-18T09:30:36.195Z] [DEBUG] Debug info {"userId":123}
[2026-12-18T09:30:36.196Z] [ERROR] Error occurred {"error":"Something went wrong"}
```

- **Timestamp**: ISO 8601 format with timezone
- **Level**: Log level in brackets
- **Message**: The log message
- **Metadata**: Optional JSON metadata (if provided)

## Log Files

- **Location**: `logs/` directory (relative to working directory)
- **Naming**: `japanize-YYYY-MM-DD.log`
- **Rotation**: Daily (new file each day)
- **Git**: Log files are ignored by `.gitignore`

## Log Levels

| Level | Value | Description |
|-------|-------|-------------|
| DEBUG | 0     | Detailed debugging information |
| INFO  | 1     | General informational messages |
| WARN  | 2     | Warning messages for potential issues |
| ERROR | 3     | Error messages for failures |

Messages below the configured level are not logged.

## Best Practices

### When to Use Each Level

- **DEBUG**: Detailed flow information, variable states, function entry/exit
- **INFO**: Important events (app start, user actions, state changes)
- **WARN**: Non-critical issues (fallback behavior, deprecated usage)
- **ERROR**: Failures (exceptions, API errors, data corruption)

### Structured Logging

Use metadata for structured data:

```typescript
logger.info('User logged in', { userId: 123, username: 'test' });
logger.error('Database query failed', { query: 'SELECT *', error: err.message });
```

### Performance Considerations

- Log files are appended synchronously - avoid excessive logging in hot paths
- Disable file logging in production if performance is critical
- Use appropriate log levels to avoid noise

## Example: CLI Integration

```typescript
// apps/cli/src/App.tsx
import { createLogger, loadLoggerConfigFromEnv } from '@japanize/shared';

const logger = createLogger(loadLoggerConfigFromEnv());

logger.info('CLI starting');

// In components
function handleUserAction(action: string) {
  logger.debug('User action received', { action });
  // ... handle action
  logger.info('Action completed', { action });
}
```

## Troubleshooting

### Logs Not Appearing

1. Check `JAPANIZE_LOG_ENABLED` is not set to `false`
2. Verify log level is appropriate (DEBUG logs won't show if level is INFO)
3. Check `logs/` directory exists and is writable
4. Verify `JAPANIZE_LOG_TO_FILE` and `JAPANIZE_LOG_TO_CONSOLE` settings

### Log File Not Created

1. Ensure `JAPANIZE_LOG_TO_FILE=true`
2. Check directory permissions for `logs/`
3. Verify the application has write access

### Too Much Noise

1. Increase log level: `JAPANIZE_LOG_LEVEL=warn` or `error`
2. Disable console output: `JAPANIZE_LOG_TO_CONSOLE=false`

## Files

- **Logger Implementation**: `packages/shared/src/logger/index.ts`
- **Environment Config**: `.env.example`
- **Shared Exports**: `packages/shared/src/index.ts`
