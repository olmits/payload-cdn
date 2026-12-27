import { type IncomingHttpHeaders, request } from 'node:http'
import { CMS_PORT, WEB_PORT } from './environment'

export type Reply = { status: number; headers: IncomingHttpHeaders; body: string }

type Options = { method?: string; headers?: Record<string, string> }

/** Send a request with any Host header, without following redirects. */
export const sendToWeb = (host: string, path: string, options?: Options) =>
  send(WEB_PORT, host, path, options)
export const sendToCms = (host: string, path: string, options?: Options) =>
  send(CMS_PORT, host, path, options)

function send(port: number, host: string, path: string, options: Options = {}): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const outgoing = request(
      {
        host: '127.0.0.1',
        port,
        path,
        method: options.method ?? 'GET',
        headers: { ...options.headers, host },
      },
      (incoming) => {
        let body = ''
        incoming.setEncoding('utf8')
        incoming.on('data', (chunk: string) => {
          body += chunk
        })
        incoming.on('end', () =>
          resolve({ status: incoming.statusCode ?? 0, headers: incoming.headers, body }),
        )
      },
    )
    outgoing.on('error', reject)
    outgoing.end()
  })
}
