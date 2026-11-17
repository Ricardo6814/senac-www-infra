import importlib.util, tempfile, os, time, subprocess, unittest, threading
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[2]
class BackupAgentTests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory(prefix='backup-agent-unit-');self.addCleanup(self.temp.cleanup)
  with patch.dict(os.environ,{'BACKUP_DIRECTORY':self.temp.name}):
   spec=importlib.util.spec_from_file_location('backup_agent_test',ROOT/'docker/backup-agent.py');self.agent=importlib.util.module_from_spec(spec);spec.loader.exec_module(self.agent)
  self.name='senac-20990101-120000.dump';(Path(self.temp.name)/self.name).write_bytes(b'PGDMPficticio')
 def wait(self):
  for i in range(100):
   if not self.agent.lock.locked():return
   time.sleep(.01)
  self.fail('Job não terminou')
 def test_open_regular_file(self):
  with self.agent.open_backup(self.name) as file:self.assertTrue(file.read().startswith(b'PGDMP'))
 def test_reject_traversal_and_symlink(self):
  with self.assertRaises(ValueError):self.agent.open_backup('../.env')
  linked=Path(self.temp.name)/'senac-20990101-130000.dump';linked.symlink_to(Path(self.temp.name)/self.name)
  with self.assertRaises(OSError):self.agent.open_backup(linked.name)
 def test_backup_failure_releases_lock_and_records_error(self):
  with patch.object(self.agent.subprocess,'run',side_effect=subprocess.CalledProcessError(1,['pg_dump'])):
   self.agent.run();self.wait()
  self.assertFalse(self.agent.state['running']);self.assertTrue(self.agent.state['lastError'])
 def test_recovery_uses_unique_database_and_drops_only_that_database(self):
  with patch.object(self.agent.subprocess,'run') as run,patch.object(self.agent.subprocess,'check_output',return_value=b'21'):
   job=self.agent.run('verify',self.name);self.wait()
   commands=[call.args[0] for call in run.call_args_list]
   self.assertEqual(commands[0],['createdb','senac_verify_'+job]);self.assertEqual(commands[-1],['dropdb','senac_verify_'+job]);self.assertEqual(self.agent.state['restoredTables'],21)
   restore=next(call for call in run.call_args_list if call.args[0][0]=='pg_restore');self.assertIn('stdin',restore.kwargs)
 def test_failed_recovery_still_drops_only_created_database(self):
  def execute(args,**kwargs):
   if args[0]=='pg_restore':raise subprocess.CalledProcessError(1,args)
  with patch.object(self.agent.subprocess,'run',side_effect=execute) as run:
   job=self.agent.run('verify',self.name);self.wait();self.assertEqual(run.call_args_list[-1].args[0],['dropdb','senac_verify_'+job]);self.assertTrue(self.agent.state['lastError'])
 def test_database_creation_failure_never_drops_existing_database(self):
  with patch.object(self.agent.subprocess,'run',side_effect=subprocess.CalledProcessError(1,['createdb'])) as run:
   self.agent.run('verify',self.name);self.wait();self.assertFalse(any(call.args[0][0]=='dropdb' for call in run.call_args_list))
 def test_overlapping_jobs_are_refused(self):
  event=threading.Event()
  with patch.object(self.agent.subprocess,'run',side_effect=lambda *a,**k:event.wait(1)):
   self.assertTrue(self.agent.run());self.assertIsNone(self.agent.run());event.set();self.wait()
 def test_disk_failure_does_not_deadlock_state(self):
  with patch.object(Path,'write_text',side_effect=OSError('disk full')):self.agent.save(lastError='falha de teste')
  self.assertEqual(self.agent.state['lastError'],'falha de teste')
if __name__=='__main__':unittest.main()
