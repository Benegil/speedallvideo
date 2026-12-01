#!/usr/bin/env python3
"""Envoie dist/speedallvideo-chrome-<version>.zip sur le Chrome Web Store et le soumet à l'examen.
Identifiants : ~/.config/speedallvideo/cws-client.json + cws.env (voir tools/cws-auth.py).
Usage : python3 -I tools/cws-publish.py [--sans-publier | --publier-seulement]"""
import json, os, sys, urllib.request, urllib.parse, urllib.error
ITEM = 'jjceccjojookhjpjgfpkejggiangilok'
ici = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = json.load(open(os.path.join(ici, 'manifest.json')))['version']
zipf = os.path.join(ici, 'dist', f'speedallvideo-chrome-{V}.zip')
if not os.path.exists(zipf): raise SystemExit(f'{zipf} absent : lancer d\'abord sh tools/build.sh')
D = os.path.expanduser('~/.config/speedallvideo'); c = json.load(open(D + '/cws-client.json'))['installed']
env = dict(l.strip().split('=', 1) for l in open(D + '/cws.env') if '=' in l)
tok = json.load(urllib.request.urlopen(c['token_uri'], urllib.parse.urlencode({'client_id': c['client_id'],
    'client_secret': c['client_secret'], 'refresh_token': env['CWS_REFRESH_TOKEN'], 'grant_type': 'refresh_token'}).encode()))['access_token']
def appel(methode, url, corps=b''):
    r = urllib.request.Request(url, data=corps, method=methode, headers={'Authorization': 'Bearer ' + tok, 'x-goog-api-version': '2'})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: raise SystemExit(f'{methode} {url} -> {e.code} {e.read().decode()[:800]}')
if '--publier-seulement' in sys.argv: up = {'uploadState': 'SUCCESS'}
else:
  print(f'Envoi de {os.path.basename(zipf)}…')
  up = appel('PUT', f'https://www.googleapis.com/upload/chromewebstore/v1.1/items/{ITEM}?uploadType=media', open(zipf, 'rb').read())
  print('Téléversement :', up.get('uploadState'), up.get('itemError') or '')
if up.get('uploadState') not in ('SUCCESS', 'IN_PROGRESS'): raise SystemExit(1)
if '--sans-publier' in sys.argv: raise SystemExit(0)
pub = appel('POST', f'https://www.googleapis.com/chromewebstore/v1.1/items/{ITEM}/publish')
print('Publication :', pub.get('status'), pub.get('statusDetail') or '')
