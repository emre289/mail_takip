const BASE = '/api';

export async function connectMail(credentials) {
  const res = await fetch(`${BASE}/mail/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });
  return res.json();
}

export async function fetchTeams() {
  const res = await fetch(`${BASE}/teams`);
  return res.json();
}
