"""overlay.py <folder> <branch> "<message>" [--on=ref] : the files of a folder on top of a commit (origin/master), nothing deleted, as one commit, pushed to a branch. Never forced.
Runs git only in the desk worktree and changes neither its files nor its index."""
import os, subprocess, sys, tempfile
W = 'HOME/study_project/.claude/worktrees/desk'
args = [a for a in sys.argv[1:] if not a.startswith('--')]; opt = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--') and '=' in a); folder, branch, message = args
env = {**os.environ, 'GIT_INDEX_FILE': tempfile.mktemp(prefix='over-')}
def git(*a, inp=None): return subprocess.run(['git', *a], cwd=W, env=env, input=inp, stdout=subprocess.PIPE, check=True).stdout.decode().strip()
git('fetch', '-q', 'origin'); on = git('rev-parse', opt.get('on', 'origin/master')); git('read-tree', on); lines = []
for d, ds, fs in os.walk(folder):
    ds[:] = [x for x in ds if x not in ('node_modules', 'dist', '.git', 'material')]
    for f in fs:
        p = os.path.join(d, f); sha = git('hash-object', '-w', '--stdin', inp=open(p, 'rb').read()); lines.append(f"{'100755' if os.access(p, os.X_OK) else '100644'} {sha}\t{os.path.relpath(p, folder)}")
git('update-index', '--index-info', inp=('\n'.join(lines) + '\n').encode()); c = git('commit-tree', git('write-tree'), '-p', on, '-m', message + '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>')
subprocess.run(['git', 'push', '-q', 'origin', f'{c}:refs/heads/{branch}'], cwd=W, env=env, check=True, stderr=subprocess.DEVNULL)
print(branch, c[:8]); print(git('diff', '--stat', on, c).split('\n')[-1]); os.remove(env['GIT_INDEX_FILE'])
