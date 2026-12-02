// @ts-check
import { existsSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import siteConfig from './src/data/site-config.json' with { type: 'json' };

const sandboxHost = /^sb-[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?\.vercel\.run$/i;

const v0PreviewProxy = {
  name: 'v0-preview-proxy-origin',
  enforce: 'post',
  configureServer(server) {
    return () => {
      server.middlewares.stack.unshift({
        route: '',
        handle(request, response, next) {
          const host = (request.headers.host ?? '').replace(/:\d+$/, '');
          if (/(^|\.)vercel\.run$/i.test(host) && !sandboxHost.test(host)) {
            response.writeHead(403);
            response.end('Invalid sandbox hostname');
            return;
          }

          const forwardedHost = request.headers['x-forwarded-host'];
          const isV0SandboxRequest =
            !request.headers.origin &&
            request.headers['sec-fetch-site'] === 'cross-site' &&
            request.headers['sec-fetch-mode'] === 'cors' &&
            typeof forwardedHost === 'string' &&
            sandboxHost.test(forwardedHost);

          if (isV0SandboxRequest) {
            // The v0 preview proxy strips Origin but preserves its sandbox host.
            request.headers.origin = 'https://v0.app';
            response.setHeader('Access-Control-Allow-Origin', 'https://v0.app');
            response.setHeader('Vary', 'Origin');
          }

          next();
        },
      });
    };
  },
};

export default defineConfig({
  site: siteConfig.siteUrl,
  trailingSlash: 'always',
  output: 'static',
  security: {
    allowedDomains: [{ hostname: 'v0.app', protocol: 'https' }],
  },
  vite: {
    plugins: [v0PreviewProxy, tailwindcss()],
    server: {
      // The v0 proxy assigns a new vercel.run subdomain when a sandbox is replaced.
      allowedHosts: [
        'sb-1nj2x0yqh6b6.vercel.run',
        ...(existsSync('/tmp/v0-workspace/run/runtime.sock')
          ? ['.vercel.run', 'workspace-p6orkobr-19f0196db443e9ea.v0.build']
          : []),
      ],
      cors: {
        origin: 'https://v0.app',
      },
    },
  },
});
