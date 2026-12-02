import io,json,os,tempfile,unittest,urllib.error
from pathlib import Path
from unittest.mock import patch
from paper_ai import PaperAI,MAX_TEXT

class MemoryVault:
 def __init__(self):self.key=''
 def read(self):return self.key
 def write(self,key):self.key=key
 def clear(self):self.key=''

class PaperAITest(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
  self.ai=PaperAI(self.root,self.root,vault=MemoryVault());self.meta={'file':'1-a.pdf','sha256':'a'}
  self.ai.configure('sk-test-only','gpt-4.1-mini')
  self.ai.cache['a']=['A study with twenty participants evaluated the interface.','The authors describe limitations in the second section.']
 def tearDown(self):self.temp.cleanup()
 def response(self,citations=None):
  answer={'answer':'Testantwort [1]','citations':citations if citations is not None else [{'page':1,'quote':self.ai.cache['a'][0]}]}
  return io.BytesIO(json.dumps({'status':'completed','output':[{'content':[{'type':'output_text','text':json.dumps(answer)}]}]}).encode())
 def test_config_stays_private(self):
  self.assertNotIn('sk-test',json.dumps(self.ai.status()))
  self.assertEqual(os.stat(self.ai.config_path).st_mode&0o777,0o600)
  self.assertNotIn('sk-test',self.ai.config_path.read_text())
  self.assertNotIn('key',json.loads(self.ai.config_path.read_text()))
  self.ai.disconnect();self.assertFalse(self.ai.status()['configured'])
 def test_legacy_key_is_migrated_out_of_project(self):
  self.ai.config_path.write_text(json.dumps({'key':'sk-legacy-test','model':'gpt-4.1-mini'}))
  self.assertTrue(self.ai.status()['configured'])
  self.assertEqual(self.ai.vault.read(),'sk-legacy-test')
  self.assertNotIn('sk-legacy-test',self.ai.config_path.read_text())
 def test_failed_migration_preserves_existing_key(self):
  self.ai.config_path.write_text(json.dumps({'key':'sk-legacy-test','model':'gpt-4.1-mini'}))
  with patch.object(self.ai.vault,'write',side_effect=ValueError('Keychain gesperrt')):
   self.assertIn('credentialError',self.ai.status())
  self.assertIn('sk-legacy-test',self.ai.config_path.read_text())
 def test_scope_and_persist(self):
  with patch('paper_ai.urllib.request.urlopen',return_value=self.response()) as request:
   turn=self.ai.ask('1',self.meta,'What did they evaluate?')
  self.assertTrue(turn['citations'][0]['verified'])
  sent=json.loads(request.call_args.args[0].data)
  self.assertFalse(sent['store']);self.assertIn('PDF-SEITE 2',sent['input'][0]['content'])
  self.assertEqual(sent['input'][-1]['content'],'What did they evaluate?')
  self.assertEqual(self.ai.history('1','a')[0]['id'],turn['id'])
  self.assertEqual(self.ai.history('2','a'),[]);self.assertEqual(self.ai.history('1','b'),[])
 def test_bad_evidence_is_not_clickable(self):
  citations=[{'page':5,'quote':'Fabricated quote from another paper.'},{'page':1,'quote':'Another invented statement entirely.'}]
  with patch('paper_ai.urllib.request.urlopen',return_value=self.response(citations)):
   turn=self.ai.ask('1',self.meta,'Evidence?')
  self.assertTrue(turn['warning'])
  self.assertTrue(all(not c['verified'] and c['page'] is None for c in turn['citations']))
 def test_auth_failure_does_not_leak_or_save(self):
  with patch('paper_ai.urllib.request.urlopen',side_effect=urllib.error.HTTPError('',401,'sk-test-only',{},None)):
   with self.assertRaisesRegex(ValueError,'abgelehnt'):self.ai.ask('1',self.meta,'Question?')
  self.assertEqual(self.ai.history('1','a'),[])
 def test_missing_key_and_concurrent_call(self):
  self.ai.disconnect()
  with patch('paper_ai.urllib.request.urlopen') as request:
   with self.assertRaisesRegex(ValueError,'API-Schlüssel'):self.ai.ask('1',self.meta,'Question?')
   request.assert_not_called()
  self.ai.requests.acquire()
  with self.assertRaisesRegex(ValueError,'läuft bereits'):self.ai.ask('1',self.meta,'Question?')
  self.ai.requests.release()
 def test_extraction_rejects_scans_and_oversize_before_api(self):
  from types import SimpleNamespace
  self.ai.cache={};(self.root/'1-a.pdf').write_bytes(b'%PDF-test')
  for output,expected in [(b'\f','Textebene'),(b'a'*(MAX_TEXT+1),'zu lang')]:
   with patch('paper_ai.shutil.which',return_value='/test/pdftotext'),patch('paper_ai.subprocess.run',return_value=SimpleNamespace(returncode=0,stdout=output)),patch('paper_ai.urllib.request.urlopen') as request:
    with self.assertRaisesRegex(ValueError,expected):self.ai.ask('1',self.meta,'Question?')
    request.assert_not_called()
 def test_followups_include_only_current_paper_history(self):
  with patch('paper_ai.urllib.request.urlopen',side_effect=[self.response(),self.response()]) as request:
   self.ai.ask('1',self.meta,'First?');self.ai.ask('1',self.meta,'Followup?')
  sent=json.loads(request.call_args.args[0].data)
  self.assertEqual([x['role'] for x in sent['input']],['user','user','assistant','user'])
 def test_backup_restore_excludes_key_and_deduplicates(self):
  meta={**self.meta,'sha256':'a'*64};self.ai.cache[meta['sha256']]=self.ai.cache['a']
  with patch('paper_ai.urllib.request.urlopen',return_value=self.response()):self.ai.ask('1',meta,'Question?')
  backup=self.ai.backup();self.assertNotIn('sk-test',json.dumps(backup))
  self.ai.restore(backup);self.ai.restore(backup)
  self.assertEqual(len(self.ai.history('1',meta['sha256'])),1)
  with self.assertRaises(ValueError):self.ai.restore({'invalid-key':[]})
 def test_search_has_comments_relations_and_shared_context(self):
  evidence=[{'page':1,'quote':self.ai.cache['a'][0],'comment':'The sample contains twenty participants.','relation':'qualifies'}]
  with patch('paper_ai.urllib.request.urlopen',side_effect=[self.response(),self.response(evidence)]) as request:
   self.ai.ask('1',self.meta,'General question?');turn=self.ai.ask('1',self.meta,'Was this a large sample?','search')
  sent=json.loads(request.call_args.args[0].data)
  self.assertEqual(len(sent['input']),4)
  self.assertIn('TEXTSTELLEN FINDEN',sent['instructions'])
  self.assertEqual(turn['mode'],'search');self.assertEqual(turn['citations'][0]['relation'],'qualifies')
  self.ai.review('1','a',turn['id'],1,'dismissed')
  self.assertEqual(self.ai.history('1','a')[-1]['citations'][0]['review'],'dismissed')
  self.ai.review('1','a',turn['id'],1,'pending')
  self.assertEqual(self.ai.history('1','a')[-1]['citations'][0]['review'],'pending')
  with self.assertRaises(ValueError):self.ai.review('2','a',turn['id'],1,'dismissed')
 def test_search_can_report_no_evidence(self):
  with patch('paper_ai.urllib.request.urlopen',return_value=self.response([])):
   turn=self.ai.ask('1',self.meta,'Unfounded claim?','search')
  self.assertEqual(turn['citations'],[]);self.assertEqual(turn['warning'],'')
  with self.assertRaises(ValueError):self.ai.ask('1',self.meta,'Bad mode','unknown')

 def test_model_listing_is_filtered_and_private(self):
  raw={'data':[{'id':i} for i in ['gpt-6.2-astra','gpt-4.1-mini','gpt-4.1-mini-2025-04-14','gpt-image-1','gpt-4o-realtime','gpt-6-astra-healthcare']]}
  with patch('paper_ai.urllib.request.urlopen',return_value=io.BytesIO(json.dumps(raw).encode())):
   result=self.ai.models()
  self.assertEqual([x['id'] for x in result['models']],['gpt-4.1-mini','gpt-6.2-astra'])
  self.assertNotIn('sk-test',json.dumps(result))
 def test_astra_effort_and_chat_review(self):
  self.ai.configure('','gpt-6.2-astra','medium')
  with patch('paper_ai.urllib.request.urlopen',return_value=self.response()) as request:
   turn=self.ai.ask('1',self.meta,'Explain this paper','auto')
  payload=json.loads(request.call_args.args[0].data)
  self.assertEqual(payload['reasoning'],{'effort':'medium'})
  self.assertEqual(payload['model'],'gpt-6.2-astra')
  self.assertIn('comment',payload['text']['format']['schema']['properties']['citations']['items']['properties'])
  self.ai.review('1','a',turn['id'],1,'dismissed')
  self.assertEqual(self.ai.history('1','a')[0]['citations'][0]['review'],'dismissed')
 def test_note_context_is_checked_persisted_and_used_in_followups(self):
  context={'id':'note-1','label':'Gedanke 1','comment':'This might support my argument.','quote':self.ai.cache['a'][0],'page':1,'documentSha':'a','nonce':123}
  with patch('paper_ai.urllib.request.urlopen',side_effect=[self.response(),self.response()]) as request:
   turn=self.ai.ask('1',self.meta,'Does this hold?','search',context)
   sent=json.loads(request.call_args.args[0].data)
   self.assertIn('kein gesicherter Paperbefund',sent['input'][-1]['content'])
   self.assertIn(context['comment'],sent['input'][-1]['content'])
   self.assertNotIn('nonce',turn['noteContext'])
   self.assertEqual(self.ai.history('1','a')[0]['noteContext']['id'],'note-1')
   self.ai.ask('1',self.meta,'And the limitations?','auto')
   followup=json.loads(request.call_args.args[0].data)
   self.assertIn(context['comment'],followup['input'][1]['content'])
  self.assertEqual(self.ai.history('2','a'),[])
 def test_invalid_note_context_never_reaches_provider(self):
  valid={'id':'note-1','label':'Gedanke 1','comment':'A thought','quote':self.ai.cache['a'][0],'page':1,'documentSha':'a'}
  for change in [{'documentSha':'b'},{'page':2},{'page':True},{'quote':'Invented source text'},{'comment':'x'*6001}]:
   with self.subTest(change=list(change)),patch('paper_ai.urllib.request.urlopen') as request:
    with self.assertRaises(ValueError):self.ai.ask('1',self.meta,'Evidence?','search',{**valid,**change})
    request.assert_not_called()
  self.assertEqual(self.ai.history('1','a'),[])
 def test_default_answers_are_short_and_evidence_remains_required(self):
  with patch('paper_ai.urllib.request.urlopen',return_value=self.response()) as request:self.ai.ask('1',self.meta,'Contribution?','auto')
  instructions=json.loads(request.call_args.args[0].data)['instructions']
  self.assertIn('80–140 Wörter',instructions)
  self.assertIn('Nur wenn ausdrücklich mehr Details',instructions)
  self.assertIn('wortgetreuen Zitaten',instructions)

 def test_layout_hyphenation_is_verified(self):
  self.ai.cache['a'][0]='Participants described personali-\nty assumptions as unreliable.'
  with patch('paper_ai.urllib.request.urlopen',return_value=self.response([{'page':1,'quote':'Participants described personality assumptions as unreliable.'}])):
   turn=self.ai.ask('1',self.meta,'What did they describe?')
  self.assertTrue(turn['citations'][0]['verified'])

if __name__=='__main__':unittest.main()
