import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  getRawProjectInformation,
  getProjectInformation,
} from '../src/gradle-project-information';

describe('gradle.properties', () => {
  let projectRoot: string;
  let cacheFile: string;

  beforeEach(() => {
    projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'versu-gradle-'));
    cacheFile = path.join(projectRoot, 'project-information.json');
    // No Gradle files in the project, so the cache hash is the hash of nothing.
    const hash = crypto.createHash('sha256').digest('hex');
    const data = {
      ':': { name: 'app', path: '.', affectedModules: [], type: 'root', versionProperty: 'version' },
    };
    fs.writeFileSync(cacheFile, JSON.stringify({ hash, data }));
  });

  afterEach(() => {
    fs.rmSync(projectRoot, { recursive: true, force: true });
  });

  it('creates an empty file when missing and discovers the root without a declared version', async () => {
    const raw = await getRawProjectInformation(projectRoot, cacheFile);

    expect(fs.readFileSync(path.join(projectRoot, 'gradle.properties'), 'utf-8')).toBe('');
    const information = getProjectInformation(raw);
    expect(information.rootModule).toBe(':');
    expect(information.modules.get(':')?.declaredVersion).toBe(false);
  });

  it('reads the version from an existing file', async () => {
    fs.writeFileSync(path.join(projectRoot, 'gradle.properties'), 'version=1.2.3\n');

    const information = getProjectInformation(await getRawProjectInformation(projectRoot, cacheFile));

    expect(information.modules.get(':')?.declaredVersion).toBe(true);
    expect(information.modules.get(':')?.version.version).toBe('1.2.3');
  });
});
