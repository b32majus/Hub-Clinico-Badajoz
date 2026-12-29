"""Casos de control sin red. Ejecutar python3 tools/ci_reuse_test.py."""
from ci_reuse import eligible
base, head, merged, tested = [c * 40 for c in 'abcd']
repo, branch = 'demo/nexus', 'promueve/nexus-v4'
parents = [{'sha': base}, {'sha': head}]
pr = dict(merged_at='fecha', merge_commit_sha=merged, base=dict(ref=branch),
          head=dict(sha=head, repo=dict(full_name=repo)), number=42)
run = dict(id=1, display_title='NEXUS PR 42 ' + tested, event='pull_request',
           head_sha=head, path='.github/workflows/nexus-checks.yml',
           head_repository=dict(full_name=repo), status='completed',
           conclusion='success', html_url='correcta')
data = {'git/commits/' + merged: dict(parents=parents, tree=dict(sha='x')),
        'git/commits/' + tested: dict(parents=parents, tree=dict(sha='x')),
        'commits/' + merged + '/pulls': [pr],
        'actions/workflows/nexus-checks.yml/runs?event=pull_request&head_sha=' + head:
            dict(workflow_runs=[run])}
def decision():
    return eligible(merged, branch, repo, data.__getitem__)
assert decision() == 'correcta'
for obj, key, wrong in [(run, 'conclusion', 'failure'), (run, 'status', 'queued'),
                        (run, 'display_title', 'otra PR'), (pr, 'merged_at', None),
                        (pr, 'head', dict(sha=head, repo=dict(full_name='fork'))),
                        (data['git/commits/' + tested], 'tree', dict(sha='y')),
                        (data['git/commits/' + tested], 'parents', parents[::-1]),
                        (data['git/commits/' + merged], 'parents', parents[:1])]:
    old, obj[key] = obj[key], wrong
    assert decision() is None
    obj[key] = old
assert eligible(merged, 'main', repo, data.__getitem__) is None
print('Decisión de reutilización correcta')
