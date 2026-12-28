/**
 * machineId.ts — ఈ కంప్యూటర్‌ను గుర్తించే స్థిర గుర్తింపు (fingerprint).
 *
 * ఉద్దేశం: జిప్ ఫైల్ దొంగిలించినవారు **వేరే ల్యాప్‌టాప్‌లో** నడపలేకుండా చేయడం.
 * ఇక్కడ OS ఇచ్చే స్థిర ఐడీని చదువుతాము — హార్డ్‌వేర్ మార్చకపోతే ఇది మారదు:
 *   • Linux   → /etc/machine-id
 *   • macOS   → IOPlatformUUID (ioreg)
 *   • Windows → Registry MachineGuid (HKLM\SOFTWARE\Microsoft\Cryptography)
 * ఏదీ దొరకకపోతే: hostname + CPU మోడల్ + ప్రాథమిక MAC (బలహీనమైనది, కానీ పనిచేస్తుంది).
 *
 * ఇది గోప్యమైనది కాదు; కేవలం “ఇదే మెషీనా?” అని నిర్ధారించడానికి మాత్రమే.
 * వెలుపలికి ఎప్పుడూ పంపబడదు.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';

const run = (cmd: string, args: string[]): string => {
  try {
    return execFileSync(cmd, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 4000,
      windowsHide: true,
    });
  } catch {
    return '';
  }
};

/** OS ఇచ్చే స్థిర ఐడీ (ఎక్కడా బయటికి పంపబడదు). */
export function rawMachineSeed(): { source: string; value: string } {
  const platform = process.platform;

  if (platform === 'linux') {
    for (const file of ['/etc/machine-id', '/var/lib/dbus/machine-id']) {
      if (existsSync(file)) {
        const value = readFileSync(file, 'utf8').trim();
        if (value.length >= 8) return { source: 'linux-machine-id', value };
      }
    }
    const dmi = run('cat', ['/sys/class/dmi/id/product_uuid']).trim();
    if (dmi.length >= 8) return { source: 'linux-dmi-uuid', value: dmi };
  }

  if (platform === 'darwin') {
    const uuid = /"IOPlatformUUID"\s*=\s*"([^"]+)"/.exec(run('ioreg', ['-rd1', '-c', 'IOPlatformExpertDevice']))?.[1];
    if (uuid) return { source: 'macos-platform-uuid', value: uuid };
  }

  if (platform === 'win32') {
    const guid = /MachineGuid\s+REG_SZ\s+([0-9a-fA-F-]{16,})/.exec(
      run('reg', ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'])
    )?.[1];
    if (guid) return { source: 'windows-machine-guid', value: guid };

    const csproduct = /UUID\s+([0-9a-fA-F-]{16,})/i.exec(
      run('powershell', ['-NoProfile', '-Command', '(Get-CimInstance Win32_ComputerSystemProduct).UUID'])
    )?.[1];
    if (csproduct) return { source: 'windows-csproduct-uuid', value: csproduct };
  }

  // చివరి మార్గం — బలహీనమైనది కానీ స్థిరమైనది.
  const firstMac = Object.values(os.networkInterfaces())
    .flat()
    .find((n) => n && !n.internal && n.mac && n.mac !== '00:00:00:00:00:00')?.mac;
  return {
    source: 'fallback',
    value: `${os.hostname()}|${os.cpus()[0]?.model ?? ''}|${firstMac ?? ''}`,
  };
}

/** 16 అక్షరాల స్థిర machineId (SHA-256 మొదటి 32 హెక్స్). */
export function machineId(): string {
  const { source, value } = rawMachineSeed();
  return createHash('sha256')
    .update(`jyothishyam-license-v1|${source}|${value.trim().toLowerCase()}`, 'utf8')
    .digest('hex')
    .slice(0, 32);
}

/** “JY-” ప్రిఫిక్స్‌తో చదవడానికి సులభమైన రూపం. */
export const machineIdDisplay = (): string => `JY-${machineId().toUpperCase()}`;
