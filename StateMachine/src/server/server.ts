import http from 'node:http'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { Command } from './patterns/command'
import { Strangler } from './patterns/strangler'

const initialText = fs.readFileSync('schemas/schema-v1.json', 'utf-8')
const executor = new Strangler(initialText, 'schema-v1.json')

function readBody(req: http.IncomingMessage): Promise<any> {
    return new Promise((resolve, reject) => {
        let body = ''

        req.on('data', (chunk) => {
            body = body + chunk
        })

        req.on('end', () => {
            try {
                if (body !== '') {
                    const parsed = JSON.parse(body)
                        resolve(parsed)
                }
                    else {
                        return resolve({})
                    }
            }
                catch {
                    reject(new Error('Некорректный JSON'))
                }
        })
    })
}

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')

    if (req.method === 'OPTIONS') {
        res.writeHead(204)
        res.end()
        
            return
    }

    try {
        if (req.method === 'POST' && req.url === '/api/session') {
            const sessionId = crypto.randomUUID()
            const view = executor.createSession(sessionId)
                res.writeHead(200)
                res.end(JSON.stringify(view))

                    return
        }

        if (req.method === 'POST' && req.url === '/api/work') {
            const body = await readBody(req)
            const command = new Command(body.sessionId, body.event)
            const instance = executor.getSession(body.sessionId)
            const result = executor.work(instance, command)
                res.writeHead(200)
                res.end(JSON.stringify(result))

                    return
        }

        if (req.method === 'POST' && req.url === '/api/clone') {
            const body = await readBody(req)
            const newSessionId = crypto.randomUUID()
            const view = executor.cloneSession(body.sessionId, newSessionId)
                res.writeHead(200)
                res.end(JSON.stringify(view))

                    return
        }
        
        if (req.method === 'POST' && req.url === '/api/state') {
            const body = await readBody(req)
            const view = executor.getSessionView(body.sessionId)
                res.writeHead(200)
                res.end(JSON.stringify(view))

                    return
        }

        if (req.method === 'POST' && req.url === '/api/reload') {
            const body = await readBody(req)
            const fileName = body.schemaName || 'schema-v2.json'
            const schemaText = fs.readFileSync('schemas/' + fileName, 'utf-8')
                executor.reloadSchema(schemaText, fileName)
                res.writeHead(200)
                res.end(JSON.stringify({ ok: true, message: 'Схема ' + fileName + ' загружена с сервера' }))

                    return
        }
            else {
                res.writeHead(404)
                res.end(JSON.stringify({ message: 'Маршрут не найден' }))
            }
    }
        catch (err: any) {
            res.writeHead(400)
            res.end(JSON.stringify({ ok: false, message: err.message }))
        }
})

server.listen(8080, 
    () => {
        console.log('Сервер запущен на http://localhost:8080')
    }
)