import assert from 'node:assert/strict';

export const web = 'http://127.0.0.1:3000';
export const api = 'http://127.0.0.1:3001/api/auth';
export const request = (url: string, options: RequestInit = {}) => fetch(url, {
  ...options, redirect: 'manual', signal: AbortSignal.timeout(20000),
});

export async function form(html: string, path: string, fields: Record<string, string>, cookie?: string, origin = web) {
  const action = /name="(\$ACTION_ID_[^"]+)"/.exec(html)?.[1];
  assert.ok(action, 'Server action form must be rendered');
  const body = new FormData();
  body.set(action, '');
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return request(`${web}${path}`, {
    method: 'POST', body, headers: { Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
  });
}
