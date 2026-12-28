import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

import { handleApi } from "./api";
import { getRuntime } from "./runtime";

async function readBody(req: IncomingMessage): Promise<Buffer | undefined> {
  if (req.method === "GET" || req.method === "HEAD") return undefined;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

function toHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (!value) continue;
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  return headers;
}

async function writeResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const buffer = Buffer.from(await response.arrayBuffer());
  res.end(buffer);
}

/** Serves /v1 on the Vite Node server. The Cloudflare worker build does not load this plugin path. */
export function lumenboardApiPlugin(): Plugin {
  return {
    name: "lumenboard-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/v1")) {
          next();
          return;
        }
        try {
          const host = req.headers.host ?? "localhost";
          const body = await readBody(req);
          const request = new Request(`http://${host}${req.url}`, {
            method: req.method ?? "GET",
            headers: toHeaders(req),
            ...(body ? { body: new Uint8Array(body) } : {}),
          });
          const runtime = getRuntime();
          const response = await handleApi(request, runtime);
          await writeResponse(res, response);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
