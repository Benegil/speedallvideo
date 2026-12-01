#!/usr/bin/env python3
"""Autorisation unique pour l'API Chrome Web Store (publication de SpeedAllVideo).
Lit ~/.config/speedallvideo/cws-client.json (client OAuth « Application de bureau »),
ouvre le navigateur, récupère le code sur 127.0.0.1 et range le refresh token dans
~/.config/speedallvideo/cws.env (mode 600). Aucun secret n'est affiché."""
import base64, hashlib, http.server, json, os, secrets, subprocess, urllib.parse, urllib.request
D = os.path.expanduser('~/.config/speedallvideo')
c = json.load(open(f'{D}/cws-client.json'))['installed']
verif = secrets.token_urlsafe(64)
defi = base64.urlsafe_b64encode(hashlib.sha256(verif.encode()).digest()).rstrip(b'=').decode()
etat = secrets.token_urlsafe(16)
recu = {}
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        if 'code' in q or 'error' in q:
            recu.update({k: v[0] for k, v in q.items()})
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers()
            self.wfile.write('<h2>C\'est bon, tu peux fermer cet onglet.</h2>'.encode())
        else:
            self.send_response(404); self.end_headers()
    def log_message(self, *a): pass
srv = http.server.HTTPServer(('127.0.0.1', 0), H)
redir = f'http://127.0.0.1:{srv.server_port}'
url = c['auth_uri'] + '?' + urllib.parse.urlencode({
    'client_id': c['client_id'], 'redirect_uri': redir, 'response_type': 'code',
    'scope': 'https://www.googleapis.com/auth/chromewebstore', 'access_type': 'offline',
    'prompt': 'consent', 'code_challenge': defi, 'code_challenge_method': 'S256', 'state': etat})
subprocess.Popen(['xdg-open', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print('Navigateur ouvert, en attente de l\'autorisation…', flush=True)
while not recu: srv.handle_request()
if 'error' in recu or recu.get('state') != etat: raise SystemExit(f"Refus ou réponse inattendue : {recu.get('error', 'state')}")
data = urllib.parse.urlencode({'code': recu['code'], 'client_id': c['client_id'], 'client_secret': c['client_secret'],
    'redirect_uri': redir, 'grant_type': 'authorization_code', 'code_verifier': verif}).encode()
tok = json.load(urllib.request.urlopen(c['token_uri'], data))
if 'refresh_token' not in tok: raise SystemExit('Pas de refresh token reçu')
old = {}
if os.path.exists(f'{D}/cws.env'):
    for l in open(f'{D}/cws.env'):
        if '=' in l: k, v = l.strip().split('=', 1); old[k] = v
old['CWS_REFRESH_TOKEN'] = tok['refresh_token']
fd = os.open(f'{D}/cws.env', os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
with os.fdopen(fd, 'w') as f: f.write(''.join(f'{k}={v}\n' for k, v in old.items()))
print('OK : refresh token rangé dans ~/.config/speedallvideo/cws.env', flush=True)
