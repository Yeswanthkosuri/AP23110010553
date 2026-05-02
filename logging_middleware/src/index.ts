export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';
export type PackageType = 'api' | 'component' | 'hook' | 'page' | 'state' | 'style';

export interface LogPayload {
  stack: string;
  level: LogLevel;
  package: PackageType;
  message: string;
}

const LOG_API_URL = '/evaluation-service/logs';

export async function Log(
  stack: string,
  level: LogLevel,
  packageName: PackageType,
  message: string,
  authToken?: string
): Promise<void> {
  const payload: LogPayload = {
    stack,
    level,
    package: packageName,
    message,
  };
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  try {
    const response = await fetch(LOG_API_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Failed to send log: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error('Failed to send log:', error);
  }
}

export default Log;
