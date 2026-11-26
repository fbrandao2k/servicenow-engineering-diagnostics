const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const scope = process.argv[2];
if (!scope || !/^x_[a-z0-9]+_[a-z0-9_]+$/.test(scope) || scope.length > 18) {
    console.error('Usage: npm run configure:scope -- x_<company>_diag (maximum 18 characters)');
    process.exit(1);
}

const root = resolve(__dirname, '..');
const configPath = join(root, 'now.config.json');
const config = JSON.parse(readFileSync(configPath, 'utf8'));

if (config.scope !== scope) {
    const files = [
        'src/fluent/diagnostics.now.ts',
        'src/fluent/generated/keys.ts',
        'src/server/diagnostics-workflow.js',
        'openapi.json',
    ];
    const updated = files.map((file) => {
        const path = join(root, file);
        const source = readFileSync(path, 'utf8');
        if (!source.includes(config.scope)) {
            throw new Error(`Expected ${config.scope} in ${file}. Review this file before changing scope.`);
        }
        return [path, source.replaceAll(config.scope, scope)];
    });
    config.scope = scope;
    config.scopeId = createHash('sha256').update(`engineering-support-diagnostics:${scope}`).digest('hex').slice(0, 32);
    for (const [path, source] of updated) {
        writeFileSync(path, source);
    }
    writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
}

console.log(`Diagnostic requests: /${scope}_request_list.do`);
console.log(`ServiceNow API base path: /api/${scope}/v1/engineering_diagnostics`);
