// 用已安装的 JDK 和 Android SDK 构建，不下载 Gradle 插件或更改 SDK。
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import console from 'node:console';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const args = process.argv.slice(2);
const release = args[0] === '--release';
if (args.length !== (release ? 2 : 0)) throw Error('用法  node build.mjs [--release https://游戏服务器]');
const origin = release ? args[1] : '';
if (release && !/^https:\/\/[a-zA-Z0-9.-]+(:[0-9]{1,5})?\/?$/.test(origin)) {
  throw Error('正式构建需要 HTTPS 根地址');
}
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || 'D:/android-sdk';
const tools = join(sdk, 'build-tools', '34.0.0');
const platform = join(sdk, 'platforms', 'android-34', 'android.jar');
if (!existsSync(platform) || !existsSync(tools)) throw Error('请将 ANDROID_HOME 指向包含 API 34 和 Build Tools 34.0.0 的 SDK');
const jdk = process.env.JAVA_HOME;
const javaTool = name => jdk ? join(jdk, 'bin', name) : name;
const androidTool = name => join(tools, name);
const run = (command, ...argv) => {
  const { error, status } = spawnSync(command, argv, { stdio: 'inherit' });
  if (error) throw error;
  if (status !== 0) throw Error(command + ' 失败，退出码 ' + status);
};
const java = (...argv) => run(javaTool('java'), ...argv);
const sign = (...argv) => java('-jar', join(tools, 'lib/apksigner.jar'), ...argv);
const javac = (...argv) => run(javaTool('javac'), '-encoding', 'UTF-8', ...argv);
const src = 'src/main/java/cn/qiji/idle/';
const variant = release ? 'release-unsigned' : 'debug';
const apk = 'build/qiji-' + variant + '.apk';
mkdirSync('build', { recursive: true });
const work = mkdtempSync('build/work-');
const temp = name => join(work, name);
try {
  for (const dir of ['test', 'gen', 'classes', 'dex']) mkdirSync(temp(dir));
  javac('-d', temp('test'), src + 'Endpoint.java', 'src/test/EndpointTest.java');
  java('-cp', temp('test'), 'cn.qiji.idle.EndpointTest', ...args.slice(1));

  let xml = readFileSync('src/main/AndroidManifest.xml', 'utf8');
  if (!release) {
    xml = xml.replace('package="cn.qiji.idle"', 'package="cn.qiji.idle.debug"')
      .replace('android:label="奇记"', 'android:label="奇记 · 测试"')
      .replace('android:usesCleartextTraffic="false"', 'android:usesCleartextTraffic="true"');
  }
  writeFileSync(temp('AndroidManifest.xml'), xml);
  writeFileSync(temp('Server.java'),
    'package cn.qiji.idle; final class Server { static final String ORIGIN = "' + origin + '"; }\n');
  run(androidTool('aapt2'), 'compile', '--dir', 'src/main/res', '-o', temp('res.zip'));
  run(androidTool('aapt2'), 'link', '-I', platform, '--manifest', temp('AndroidManifest.xml'),
    '--custom-package', 'cn.qiji.idle', '--java', temp('gen'), ...(release ? [] : ['--debug-mode']),
    '-o', temp('app.apk'), temp('res.zip'));
  javac('-source', '8', '-target', '8', '-bootclasspath', platform + delimiter + join(tools, 'core-lambda-stubs.jar'),
    '-d', temp('classes'), src + 'Endpoint.java', src + 'GameActivity.java',
    temp('Server.java'), temp('gen/cn/qiji/idle/R.java'));
  run(javaTool('jar'), 'cf', temp('app.jar'), '-C', temp('classes'), '.');
  java('-cp', join(tools, 'lib/d8.jar'), 'com.android.tools.r8.D8',
    '--lib', platform, '--min-api', '26', '--output', temp('dex'), temp('app.jar'));
  run(javaTool('jar'), 'uf', temp('app.apk'), '-C', temp('dex'), 'classes.dex');
  run(androidTool('zipalign'), '-f', '4', temp('app.apk'), release ? apk : temp('aligned.apk'));

  if (!release) {
    // 只签测试包。默认生成一次性密钥，完成后随本次临时目录一起删除。
    const store = process.env.QIJI_DEBUG_STORE || temp('debug.p12');
    if (!process.env.QIJI_DEBUG_STORE) {
      process.env.QIJI_DEBUG_PASSWORD = randomBytes(20).toString('hex');
      run(javaTool('keytool'), '-genkeypair', '-keystore', store, '-storetype', 'PKCS12',
        '-storepass:env', 'QIJI_DEBUG_PASSWORD', '-alias', 'debug', '-dname', 'CN=Android Debug',
        '-keyalg', 'RSA', '-keysize', '2048', '-validity', '3650', '-noprompt');
    }
    if (!process.env.QIJI_DEBUG_PASSWORD) throw Error('使用指定测试签名库时须设置 QIJI_DEBUG_PASSWORD');
    sign('sign', '--ks', store, '--ks-pass', 'env:QIJI_DEBUG_PASSWORD', '--v4-signing-enabled', 'false',
      '--out', apk, temp('aligned.apk'));
    sign('verify', '--verbose', apk);
  }
  run(androidTool('zipalign'), '-c', '4', apk);
  run(androidTool('aapt'), 'dump', 'permissions', apk);
  console.log('已生成 ' + apk);
} finally {
  rmSync(work, { recursive: true, force: true });
}
