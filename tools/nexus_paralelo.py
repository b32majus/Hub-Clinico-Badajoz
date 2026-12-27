#!/usr/bin/env python3
"""Coordinación de worktrees de Nexus. Lectura de GitHub, escritura solo del registro local."""
import argparse
import datetime
import fcntl
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tempfile

REPO = "b32majus/Hub-Clinico-Badajoz"
BASE = "promueve/nexus-v4"
CONTROL = {"docs/INDEX.md", "docs/ops/WORK_ORDER_STATUS.md", "docs/manual-tecnico/01-mapa.md",
           "docs/manual-tecnico/09-dependencias.md", "tools/ci_checks.list",
           "tools/ci_checks_navegador.list", "tools/ci_checks_navegador_lentas.list"}


def run(*args):
    return subprocess.check_output(args, text=True, timeout=50).strip()


def require(ok, message):
    if not ok:
        raise ValueError(message)


def paths(values):
    result = set()
    for value in values:
        name = PurePosixPath(value)
        require(not name.is_absolute() and '..' not in name.parts and name.parts
                and str(name) == value and not any(s in value for s in '*?[\n\r\\')
                and '.git' not in name.parts, 'Usa rutas relativas exactas, sin comodines')
        result.add(value)
    return sorted(result)


def overlap(a, b):
    return sorted(x for x in a if any(
        x == y or x.startswith(y + '/') or y.startswith(x + '/') for y in b))


def compare(task, records):
    for other in records:
        if other['status'] != 'activa' or task['id'] == other['id']:
            continue
        hits = overlap(task['paths'], other['paths'])
        groups = set(task['scopes']) & set(other['scopes'])
        if 'integracion' in groups:
            raise ValueError('Ya hay una integración activa en ' + other['id'])
        if hits or groups:
            raise ValueError('Coincidencia con ' + other['id'] + ' en ' + ', '.join(hits + sorted(groups)))


def store(directory, data):
    with tempfile.NamedTemporaryFile('w', dir=directory, delete=False) as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, directory / (data['id'] + '.json'))


def snapshot(head, topic):
    query = """query {repository(owner:"b32majus",name:"Hub-Clinico-Badajoz"){
      ref(qualifiedName:"refs/heads/promueve/nexus-v4"){target{oid}}
      pullRequests(first:60,states:OPEN,orderBy:{field:UPDATED_AT,direction:DESC}){
        pageInfo{hasNextPage} nodes{number headRefName headRefOid baseRefName mergeable
        files(first:100){pageInfo{hasNextPage} nodes{path}}}}
    }}"""
    repo = json.loads(run('gh', 'api', 'graphql', '-f', 'query=' + query))['data']['repository']
    current = repo['ref']['target']['oid']
    print(BASE, current)
    prs = repo['pullRequests']
    if prs['pageInfo']['hasNextPage']:
        print('Cobertura parcial de PR. Ampliar la consulta antes de integrar.')
    for pr in prs['nodes']:
        changes = [p['path'] for p in pr['files']['nodes']]
        matches = overlap(topic['paths'], changes) if topic else []
        if not (matches or pr['mergeable'] == 'CONFLICTING' or pr['headRefName'] == head
                or pr['files']['pageInfo']['hasNextPage'] or not topic):
            continue
        print('#'+str(pr['number']), pr['headRefName'], pr['headRefOid'][:10],
              '→', pr['baseRefName'], pr['mergeable'],
              'parcial' if pr['files']['pageInfo']['hasNextPage'] else '',
              'revisar', ', '.join(sorted(set(matches)-CONTROL)) or '—',
              'coordinación', ', '.join(sorted(set(matches)&CONTROL)) or '—')
    if topic and topic.get('issue'):
        issue = json.loads(run('gh', 'issue', 'view', str(topic['issue']), '-R', REPO,
                               '--json', 'state,labels,projectItems'))
        labels = [i['name'] for i in issue['labels']]
        board = [i.get('status') for i in issue['projectItems'] if i['title'] == 'Nexus · Piloto y pendientes']
        print('Issue', topic['issue'], issue['state'], labels, 'Kanban', board or 'sin verificar')
    return current


