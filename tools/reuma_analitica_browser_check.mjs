// Separa los diez recorridos de REU-08 del presupuesto de tiempo de V2 y REU-07.
process.argv.push('--solo-analitica');
await import('./reuma_visit_profile_browser_check.mjs');
