#!/usr/bin/env node
/**
 * mock-realtime-server.js
 *
 * 小洲云汇铭智能生产基地 · 实时数据 Mock 服务。
 * 见设计说明书 §3.5 / §4.6。
 *
 * 用法：
 *   node scripts/mock-realtime-server.js [--port=8081] [--interval=3000]
 *
 * 协议：
 *   - WebSocket，路径 /ws
 *   - 服务端每 3 秒广播一次 equipment.status 帧
 *   - 客户端可发任意心跳文本，30s 未收到则视为断开
 *
 *   帧格式：
 *   {
 *     "type": "equipment.status",
 *     "timestamp": "2026-08-22T10:30:00+08:00",
 *     "payload": [
 *       { "id": "SZ-ZP-CNC-001", "status": "running", "oee": 0.87, "output": 142 }
 *     ]
 *   }
 */

import { WebSocketServer } from 'ws';
import http from 'node:http';

const args = Object.fromEntries(
  process.argv.slice(2).map((s) => {
    const [k, v] = s.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);

const PORT = Number(args.port ?? 8081);
const INTERVAL = Number(args.interval ?? 3000);

const EQUIPMENT_IDS = [
  'SZ-ZP-CNC-001',
  'SZ-CJ-PRE-002',
  'SZ-HJ-ROB-003',
  'SZ-TZ-SPR-004',
  'SZ-CK-AGV-005',
  'SZ-ZP-CONV-006',
];

const STATUS_POOL = ['running', 'running', 'running', 'idle', 'fault', 'offline'];

function gen() {
  const payload = EQUIPMENT_IDS.map((id) => {
    const status = STATUS_POOL[Math.floor(Math.random() * STATUS_POOL.length)];
    return {
      id,
      status,
      oee: Number((0.6 + Math.random() * 0.35).toFixed(2)),
      output: Math.floor(Math.random() * 200),
      timestamp: new Date().toISOString(),
    };
  });
  return {
    type: 'equipment.status',
    timestamp: new Date().toISOString(),
    payload,
  };
}

const server = http.createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(
    `WebSocket Mock Realtime · ws://${getHost()}:${PORT}/ws\n` +
      `frame interval: ${INTERVAL}ms\n` +
      `equipment: ${EQUIPMENT_IDS.length}\n`,
  );
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  console.log(`[mock-realtime] client connected (${wss.clients.size} online)`);
  // 连上立即推一帧
  ws.send(JSON.stringify(gen()));
  const timer = setInterval(() => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(gen()));
  }, INTERVAL);
  ws.on('close', () => {
    clearInterval(timer);
    console.log(`[mock-realtime] client disconnected (${wss.clients.size} online)`);
  });
  ws.on('message', (msg) => {
    // 心跳：log 一下即可
    console.log(`[mock-realtime] heartbeat: ${msg.toString().slice(0, 32)}`);
  });
});

server.listen(PORT, () => {
  console.log(`[mock-realtime] listening on ws://${getHost()}:${PORT}/ws`);
});

function getHost() {
  return process.env.HOST ?? '127.0.0.1';
}
