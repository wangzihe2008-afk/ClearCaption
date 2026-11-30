// Refresh application code in existing development archives without downloading Electron again.
import { mkdirSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createPackage, getRawHeader, extractFile } from '@electron/asar';
import { NtExecutable, NtExecutableResource } from 'resedit';

const archives = path.resolve(process.argv[2] || 'releases');
const root = path.resolve('.generated/refresh-desktop');
const stage = path.join(root, 'app');
rmSync(root, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });
for (const file of ['desktop', 'server', 'web', 'drizzle', 'README.md']) cpSync(file, path.join(stage, file), { recursive: true });
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
delete pkg.devDependencies; delete pkg.scripts;
writeFileSync(path.join(stage, 'package.json'), JSON.stringify(pkg, null, 2));
const asar = path.join(root, 'app.asar');
await createPackage(stage, asar);
const digest = crypto.createHash('sha256').update(getRawHeader(asar).headerString).digest('hex');
if (!extractFile(asar, 'web/app/guest.js').toString().includes('GuestAccess')) throw new Error('Guest module missing');

const windowsZip = path.join(archives, `ClearCaption-${pkg.version}-Windows-x64.zip`);
const exePath = path.join(root, 'ClearCaption.exe');
execFileSync('python3', ['-c', `import sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
 names=[n for n in z.namelist() if n.endswith('/ClearCaption.exe')]
 assert len(names)==1
 open(sys.argv[2],'wb').write(z.read(names[0]))`, windowsZip, exePath]);
const exe = NtExecutable.from(readFileSync(exePath));
const resources = NtExecutableResource.from(exe);
const integrity = resources.entries.filter(e => e.type === 'INTEGRITY' && e.id === 'ELECTRONASAR');
if (integrity.length !== 1) throw new Error('Expected one Windows integrity resource');
const values = JSON.parse(Buffer.from(integrity[0].bin).toString());
if (values.length !== 1 || !values[0].file.endsWith('app.asar')) throw new Error('Unexpected integrity path');
values[0].value = digest;
integrity[0].bin = new TextEncoder().encode(JSON.stringify(values)).buffer;
resources.outputResource(exe);
writeFileSync(exePath, Buffer.from(exe.generate()));
const check = NtExecutableResource.from(NtExecutable.from(readFileSync(exePath)));
const checkEntry = check.entries.find(e => e.type === 'INTEGRITY' && e.id === 'ELECTRONASAR');
if (JSON.parse(Buffer.from(checkEntry.bin).toString())[0].value !== digest) throw new Error('Windows integrity update failed');

execFileSync('python3', ['-c', `import sys,zipfile,plistlib,pathlib,shutil,stat,os
folder,asar,exe,digest,version=sys.argv[1:]
for suffix in ['macOS-Intel','macOS-Apple-Silicon','Windows-x64']:
 p=pathlib.Path(folder)/f'ClearCaption-{version}-{suffix}.zip'
 tmp=p.with_suffix('.updated.zip')
 changed=[]
 with zipfile.ZipFile(p) as src, zipfile.ZipFile(tmp,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as out:
  for info in src.infolist():
   data=None
   if info.filename.endswith('/app.asar'):
    data=pathlib.Path(asar).read_bytes()
   elif info.filename.endswith('/ClearCaption.exe'):
    data=pathlib.Path(exe).read_bytes()
   elif info.filename.endswith('/ClearCaption.app/Contents/Info.plist'):
    plist=plistlib.loads(src.read(info)); plist['ElectronAsarIntegrity']['Resources/app.asar']['hash']=digest
    data=plistlib.dumps(plist,sort_keys=False)
   if data is not None:
    out.writestr(info,data); changed.append(info.filename)
   else:
    with src.open(info) as r,out.open(info,'w') as w: shutil.copyfileobj(r,w)
  expected=[n for n in src.namelist() if n.endswith('/app.asar')]
  assert len(expected)==1
 with zipfile.ZipFile(tmp) as z:
  assert z.testzip() is None
  assert z.read(expected[0])==pathlib.Path(asar).read_bytes()
  links=sum(stat.S_ISLNK(i.external_attr>>16) for i in z.infolist())
  if suffix.startswith('macOS'):
   assert links>0
   name=next(n for n in z.namelist() if n.endswith('/ClearCaption.app/Contents/Info.plist'))
   assert plistlib.loads(z.read(name))['ElectronAsarIntegrity']['Resources/app.asar']['hash']==digest
 os.replace(tmp,p)
 print(f'{p.name}: updated {len(changed)} entries; ZIP verified; {links} symlinks preserved',flush=True)
`, archives, asar, exePath, digest, pkg.version], { stdio: 'inherit' });
