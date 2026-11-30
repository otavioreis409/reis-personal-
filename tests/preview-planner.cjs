// Prévia isolada: substitui o cliente remoto por dados fictícios apenas neste servidor.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const fixture=`(()=>{
const ex={e:'Supino Reto com Barra',m:'Peitoral',v:'',descanso:90,liga:false,instrucao:'Mantenha os pés apoiados.',s:[{kg:20,r:'8-10',rpe:'8',rir:'2',t:'T'},{kg:20,r:'8-10',rpe:'8',rir:'2',t:'T'}],alternativas:[{e:'Flexão de Braço',kg:0}],progressao:{enabled:true,incremento:2,rpeMax:8}};
const routine={id:'demo-a',n:'Treino A — Superior',tipo:'musculacao',diaSemana:'Segunda-feira',ex:[ex]};
const initial={perfis:{demo1:{n:'Ana — demonstração',email:'ana@example.invalid',valor:100},demo2:{n:'Bruno — demonstração',email:'bruno@example.invalid',valor:100}},rotinas:{demo1:{rt:[routine]}},templates:{demo:{n:'Programa de demonstração',objetivo:'Hipertrofia',nivel:'Iniciante',dias:3,equipamentos:'Academia',pasta:'Iniciantes',favorito:true,ex:[ex],rotinas:[routine,{...routine,id:'demo-b',n:'Treino B',diaSemana:'Quarta-feira'}]}},anamnese:{demo1:[{obj:'Hipertrofia',dias:'3',tempo:'45',dor:'Nenhuma relatada',d:'2026-11-30'}]},biblioteca:{},treinos:{},financeiro:{}};
let data=JSON.parse(localStorage.getItem('reis:fixture:v1')||'null')||initial;
const student=new URLSearchParams(location.search).get('student');
window.supabase={createClient:()=>({auth:{onAuthStateChange(){},getSession:async()=>({data:{session:{user:{id:student||'fixture-coach'}}}}),signOut:async()=>({})},rpc:async(name,args)=>{
 if(name==='reis_get_current_profile')return {data:student?{app_key:student,role:'student',name:data.perfis[student].n,email:data.perfis[student].email,profile:data.perfis[student]}:{app_key:'fixture-coach',role:'trainer',name:'Demonstração'}};
 if(name==='reis_get_app_data')return {data:JSON.parse(JSON.stringify(data))};
 if(name==='reis_get_students')return {data:data.perfis};
 if(name==='reis_save_app_section'){data[args.p_section]||={};data[args.p_section][args.p_key]=JSON.parse(JSON.stringify(args.p_payload));localStorage.setItem('reis:fixture:v1',JSON.stringify(data));return {data:true};}
 if(name==='reis_delete_app_section'){delete data[args.p_section][args.p_key];localStorage.setItem('reis:fixture:v1',JSON.stringify(data));return {data:true};}
 return {data:true};
}})};
window.addEventListener('load',()=>{const banner=document.createElement('div');banner.style='padding:12px;background:#ffd000;color:#111;text-align:center;position:relative;z-index:999';banner.innerHTML='PRÉVIA LOCAL · Dados fictícios · <a href="/">Treinador</a> · <a href="/?student=demo1">Aluno</a>';document.body.prepend(banner);});
})();`;
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/__fixture.js'){res.setHeader('Content-Type','text/javascript');res.end(fixture);return;}
 const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));
 const file=path.resolve(root,name);
 if(!file.startsWith(root+path.sep)||name.split('/').some(p=>p.startsWith('.'))||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);res.end();return;}
 const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(file)];res.setHeader('Content-Type',(type||'application/octet-stream')+'; charset=utf-8');res.setHeader('Cache-Control','no-store');
 if(name==='index.html'){let html=fs.readFileSync(file,'utf8');html=html.replace(/<script src="https:[^"]*supabase[^\"]*"><\/script>/,'<script src="/__fixture.js"></script>');res.end(html);}else res.end(fs.readFileSync(file));
}).listen(8766,'127.0.0.1',()=>console.log('Prévia isolada em http://127.0.0.1:8766'));
