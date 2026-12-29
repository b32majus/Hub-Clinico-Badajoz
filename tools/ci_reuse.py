"""Reutilizar solo el resultado de una integración idéntica y acreditada."""
import json
import re
import subprocess
import sys


def api(path):
    return json.loads(subprocess.check_output(
        ['gh', 'api', 'repos/{owner}/{repo}/' + path], timeout=10))


def eligible(sha, branch, repo, get=api):
    if branch != 'promueve/nexus-v4':
        return None
    commit = get('git/commits/' + sha)
    parents = [p['sha'] for p in commit['parents']]
    if len(parents) != 2:
        return None
    base, head = parents
    prs = [p for p in get('commits/' + sha + '/pulls')
           if p['merged_at'] and p['merge_commit_sha'] == sha
           and p['base']['ref'] == branch and p['head']['sha'] == head
           and p['head']['repo']['full_name'] == repo]
    if len(prs) != 1:
        return None
    number = prs[0]['number']
    runs = get('actions/workflows/nexus-checks.yml/runs?event=pull_request&head_sha=' + head)
    for run in sorted(runs['workflow_runs'], key=lambda r: r['id'], reverse=True):
        match = re.fullmatch(r'NEXUS PR ' + str(number) + r' ([0-9a-f]{40})', run['display_title'])
        if not match:
            continue
        if (run['event'] != 'pull_request' or run['head_sha'] != head
                or run['path'] != '.github/workflows/nexus-checks.yml'
                or run['head_repository']['full_name'] != repo
                or run['status'] != 'completed' or run['conclusion'] != 'success'):
            return None
        tested = get('git/commits/' + match[1])
        if ([p['sha'] for p in tested['parents']] == [base, head]
                and tested['tree']['sha'] == commit['tree']['sha']):
            return run['html_url']
        return None
    return None


if __name__ == '__main__':
    evidence = None
    try:
        evidence = eligible(*sys.argv[1:])
    except Exception as error:
        print('Sin evidencia verificable:', type(error).__name__, file=sys.stderr)
    print(evidence or '')
