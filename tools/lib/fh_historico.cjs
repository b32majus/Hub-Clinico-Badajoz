// Los contratos antiguos se generan solo para pruebas y fuera de la aplicación.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '../..');
let dir;
module.exports = function historico(name) {
    if (!dir) {
        dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fh-contratos-'));
        const opts = {cwd:root};
        execFileSync('python3',['-B','scripts/build_excel_template.py',dir],opts);
        execFileSync('python3',['-B','tools/generate_farmacia_excel_sintetico.py',dir],opts);
        execFileSync('python3',['-B','-c', "from tools.generate_farmacia_excel_bridge_workbook import build_workbook, Path; import sys; build_workbook(Path(sys.argv[1]))",path.join(dir,'PROMueve_FH_Caceres_Bridge_DEMO.xlsx')],opts);
        execFileSync(process.execPath,['tools/generate_farmacia_bridge_demo.js',dir],opts);
        const generated = fs.readdirSync(dir).filter(file => file.endsWith('.xlsx'));
        process.once('exit', () => {
            generated.forEach(file=>fs.unlinkSync(path.join(dir,file)));
            fs.rmdirSync(dir);
        });
    }
    return path.join(dir,name);
};
