/**
 * Centralized logging utility for Sculptr Lab.
 * Provides standardized logging for developers and helps in debugging
 * biometric authentication and data synchronization flows.
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

class Logger {
  private prefix: string;

  constructor(moduleName: string) {
    this.prefix = `[${moduleName}]`;
  }

  private formatMessage(message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    return `${timestamp} ${this.prefix} ${message}`;
  }

  info(message: string, data?: any) {
    console.log(this.formatMessage(message), data || '');
  }

  warn(message: string, data?: any) {
    console.warn(this.formatMessage(message), data || '');
  }

  error(message: string, error?: any) {
    console.error(this.formatMessage(message), error || '');
  }

  debug(message: string, data?: any) {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(this.formatMessage(message), data || '');
    }
  }

  /**
   * Specifically for tracking data synchronization events.
   */
  sync(action: string, status: 'start' | 'success' | 'failure', details?: any) {
    const message = `Sync ${action}: ${status.toUpperCase()}`;
    if (status === 'failure') {
      this.error(message, details);
    } else {
      this.info(message, details);
    }
  }

  /**
   * Specifically for tracking biometric authentication events.
   */
  auth(action: string, status: 'attempt' | 'success' | 'failure' | 'cancel', details?: any) {
    const message = `Auth ${action}: ${status.toUpperCase()}`;
    if (status === 'failure') {
      this.error(message, details);
    } else if (status === 'cancel') {
      this.warn(message, details);
    } else {
      this.info(message, details);
    }
  }
}

export const createLogger = (moduleName: string) => new Logger(moduleName);
