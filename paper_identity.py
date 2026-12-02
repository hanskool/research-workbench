"""Conservative duplicate identity for the local add-paper endpoint."""
import re, unicodedata
from urllib.parse import urlsplit, urlunsplit

def title(value):
 return ' '.join(re.sub(r'[^\w]+',' ',unicodedata.normalize('NFKC',str(value or '')).lower()).replace('_',' ').split())
def doi(value):
 return re.sub(r'^(https?://(dx\.)?doi.org/|doi:\s*)','',str(value or '').strip(),flags=re.I).rstrip('/').lower()
def url(value):
 try:
  u=urlsplit(str(value or ''))
  if u.scheme not in ('http','https') or not u.netloc:return ''
  return urlunsplit((u.scheme,re.sub(r'^www\.','',u.netloc.lower()),u.path.rstrip('/'),u.query,''))
 except ValueError:return ''
def duplicate(papers,paper):
 d,t,u=doi(paper.get('doi') or (paper.get('url') if 'doi.org/' in paper.get('url','') else '')),title(paper.get('title')),url(paper.get('url'))
 return next((p for p in papers if (d and d in [doi(p.get('doi')),doi(p.get('url')) if 'doi.org/' in p.get('url','') else '']) or (t and title(p.get('title'))==t) or (u and url(p.get('url'))==u)),None)
