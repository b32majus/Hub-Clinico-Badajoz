// Prueba las reservas de Nexus con carpetas temporales. No usa GitHub ni el registro real.
import {execFileSync} from 'node:child_process';
execFileSync('python3',['-B','-c',String.raw`
import sys,tempfile,contextlib,io,json
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,'tools')
import nexus_paralelo as m

with tempfile.TemporaryDirectory() as d:
    branch='reuma'
    delta=''
    missing=''
    remote='a'*40
    def stand(*args):
        if args[:2]==('git','rev-parse'):
            if '--show-toplevel' in args:return str(Path.cwd())
            if '--git-common-dir' in args:return d
            return 'a'*40
        if args[:2]==('git','branch'):return branch
        if args[:2]==('git','ls-remote'):return remote+' refs/heads/'+m.BASE
        if args[:2]==('git','rev-list'):return missing
        if args[:2]==('git','diff'):return delta
        if args[:2] in [('git','status'),('git','ls-files')]:return ''
        if args[0]=='gh':
            return json.dumps({'data':{'repository':{'ref':{'target':{'oid':remote}},
                'pullRequests':{'nodes':[],'pageInfo':{'hasNextPage':False}}}}})
        raise AssertionError(args)
    def command(*args, fail=''):
        with patch.object(m,'run',stand),patch.object(sys,'argv',['cli',*args]),contextlib.redirect_stdout(io.StringIO()):
            try:m.main()
            except ValueError as exc:
                assert fail and fail in str(exc),str(exc)
                return
            assert not fail,'Aceptó una acción incorrecta: '+fail
    command('reservar','A','--ruta','modules/reuma','--tema','identidad')
    command('reservar','A','--ruta','otro',fail='ya existe')
    branch='farmacia'
    command('reservar','B','--ruta','modules/reuma/a.js',fail='Coincidencia')
    command('reservar','B','--ruta','modules',fail='Coincidencia')
    command('reservar','B','--tema','identidad',fail='Coincidencia')
    command('reservar','B','--ruta','../otro',fail='relativas')
    command('reservar','B','--ruta','modules/reuma2')
    command('liberar','A',fail='titular')
    command('comprobar','B')
    delta='scripts/b.js'
    command('comprobar','B',fail='Fuera de alcance')
    command('ampliar','B','--ruta','scripts/b.js')
    command('comprobar','B')
    missing='c'*40
    command('comprobar','B',fail='no incluye')
    missing=''
    remote='b'*40
    command('comprobar','B',fail='ha avanzado')
    branch='reuma'
    command('liberar','A')
    branch='farmacia'
    command('ampliar','B','--tema','identidad')
    command('liberar','B')
    branch='main'
    command('reservar','C','--tema','excel',fail='rama de trabajo')
    assert all(json.loads(p.read_text())['status']=='liberada' for p in (Path(d)/'nexus-coordinacion').glob('*.json'))
`],{stdio:'inherit'});
console.log('PASS reservas por ruta y tema, dos ramas, ampliación, liberación y cambio de base');
