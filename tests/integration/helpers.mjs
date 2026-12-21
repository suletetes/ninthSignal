import http from 'node:http';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startServer} from '../../server.mjs';
import {reachable} from '../../engine.mjs';

export const OPERATOR_PASSWORD = 'test-password';

export async function launch(options = {}) {
  const dataDir = options.dataDir ?? mkdtempSync(join(tmpdir(), 'ninth-signal-'));
  const app = await startServer({
    dataDir, port: 0, operatorPassword: OPERATOR_PASSWORD, sessionIdleMs: 120_000, ...options,
  });
  const call = async (path, {method = 'GET', body, csrf, cookie, headers = {}} = {}) => {
    const h = {...headers};
    if (body !== undefined) { h['Content-Type'] = 'application/json'; if (!h.Origin) h.Origin = app.url; }
    if (csrf) h['X-CSRF'] = csrf;
    if (cookie) h.Cookie = cookie;
    const res = await fetch(app.url + path, {method, headers: h, body: body === undefined ? undefined : JSON.stringify(body)});
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* html or empty */ }
    return {status: res.status, json, text, headers: res.headers};
  };
  const state = async () => (await call('/api/state')).json;
  const login = async (password = OPERATOR_PASSWORD) => {
    const res = await call('/api/operator/login', {method: 'POST', body: {password}});
    const cookie = res.headers.get('set-cookie')?.split(';')[0];
    return {res, cookie};
  };
  return {app, call, state, login, dataDir};
}

// Raw HTTP request so tests can override the Host header (fetch forbids it).
export function rawRequest(app, {path = '/api/state', method = 'GET', host, headers = {}, body} = {}) {
  return new Promise((resolvePromise, reject) => {
    const req = http.request({
      host: '127.0.0.1', port: app.port, path, method,
      headers: {...headers, ...(host ? {host} : {})},
    }, res => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => resolvePromise({status: res.statusCode, body: data}));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// A client that plays legitimately: reads the public graph and traces it.
export function solve(graph) {
  return reachable(graph)[0];
}

export const delay = ms => new Promise(resolvePromise => setTimeout(resolvePromise, ms));

export async function openSession(ctx) {
  const state = await ctx.state();
  const session = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
  if (session.status !== 200) throw new Error(`session failed: ${session.status} ${session.text}`);
  return {state, session: session.json};
}

export async function contribute(ctx, {key = crypto.randomUUID(), choice} = {}) {
  const {state, session} = await openSession(ctx);
  const answer = choice ?? solve(session.graph);
  const result = await ctx.call('/api/answer', {
    method: 'POST', csrf: state.csrf,
    body: {session: session.session, version: session.version, choice: answer, key},
  });
  return {state, session, answer: result};
}

export async function finishMission(ctx) {
  const state = await ctx.state();
  for (let slot = state.version; slot < 9; slot++) {
    const {answer} = await contribute(ctx);
    if (answer.status !== 200 || !answer.json?.accepted) throw new Error(`slot ${slot} failed: ${answer.status} ${answer.text}`);
  }
  return ctx.state();
}

export async function completeMission(ctx) {
  for (let slot = 0; slot < 9; slot++) {
    const {answer} = await contribute(ctx);
    if (answer.status !== 200 || !answer.json?.accepted) throw new Error(`slot ${slot} failed: ${answer.status} ${answer.text}`);
  }
  return ctx.state();
}
