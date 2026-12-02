#!/bin/zsh
cd "$(dirname "$0")"
if ! curl -fsS http://127.0.0.1:8732/api/state >/dev/null 2>&1; then
  mkdir -p 'Meine Bibliothek'
  if ! python3 -c 'from keyring.backends.macOS import Keyring' >/dev/null 2>&1; then
    echo 'Bitte zuerst ausführen: python3 -m pip install -r requirements.txt'
    read '?Zum Schließen Enter drücken …'
    exit 1
  fi
  nohup python3 local_server.py --port 8732 >'Meine Bibliothek/Server.log' 2>&1 &
  for attempt in {1..30}; do
    curl -fsS http://127.0.0.1:8732/api/state >/dev/null 2>&1 && break
    sleep .2
  done
fi
open 'http://127.0.0.1:8732/Literaturdatenbank.html'
