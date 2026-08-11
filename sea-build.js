import * as esbuild from 'esbuild'
import fs from 'fs'

const packageJson = JSON.parse(
    fs.readFileSync('package.json', 'utf8')
)

const version = packageJson.version

await esbuild.build({
    entryPoints: ['app.js'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: 'dist/app.cjs',
    sourcemap: false,
    define: {
        'globalThis.APP_VERSION': JSON.stringify(version)
    }
})

console.log(`Building Email Forwarding v${version}`)