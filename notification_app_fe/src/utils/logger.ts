import {
  Log,
  type LogLevel,
  type PackageType,
} from '../../../logging_middleware/src';

interface LoggerInput {
  level: LogLevel;
  package: PackageType;
  message: string;
}

export async function log({ level, package: packageName, message }: LoggerInput): Promise<void> {
  try {
    await Log('frontend', level, packageName, message, import.meta.env.VITE_TOKEN);
  } catch (error) {
    console.error('Failed to send log:', error);
  }
}

export const logInfo = (packageName: PackageType, message: string) =>
  log({ level: 'info', package: packageName, message });

export const logWarn = (packageName: PackageType, message: string) =>
  log({ level: 'warn', package: packageName, message });

export const logError = (packageName: PackageType, message: string) =>
  log({ level: 'error', package: packageName, message });
