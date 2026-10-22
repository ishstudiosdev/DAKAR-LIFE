// Explicit local demo switch; real payment endpoints still require authenticated live accounts.
const {spawn}=require('node:child_process');
const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1',...process.argv.slice(2)],{stdio:'inherit',env:{...process.env,DAKARLIFE_LOCAL_DEMO:'1'}});
child.on('exit',code=>process.exit(code??0));