def changed(start):
    names = set()
    for opts in [('diff', '--name-only', '--no-renames', '-z', start, '--'),
                 ('ls-files', '-z', '--others', '--exclude-standard')]:
        names.update(x for x in run('git', *opts).split('\0') if x)
    return sorted(names)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['listar','panorama','reservar','ampliar','comprobar','liberar'])
    parser.add_argument('wo', nargs='?')
    parser.add_argument('--ruta', action='append', default=[])
    parser.add_argument('--tema', action='append', default=[],
                        choices=['integracion','identidad','excel','catalogo','navegacion','cache','sesion','publicacion'])
    parser.add_argument('--issue', type=int)
    args = parser.parse_args()
    require(not args.wo or re.fullmatch('[A-Za-z0-9][A-Za-z0-9._-]{0,80}', args.wo), 'Identificador de WO no válido')
    root = Path(run('git','rev-parse','--show-toplevel'))
    os.chdir(root)
    directory = Path(run('git','rev-parse','--path-format=absolute','--git-common-dir')) / 'nexus-coordinacion'
    directory.mkdir(mode=0o700, exist_ok=True)
    branch = run('git','branch','--show-current')
    head = run('git','rev-parse','HEAD')
    with (directory / 'registro.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        records = [json.loads(p.read_text()) for p in sorted(directory.glob('*.json'))]
        active = [r for r in records if r['status']=='activa']
        current = next((r for r in records if r['id']==args.wo), None)
        if args.action in ('listar','panorama'):
            fcntl.flock(lock, fcntl.LOCK_UN)
            for r in active:
                print(r['id'], r['branch'], r['start'][:10], r['date'], r['scopes'], ', '.join(r['paths']))
            if not active:
                print('Sin reservas activas en este clon.')
            if args.action == 'panorama':
                require(not args.wo or current, 'WO desconocida')
                snapshot(branch, current)
            return
        require(args.issue is None or args.issue > 0, 'Número de issue no válido')
        require(args.wo and branch and branch not in [BASE,'main'], 'Usa una WO y una rama de trabajo')
        if args.action == 'reservar':
            require(not current, 'La WO ya existe. Amplía la activa o usa otro identificador.')
            require(not any(r['branch']==branch for r in active), 'Ya hay una WO en la rama')
            current = dict(id=args.wo, issue=args.issue, status='activa', branch=branch, start=head,
                           paths=[], scopes=[], canonical=run('git','ls-remote','--exit-code',
                           'https://github.com/'+REPO+'.git','refs/heads/'+BASE).split()[0])
        else:
            require(current and current['status']=='activa' and current['branch']==branch,
                    'Esta rama no es titular de una reserva activa')
        if args.action == 'liberar':
            require(not run('git','status','--porcelain'), 'Conserva primero el trabajo pendiente')
            current.update(status='liberada', end=head)
        elif args.action == 'comprobar':
            actual = changed(current['start'])
            unknown = [x for x in actual if not any(x==y or x.startswith(y+'/') for y in current['paths'])]
            compare(dict(current,paths=sorted(set(actual+current['paths']))), active)
            require(not unknown, 'Amplía la reserva antes de continuar. Fuera de alcance: '+', '.join(unknown))
            fcntl.flock(lock, fcntl.LOCK_UN)
            remote = snapshot(branch,current)
            require(remote==current['canonical'], 'La rama publicada ha avanzado. Revisa el delta y prepara nueva base.')
            pending = run('git','rev-list','--max-count=1',head+'..'+remote)
            require(not pending, 'La rama no incluye la base publicada. Reconciliar en un candidato separado.')
            print('Sin colisión local. Contrastar las PR y el Kanban antes de subir.')
            return
        else:
            current['paths'] = paths(current['paths']+args.ruta)
            current['scopes'] = sorted(set(current['scopes']+args.tema))
            if args.issue:
                require(not current['issue'] or current['issue']==args.issue, 'La issue ya está vinculada')
                current['issue'] = args.issue
            require(current['paths'] or current['scopes'], 'Indica --ruta o --tema')
            compare(current, active)
        current['date'] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        store(directory, current)
        print(args.wo, branch, current['status'])


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError) as error:
        sys.exit('No se pudo completar la comprobación. '+str(error))
