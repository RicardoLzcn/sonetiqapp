// Pone el icono y los datos de versión en SONETIQ.exe sin necesitar Windows ni Wine.
import fs from 'fs';
import * as ResEdit from 'resedit';
const [exePath, icoPath, version] = process.argv.slice(2);
const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath));
const res = ResEdit.NtExecutableResource.from(exe);
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
console.log('grupos de iconos antes:', groups.map(g => [g.id, g.lang, g.icons.length]));
const ico = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath));
const target = groups[0] || {id: 1, lang: 1033};
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, target.id, target.lang, ico.icons.map(i => i.data));
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
const [a, b, c] = version.split('.').map(Number);
vi.setFileVersion(a, b, c, 0, 1033); vi.setProductVersion(a, b, c, 0, 1033);
const langs = vi.getAllLanguagesForStringValues();
for (const l of langs) vi.setStringValues(l, {
  CompanyName: 'SONETIQ', FileDescription: 'SONETIQ', ProductName: 'SONETIQ', InternalName: 'SONETIQ',
  OriginalFilename: 'SONETIQ.exe', LegalCopyright: 'SONETIQ', FileVersion: version, ProductVersion: version
});
vi.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));
const chk = ResEdit.Resource.VersionInfo.fromEntries(ResEdit.NtExecutableResource.from(ResEdit.NtExecutable.from(fs.readFileSync(exePath))).entries)[0];
console.log('versión ahora:', chk.getStringValues(langs[0]));
