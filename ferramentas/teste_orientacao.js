/* node ferramentas/teste_orientacao.js — servidor da Orientação Formal com planilha simulada */
const fs=require('fs'),vm=require('vm'),A=require('assert');
let R=[],props={};
const ab={getLastRow:()=>R.length+1,getMaxRows:()=>1000,getRange:(l,c,n=1,k=1)=>({getValues:()=>R.slice(l-2,l-2+n).map(r=>r.slice(c-1,c-1+k)),setNumberFormat(){return this},setValue(v){R[l-2][c-1]=v},setValues(v){v.forEach((x,i)=>{R[l-2+i]=R[l-2+i]||[];x.forEach((y,j)=>R[l-2+i][c-1+j]=y)})}})};
const P=[['V1','Ana Lima','vend','002'],['V2','Beto Reis','vend','003'],['G1','Gil Costa','ger','002'],['S1','Sara Dias','sup','002,003'],['A1','Ada Melo','asc','002']].map(x=>({codigo:x[0],nome:x[1],cargo:x[2],lojas:x[3].split(','),ativo:true}));
const g={escAba_:()=>ab,escResp_:o=>o,escAgora_:()=>'22/12/2026 10:00',humorDia_:()=>'2026-12-22',pessoasLer_:()=>({L:P}),chaveNome_:s=>String(s).toLowerCase(),
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})}};
Object.assign(globalThis,g);
const h=fs.readFileSync(__dirname+'/../humor.gs.txt','utf8');
['humorRank_','humorVe_'].forEach(n=>{const i=h.indexOf('function '+n);vm.runInThisContext(h.slice(i,h.indexOf('\nfunction ',i+5)))});
vm.runInThisContext(fs.readFileSync(__dirname+'/../orientacao.gs.txt','utf8'));
const coord={n:'Bruno',pf:'coord',lj:[]},ger={n:'Gil Costa',pf:'ger',lj:['002']},sup={n:'Sara Dias',pf:'sup',lj:['002','003']},vend={n:'Ana Lima',pf:'vend',lj:['002']},anl={n:'Rafa',pf:'anl',lj:[]};
const T=(c,acao,o={})=>orientAcao_({acao,...o},c);
const f={nomeC:'Ana Lima de Souza',mat:'',empresa:'X Ltda',cnpj:'11.222.333/0001-81',fato:'2026-12-20',hora:'08:20',local:'Loja',loja:'002 · Mais Tintas',mot:'atraso',desc:'=1+1',esperado:'y',emissao:'2026-12-21',cidade:'Niterói',gestor:'Gil',gcargo:'Gerente',norma:'escala',impacto:'i',acao:'a',prazo:'2027-01-10',inicio:'2026-12-23',dias:'1'};
const S=(c,nivel,o={},x={})=>T(c,'orientSalvar',{pessoa:'V1',nivel,f:{...f,...o},...x});
// acesso
A(!T(ger,'orientPainel').ok&&!T(vend,'orientPainel').ok&&!T({},'orientPainel').ok);
A(!T(ger,'orientPerfis',{pfs:['ger']}).ok);
A.deepEqual([...T(coord,'orientPerfis',{pfs:['ger','sup','anl','vend']}).pfs],['sup','ger','anl']);
A(!T(vend,'orientPainel').ok);
const ids=c=>T(c,'orientPainel').pessoas.map(p=>p.id).join();
A.equal(ids(ger),'V1,A1');A.equal(ids(sup),'V1,V2,G1,A1');A.equal(ids(coord),'V1,V2,G1,S1,A1');
A(!S(anl,1).ok&&!S({...coord,vc:1},1).ok);
A(!T(ger,'orientSalvar',{pessoa:'V2',nivel:1,f}).ok);
// regras
for(const o of [{cnpj:'11.222.333/0001-82'},{desc:' '},{fato:'2026-12-22'},{emissao:'2026-12-23'},{fato:'2026-02-30'},{desc:'x'.repeat(901)}])A(!S(coord,1,o).ok,JSON.stringify(o));
for(const dias of ['0','31','1.5','',])A(!S(coord,4,{dias}).ok,dias);
A(!S(coord,4,{inicio:'2026-12-20'}).ok&&!S(coord,2,{prazo:'2026-12-01'}).ok&&!S(coord,5).ok);
A.equal(R.length,0);
// fluxo
let r=S(ger,1,{fato:'2026-12-01',emissao:'2026-12-01'},{pedido:'p1'});A.equal(r.num,'OF-0001/2026');A.equal(r.status,'emitido');
A.equal(S(ger,1,{fato:'2026-12-01',emissao:'2026-12-01'},{pedido:'p1'}).num,'OF-0001/2026');A.equal(R.length,1);
r=S(ger,3);A.equal(r.status,'aguardando');
A(S(coord,4).repetido);A(S(coord,4,{},{outro:true}).ok);
A.equal(JSON.parse(R[2][10]).hist.length,1);           // a advertência aguardando não conta
A(!T(ger,'orientStatus',{num:'OF-0002/2026',status:'aprovado'}).ok);
A(!T(coord,'orientStatus',{num:'OF-0002/2026',status:'recusado'}).ok);
A(!T(coord,'orientStatus',{num:'OF-0002/2026',status:'cancelado',motivo:'m'}).ok);
A(T(coord,'orientStatus',{num:'OF-0002/2026',status:'aprovado'}).ok);
A(!T(coord,'orientStatus',{num:'OF-0002/2026',status:'aprovado'}).ok);
A(T(coord,'orientStatus',{num:'OF-0003/2026',status:'cancelado',motivo:'erro'}).ok);
A.equal(T(ger,'orientPainel').docs.length,3);
P[2].apelidos=['gil'];A(!T({n:'gil',pf:'sup',lj:['002']},'orientPainel').pessoas.some(p=>p.id==='G1'));
P[0].lojas=['003'];A.equal(T(ger,'orientPainel').docs.length,0);A.equal(T(sup,'orientPainel').docs.length,3);
P[0].ativo=false;A.equal(T(ger,'orientPainel').docs.length,3);
T(coord,'orientPerfis',{pfs:[]});A(!T(ger,'orientPainel').ok);
console.log('servidor ok');
