"""Check tracked paths and common credential formats without printing secrets."""
from pathlib import Path
import re
import subprocess
import sys

patterns = {
    'OpenAI credential': rb'(?<![A-Za-z0-9_-])sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,}',
    'GitHub credential': rb'(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})',
    'Notion credential': rb'(?:ntn_|secret_)[A-Za-z0-9]{30,}',
    'Private key': rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
}
names = subprocess.check_output(['git', 'ls-files', '-z']).decode().split('\0')
errors = []
for name in filter(None, names):
    path = Path(name)
    if any(part in {'Meine Bibliothek', 'Sicherungen', 'node_modules', '.venv'} for part in path.parts) or path.name in {'KI-Verbindung.json', 'Notion-Verbindung.json'} or path.name.startswith('.env') and path.name != '.env.example' or path.suffix.lower() in {'.pdf', '.pem', '.key', '.p12'}:
        errors.append((name, 'Private/generated path'))
    data = path.read_bytes()
    for label, pattern in patterns.items():
        if re.search(pattern, data):
            errors.append((name, label))
for name, label in errors:
    print(f'{label}: {name}')
if errors:
    sys.exit(1)
print('Repository check passed: no private data paths or recognized credentials tracked.')
