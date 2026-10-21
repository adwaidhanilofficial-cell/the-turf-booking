# Dependency advisory review

`npm audit --json` on 2026-10-21 reported **9 affected package entries: 7 high, 2 moderate, 0 critical** across a graph reported as 304 dependencies. These counts include transitive impact and are not nine distinct exploitable application vulnerabilities. No `npm audit fix` or version upgrades were applied during source handover.

| Package                 | Severity | Direct?          |
| ----------------------- | -------- | ---------------- |
| braces                  | High     | No               |
| chokidar                | High     | No               |
| fast-glob               | High     | No               |
| micromatch              | High     | No               |
| postcss-nested          | Moderate | No               |
| postcss-selector-parser | Moderate | No               |
| source-map-js           | High     | No               |
| tailwindcss             | High     | Yes, development |
| vite                    | High     | Yes, development |

Primary advisories reported by npm:

- [braces stack exhaustion](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)
- [PostCSS selector parser CPU exhaustion](https://github.com/advisories/GHSA-rj75-hqrm-r3gf)
- [source-map-js event-loop denial of service](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)
- Vite/launch-editor: [Windows argument escaping](https://github.com/advisories/GHSA-698v-4r3x-3vcv), [editor argument interpretation](https://github.com/advisories/GHSA-r825-w8mm-5pxw), [Windows existence check bypass](https://github.com/advisories/GHSA-587h-7wmj-h5pm).

These findings concern build/development tool chains; exploitability and any production reachability need individual assessment. Keep development servers bound to loopback as configured. npm proposes some updates that include a Tailwind 4 major migration, so automatically forcing fixes would risk changing the original UI/build. Plan dependency maintenance separately, review exact patched versions, then run database, visual/browser and production build checks. The clean install also emitted deprecation notices for rimraf 2, whatwg-encoding, inflight, lodash.isequal, glob 7 and fstream.
