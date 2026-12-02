"""API credentials live in the macOS Keychain, never in the project files."""
import hashlib
import sys

class KeychainVault:
 def __init__(self,data):
  self.service='de.johannesspecht.literature.openai'
  self.account=hashlib.sha256(str(data.resolve()).encode()).hexdigest()
 def backend(self):
  if sys.platform!='darwin':
   raise ValueError('Die sichere Schlüsselablage dieser Anwendung benötigt macOS.')
  try:
   from keyring.backends.macOS import Keyring
   return Keyring()
  except ImportError:
   raise ValueError('Die sichere Schlüsselablage fehlt. Bitte die Python-Abhängigkeiten aus requirements.txt installieren.') from None
 def read(self):
  backend=self.backend()
  try:return backend.get_password(self.service,self.account) or ''
  except Exception:raise ValueError('Der macOS-Schlüsselbund ist nicht zugänglich. Bitte entsperren oder den Zugriff erlauben.') from None
 def write(self,key):
  backend=self.backend()
  try:backend.set_password(self.service,self.account,key)
  except Exception:raise ValueError('Der API-Schlüssel konnte nicht im macOS-Schlüsselbund gespeichert werden.') from None
 def clear(self):
  backend=self.backend()
  try:
   if backend.get_password(self.service,self.account):backend.delete_password(self.service,self.account)
  except Exception:raise ValueError('Der API-Schlüssel konnte nicht aus dem macOS-Schlüsselbund entfernt werden.') from None
