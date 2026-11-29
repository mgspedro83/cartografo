"use strict";
function initMapaFerias(){


const MESES=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const ABR=["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"];
const DIASEM=["Domingo","Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado"];
let dados={ano:new Date().getFullYear(),comando:"",nucleo:"",esquadra:"",limite:20,elementos:[],isencoes:[]};
let vista="ano",editando=null,estadoAnt=null;

const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dt=s=>{const[a,m,d]=s.split("-").map(Number);return new Date(a,m-1,d);};
const ptBR=s=>{const d=dt(s);return `${String(d.getDate()).padStart(2,"0")}-${String(d.getMonth()+1).padStart(2,"0")}-${d.getFullYear()}`;};
function pascoa(a){const f=Math.floor,G=a%19,C=f(a/100),H=(C-f(C/4)-f((8*C+13)/25)+19*G+15)%30,
 I=H-f(H/28)*(1-f(29/(H+1))*f((21-G)/11)),J=(a+f(a/4)+I+2-C+f(C/4))%7,L=I-J,
 m=3+f((L+40)/44),d=L+28-31*f(m/4);return new Date(a,m-1,d);}
function feriados(a){const p=pascoa(a),ad=n=>{const x=new Date(p);x.setDate(p.getDate()+n);return iso(x);};
 return new Set([`${a}-01-01`,ad(-2),ad(0),`${a}-04-25`,`${a}-05-01`,ad(60),`${a}-06-10`,
 `${a}-08-15`,`${a}-10-05`,`${a}-11-01`,`${a}-12-01`,`${a}-12-08`,`${a}-12-25`]);}
let FER=feriados(dados.ano);
const fds=s=>{const d=dt(s).getDay();return d===0||d===6;};
const util=s=>!fds(s)&&!FER.has(s);
function diasEntre(a,b){const r=[];let d=dt(a),f=dt(b);while(d<=f){r.push(iso(d));d.setDate(d.getDate()+1);}return r;}
const uteis=(a,b)=>diasEntre(a,b).filter(util);
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s??"").replace(/[&<>"]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[x]));
const POSTOS=["Agente","Agente Principal","Agente Coordenador","Chefe","Chefe Principal","Subcomissário","Comissário","Subintendente","Intendente","Superintendente","Superintendente-Chefe","Assistente Técnico","Técnico Superior"];
const SIGLAS={"agente":"AG","agente principal":"AGP","agente coordenador":"AGC","chefe":"CH","chefe principal":"CHP","subcomissário":"SCOM","comissário":"COM","subintendente":"SINT","intendente":"INT","superintendente":"SUP","superintendente-chefe":"SUPC","assistente técnico":"AT","técnico superior":"TS"};
function sigla(p){
  const s=String(p||"").trim();if(!s)return "—";
  const k=s.toLowerCase().replace(/\s+/g," ");
  if(SIGLAS[k])return SIGLAS[k];
  if(s.length<=5)return s.toUpperCase();
  return s.split(/[\s-]+/).map(w=>w[0]).join("").toUpperCase().slice(0,5);
}
function nomeCurto(n){
  const p=String(n||"").trim().split(/\s+/).filter(Boolean);
  if(p.length<=2)return p.join(" ");
  return p[0]+" "+p[p.length-1];
}
const totalDias=e=>(+e.normais||0)+(+e.antig||0)+(+e.desemp||0)+(+e.acum||0);
const marcados=e=>e.dias.size;
const anosServico=e=>e.ingresso?Math.floor((dt(dados.ano+"-12-31")-dt(e.ingresso))/31557600000):null;
const isento=d=>dados.isencoes.some(i=>d>=i.ini&&d<=i.fim);

function contagem(){
  const ativos=dados.elementos.filter(e=>!e.excluido);
  const efetivo=ativos.length,max=efetivo?Math.floor(efetivo*(dados.limite/100)):0,mapa={};
  ativos.forEach(e=>e.dias.forEach(d=>{(mapa[d]=mapa[d]||[]).push(e);}));
  const excesso=Object.keys(mapa).filter(d=>mapa[d].length>max&&!isento(d)).sort();
  return{efetivo,max,mapa,excesso};
}
function periodos(e){
  const ds=[...e.dias].sort(),out=[];
  ds.forEach(d=>{
    const u=out[out.length-1];
    if(u&&dt(d).getMonth()===dt(u.fim).getMonth()){
      let p=dt(u.fim);do{p.setDate(p.getDate()+1);}while(!util(iso(p))&&iso(p)<d);
      if(iso(p)===d){u.fim=d;return;}
    }
    out.push({ini:d,fim:d});
  });
  return out;
}

function render(aviso){
  FER=feriados(dados.ano);
  const c=contagem();
  painel(c);grelha(c);alertas(c);
  if(aviso)notificar(c);
  estadoAnt=c.excesso.length;
}
function painel(c){
  const pico=Object.values(c.mapa).reduce((m,a)=>Math.max(m,a.length),0);
  const sel=!dados.elementos.length?`<div class="selo vazio"><b>Sem efetivo</b><small>Importe o mapa ou adicione elementos.</small></div>`
   :c.excesso.length?`<div class="selo mau"><b>Fora do limite</b><small>${c.excesso.length} ${c.excesso.length===1?"dia excede":"dias excedem"} os ${dados.limite} %. Primeiro: ${ptBR(c.excesso[0])}.</small></div>`
   :`<div class="selo ok"><b>Tudo dentro dos ${dados.limite} %</b><small>Nenhum dia do ano excede ${c.max} ${c.max===1?"elemento":"elementos"} em simultâneo.</small></div>`;
  painelEstado.innerHTML=`<div class="kpi"><span>Efetivo</span><b>${c.efetivo}</b></div>
   <div class="kpi"><span>Máx. simultâneo</span><b>${c.max}</b></div>
   <div class="kpi"><span>Pico</span><b>${pico}</b></div>
   <div class="kpi"><span>Dias em excesso</span><b>${c.excesso.length}</b></div>${sel}`;
}
function colunas(){
  const a=dados.ano,cols=[],ms=vista==="ano"?[...Array(12).keys()]:[+vista];
  ms.forEach(m=>{const nd=new Date(a,m+1,0).getDate();
    for(let d=1;d<=nd;d++)cols.push({m,d,s:`${a}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`,ini:d===1});});
  return cols;
}
function grelha(c){
  const box=document.getElementById("mapa");
  if(!dados.elementos.length){box.innerHTML='<div class="vaziop">Sem elementos. Importe o ficheiro Excel ou use “Adicionar elemento”.</div>';return;}
  const cols=colunas(),ms=vista==="ano"?[...Array(12).keys()]:[+vista];
  let h='<table class="g"><thead><tr><th class="cnome" rowspan="2">Elemento</th>';
  ms.forEach(m=>{const nd=new Date(dados.ano,m+1,0).getDate();
    h+=`<th class="cabMes" colspan="${nd}">${vista==="ano"?ABR[m]:MESES[m].toUpperCase()}</th>`;});
  h+='</tr><tr>';
  cols.forEach(col=>h+=`<th class="cabDia${util(col.s)?"":" nu"}">${col.d}</th>`);
  h+='</tr></thead><tbody>';
  dados.elementos.forEach(e=>{
    const tot=totalDias(e),mk=marcados(e),dif=tot-mk;
    const cls=dif===0?"ok":(dif>0?"falta":"mais");
    const tx=dif===0?"completo":(dif>0?dif+" por marcar":Math.abs(dif)+" a mais");
    h+=`<tr data-el="${e.id}"${e.excluido?' class="excl"':""}><td class="cnome"><div class="el" data-abrir="${e.id}">
      <span class="pt" title="${esc(e.posto||"Posto por indicar — clique para configurar")}">${esc(sigla(e.posto))}</span>
      <span class="mat" title="Matrícula">${esc(e.numero||"—")}</span>
      <span class="nm" title="${esc(e.posto)} — ${esc(e.nome)}">${esc(nomeCurto(e.nome))}</span>
      <span class="sal ${cls}" title="${tot} dias de direito, ${mk} marcados">${tx}</span></div></td>`;
    cols.forEach(col=>{
      const s=col.s,on=e.dias.has(s),n=(c.mapa[s]||[]).length;
      let k="c";if(col.ini)k+=" mesini";
      if(!util(s))k+=" nu";
      if(on){k+=" on";if(e.excluido)k+=" excl";else if(n>c.max&&!isento(s))k+=" exd";}
      else if(n>c.max&&!isento(s))k+=" dia-exd";else if(n&&n===c.max)k+=" dia-lim";
      if(isento(s))k+=" isen";
      const tip=`${ptBR(s)} · ${DIASEM[dt(s).getDay()]}`+(util(s)?` · ${n}/${c.max} de férias`:" · dia não útil")
        +(n?": "+(c.mapa[s]||[]).map(x=>x.nome).join(", "):"");
      h+=`<td class="${k}" data-d="${s}" title="${esc(tip)}"></td>`;
    });
    h+="</tr>";
  });
  h+=`<tr class="tot"><td class="cnome">Total por dia (máx. ${c.max})</td>`;
  cols.forEach(col=>{const n=(c.mapa[col.s]||[]).length;
    let k=n>c.max&&!isento(col.s)?"exd":(n&&n===c.max?"lim":"");
    h+=`<td class="${k}">${n||""}</td>`;});
  h+="</tr></tbody></table>";
  box.innerHTML=h;ligarGrelha();
}
function alertas(c){
  const box=document.getElementById("alertas");
  if(!dados.elementos.length){box.innerHTML='<p class="vazio-msg">Sem efetivo carregado.</p>';return;}
  if(!c.excesso.length){box.innerHTML=`<div class="ok-msg">Nenhum dia ultrapassa ${c.max} ${c.max===1?"elemento":"elementos"} em simultâneo. O mapa cumpre o limite de ${dados.limite} %.</div>`;return;}
  const g=[];
  c.excesso.forEach(d=>{
    const ch=c.mapa[d].map(e=>e.nome).sort().join("|"),u=g[g.length-1];
    const seg=u&&(()=>{let p=dt(u.fim);do{p.setDate(p.getDate()+1);}while(!util(iso(p))&&iso(p)<d);return iso(p)===d;})();
    if(u&&u.ch===ch&&seg)u.fim=d;else g.push({ini:d,fim:d,ch,el:c.mapa[d]});
  });
  box.innerHTML=g.map(x=>`<div class="alerta"><b>${x.ini===x.fim?ptBR(x.ini):ptBR(x.ini)+" a "+ptBR(x.fim)}</b> — ${x.el.length} elementos de férias, máximo permitido ${c.max}.
    <div class="quem">${x.el.map(e=>`${esc(e.posto)} ${esc(e.numero)} — ${esc(e.nome)}`).join("<br>")}</div></div>`).join("");
}
function notificar(c){
  if(!dados.elementos.length)return;
  if(c.excesso.length)toast("mau","Fora do limite",`${c.excesso.length} ${c.excesso.length===1?"dia excede":"dias excedem"} os ${dados.limite} % — primeiro a ${ptBR(c.excesso[0])}.`);
  else if(estadoAnt===null||estadoAnt>0)toast("ok","Tudo dentro dos "+dados.limite+" %","O mapa cumpre o limite em todos os dias do ano.");
  else toast("info","Marcação registada",`Máximo permitido em simultâneo: ${c.max}.`);
}
function toast(t,tit,txt){
  const d=document.createElement("div");d.className="tst "+t;d.innerHTML=`<b>${esc(tit)}</b>${esc(txt)}`;
  document.getElementById("toast").appendChild(d);setTimeout(()=>sairToast(d),4200);
}
function sairToast(d){
  if(!d.isConnected||d.classList.contains("sair"))return;
  d.classList.add("sair");
  d.addEventListener("animationend",()=>d.remove(),{once:true});
  setTimeout(()=>d.remove(),500);
}
// Diálogos: abrir a partir do elemento que os chamou e fechar pelo mesmo trajeto.
// Transições CSS (não keyframes) para que uma reabertura a meio do fecho retome do valor atual.
function abrirDlg(dl,origem){
  dl._tok=(dl._tok||0)+1;
  if(!dl.open){
    dl.showModal();
    if(origem&&origem.getBoundingClientRect){
      const r=dl.getBoundingClientRect(),o=origem.getBoundingClientRect();
      dl.style.transformOrigin=`${Math.round(o.left+o.width/2-r.left)}px ${Math.round(o.top+o.height/2-r.top)}px`;
    }else dl.style.transformOrigin="";
    void dl.offsetWidth;
  }
  dl.classList.add("vis");
}
function fecharDlg(dl){
  if(!dl||!dl.open)return;
  const t=dl._tok=(dl._tok||0)+1;
  dl.classList.remove("vis");
  const fim=ev=>{
    if(ev&&(ev.target!==dl||ev.propertyName!=="opacity"))return;
    dl.removeEventListener("transitionend",fim);
    if(dl._tok===t&&!dl.classList.contains("vis")&&dl.open)dl.close();
  };
  dl.addEventListener("transitionend",fim);
  setTimeout(fim,320);
}
document.querySelectorAll("dialog").forEach(dl=>dl.addEventListener("cancel",ev=>{ev.preventDefault();fecharDlg(dl);}));

let arr=null;
function ligarGrelha(){
  const box=document.getElementById("mapa");
  box.querySelectorAll("[data-abrir]").forEach(n=>n.onclick=()=>abrirElem(n.dataset.abrir,n));
}
function aplicar(a,s){
  diasEntre(a.ini<s?a.ini:s,a.ini<s?s:a.ini).filter(util).forEach(d=>{
    if(a.modo==="por")a.e.dias.add(d);else a.e.dias.delete(d);});
  const tr=document.querySelector(`tr[data-el="${a.e.id}"]`);
  if(tr)tr.querySelectorAll("td.c").forEach(td=>td.classList.toggle("on",a.e.dias.has(td.dataset.d)));
}
// Pointer Events: rato e caneta marcam no pointerdown e arrastam 1:1;
// no toque, a célula acende de imediato e só confirma no pointerup se o dedo não deslizou mais de 10 px,
// para que o deslizamento continue a fazer scroll ao mapa.
let toque=null;
const caixaMapa=document.getElementById("mapa");
function celulaEm(x,y){const n=document.elementFromPoint(x,y);return n&&n.closest?n.closest("td.c"):null;}
caixaMapa.addEventListener("pointerdown",ev=>{
  const td=ev.target.closest("td.c");if(!td)return;const s=td.dataset.d;if(!util(s))return;
  const e=dados.elementos.find(x=>x.id===td.closest("tr").dataset.el);if(!e)return;
  if(ev.pointerType==="touch"){
    toque={e,s,td,x:ev.clientX,y:ev.clientY,id:ev.pointerId};td.classList.add("prem");return;}
  if(ev.button!==0)return;
  ev.preventDefault();
  arr={e,ini:s,modo:e.dias.has(s)?"tirar":"por",id:ev.pointerId};aplicar(arr,s);
});
caixaMapa.addEventListener("pointermove",ev=>{
  if(arr&&ev.pointerId===arr.id){
    const td=celulaEm(ev.clientX,ev.clientY);
    if(td&&td.closest("tr").dataset.el===arr.e.id&&util(td.dataset.d))aplicar(arr,td.dataset.d);
  }else if(toque&&ev.pointerId===toque.id&&Math.hypot(ev.clientX-toque.x,ev.clientY-toque.y)>10){
    toque.td.classList.remove("prem");toque=null;}
});
document.addEventListener("pointerup",ev=>{
  if(arr&&ev.pointerId===arr.id){arr=null;render(true);}
  if(toque&&ev.pointerId===toque.id){
    const {e,s,td}=toque;td.classList.remove("prem");toque=null;
    e.dias.has(s)?e.dias.delete(s):e.dias.add(s);render(true);}
});
document.addEventListener("pointercancel",ev=>{
  if(toque&&ev.pointerId===toque.id){toque.td.classList.remove("prem");toque=null;}
  if(arr&&ev.pointerId===arr.id){arr=null;render(true);}
});

const dlg=document.getElementById("dlgElem");
function abrirElem(id,origem){
  const e=dados.elementos.find(x=>x.id===id);if(!e)return;editando=e;
  dlgElemTit.textContent=`${e.posto||""} ${e.numero||""} — ${e.nome}`.trim();
  eP.value=e.posto;eN.value=e.numero;eNome.value=e.nome;eNormais.value=e.normais;
  eIngresso.value=e.ingresso||"";eAntig.value=e.antig;eDesemp.value=e.desemp;eAcum.value=e.acum;
  eExcluido.checked=!!e.excluido;eObs.value=e.obs||"";
  notaAntig();listaPeriodos();aba("dados");abrirDlg(dlg,origem);
}
function notaAntig(){
  const as=editando?anosServico(editando):null;
  eNotaAntig.textContent=as===null?"Indique a data de ingresso para o cálculo automático da coluna Aumentada, ou introduza os dias diretamente."
   :`${as} anos de serviço a 31 de dezembro de ${dados.ano} — ${Math.floor(as/10)} ${Math.floor(as/10)===1?"dia":"dias"} (artigo 32.º, n.º 3).`;
}
function guardarElem(){
  if(!editando)return;const e=editando;
  e.posto=eP.value;e.numero=eN.value;e.nome=eNome.value;e.normais=+eNormais.value||0;
  e.antig=+eAntig.value||0;e.desemp=+eDesemp.value||0;e.acum=+eAcum.value||0;
  e.excluido=eExcluido.checked;e.obs=eObs.value;notaAntig();render(true);
}
["eP","eN","eNome","eNormais","eAntig","eDesemp","eAcum","eExcluido","eObs"].forEach(id=>
  document.getElementById(id).addEventListener("input",guardarElem));
eIngresso.addEventListener("change",()=>{if(!editando)return;editando.ingresso=eIngresso.value;
  const as=anosServico(editando);if(as!==null)eAntig.value=Math.floor(as/10);guardarElem();});
function aba(n){document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("on",t.dataset.tab===n));
  tabDados.classList.toggle("oculto",n!=="dados");tabPeriodos.classList.toggle("oculto",n!=="periodos");}
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>aba(t.dataset.tab));
document.querySelectorAll("[data-fechar]").forEach(b=>b.onclick=()=>fecharDlg(b.closest("dialog")));
function listaPeriodos(){
  const e=editando,ps=periodos(e);
  pLista.innerHTML=ps.length?ps.map(p=>{const n=uteis(p.ini,p.fim).length;
    return `<span class="per${n<3?" aviso":""}"${n<3?' title="Período inferior a três dias úteis — carece de fundamentação (artigo 3.º, n.º 2)."':""}>${ptBR(p.ini)} a ${ptBR(p.fim)} · ${n} ${n===1?"dia útil":"dias úteis"}<button data-del="${p.ini}|${p.fim}">&times;</button></span>`;}).join("")
    :'<p class="nota">Sem períodos marcados.</p>';
  pLista.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{
    const[i,f]=b.dataset.del.split("|");diasEntre(i,f).forEach(d=>e.dias.delete(d));
    listaPeriodos();render(true);});
}
btAddPer.onclick=()=>{
  const i=pIni.value,f=pFim.value||pIni.value;pMsg.innerHTML="";
  if(!i){pMsg.innerHTML='<div class="msg err">Indique a data de início.</div>';return;}
  if(f<i){pMsg.innerHTML='<div class="msg err">A data de fim é anterior à de início.</div>';return;}
  const u=uteis(i,f);
  if(!u.length){pMsg.innerHTML='<div class="msg err">O período não contém dias úteis. As férias não podem iniciar-se em dia de descanso (artigo 3.º, n.º 4).</div>';return;}
  u.forEach(d=>editando.dias.add(d));
  if(!util(i))pMsg.innerHTML='<div class="msg info">O período começa em dia não útil. Confirme a data.</div>';
  else if(u.length<3)pMsg.innerHTML='<div class="msg info">Período inferior a três dias úteis: só é autorizado em situação excecional devidamente fundamentada.</div>';
  pIni.value=pFim.value="";listaPeriodos();render(true);
};
btApagarElem.onclick=()=>{dados.elementos=dados.elementos.filter(x=>x.id!==editando.id);fecharDlg(dlg);render(true);};
btAdd.onclick=()=>{const e=novo({nome:"Novo elemento"});dados.elementos.push(e);render();abrirElem(e.id,btAdd);};
function novo(o){return Object.assign({id:uid(),posto:"",numero:"",nome:"",normais:22,antig:0,desemp:0,acum:0,
  ingresso:"",excluido:false,obs:"",dias:new Set()},o);}

btIsencoes.onclick=()=>{listaIsen();abrirDlg(dlgIsen,btIsencoes);};
function listaIsen(){
  iLista.innerHTML=dados.isencoes.length?dados.isencoes.map(i=>
    `<span class="per">${ptBR(i.ini)} a ${ptBR(i.fim)}${i.motivo?" · "+esc(i.motivo):""}<button data-di="${i.id}">&times;</button></span>`).join("")
    :'<p class="nota">Sem períodos de exceção definidos.</p>';
  iLista.querySelectorAll("[data-di]").forEach(x=>x.onclick=()=>{
    dados.isencoes=dados.isencoes.filter(i=>i.id!==x.dataset.di);listaIsen();render(true);});
}
btAddIsen.onclick=()=>{if(!iIni.value||!iFim.value||iFim.value<iIni.value)return;
  dados.isencoes.push({id:uid(),ini:iIni.value,fim:iFim.value,motivo:iMot.value});
  iIni.value=iFim.value=iMot.value="";listaIsen();render(true);};

const bind=(id,k,num)=>{const el=document.getElementById(id);
  el.addEventListener("input",()=>{dados[k]=num?(+el.value||0):el.value;render(k==="limite");});};
bind("fComando","comando");bind("fNucleo","nucleo");bind("fEsquadra","esquadra");
bind("fLimite","limite",true);bind("fAno","ano",true);
fVista.addEventListener("change",()=>{vista=fVista.value;render();});
function topo(){fAno.value=dados.ano;fComando.value=dados.comando;fNucleo.value=dados.nucleo;
  fEsquadra.value=dados.esquadra;fLimite.value=dados.limite;sincNucleo();}
function sincNucleo(){
  const s=fNucleoSel,v=(dados.nucleo||"").trim();
  const tem=[...s.options].some(o=>o.value===v&&v!=="");
  s.value=v===""?"":(tem?v:"__outro");
  wrapNucleo.classList.toggle("oculto",s.value!=="__outro");
}
fNucleoSel.addEventListener("change",()=>{
  if(fNucleoSel.value==="__outro"){wrapNucleo.classList.remove("oculto");fNucleo.focus();return;}
  wrapNucleo.classList.add("oculto");
  fNucleo.value=fNucleoSel.value;dados.nucleo=fNucleoSel.value;render();
});
dlPostos.innerHTML="";POSTOS.forEach(p=>{const o=document.createElement("option");o.value=p;dlPostos.appendChild(o);});

btImportar.onclick=()=>inpXlsx.click();
inpXlsx.onchange=async ev=>{
  const f=ev.target.files[0];if(!f)return;
  try{
    const wb=XLSX.read(await f.arrayBuffer(),{type:"array"});
    const A=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:null});
    const txt=(r,c)=>{const v=A[r]&&A[r][c];return v==null?"":String(v).trim();};
    let ano=null,com="",nuc="",esq="",hdr=-1;
    for(let r=0;r<Math.min(A.length,30);r++)for(let c=0;c<8;c++){
      const v=txt(r,c).toLowerCase();
      if(v.startsWith("ano"))ano=parseInt(txt(r,c+2)||txt(r,c+1))||ano;
      if(v.startsWith("comando"))com=txt(r,c+2)||txt(r,c+1);
      if(v.startsWith("divisão")||v.startsWith("divisao")||v.startsWith("núcleo"))nuc=txt(r,c+2)||txt(r,c+1);
      if(v.startsWith("esquadra"))esq=txt(r,c+2)||txt(r,c+1);
      if(v==="posto"&&txt(r,c+2).toLowerCase().startsWith("nome"))hdr=r;
    }
    if(hdr<0)throw new Error("não foi encontrada a linha com as colunas Posto, Número e Nome");
    const cP=A[hdr].findIndex(x=>String(x||"").trim().toLowerCase()==="posto");
    const cNum=cP+1,cNome=cP+2,cN=cNome+1,cA=cN+1,cD=cA+1,cAc=cD+1,cM=cAc+2,cObs=cM+24;
    dados.ano=ano||dados.ano;dados.comando=com;dados.nucleo=nuc;dados.esquadra=esq;dados.elementos=[];
    let ult=null,vaz=0;
    for(let r=hdr+1;r<A.length;r++){
      const nome=txt(r,cNome);
      if(!nome&&!(A[r]||[]).slice(cM,cM+24).some(v=>v!=null&&v!==""))
        {if(++vaz>25)break;continue;}
      vaz=0;let alvo=ult;
      if(nome){alvo=novo({posto:txt(r,cP),numero:txt(r,cNum),nome,
        normais:+txt(r,cN)||22,antig:+txt(r,cA)||0,desemp:+txt(r,cD)||0,acum:+txt(r,cAc)||0,obs:txt(r,cObs)});
        dados.elementos.push(alvo);ult=alvo;}
      if(!alvo)continue;
      for(let m=0;m<12;m++){
        const i=parseInt(txt(r,cM+m*2)),fm=parseInt(txt(r,cM+m*2+1));
        if(!i||i<1||i>31)continue;
        const nd=new Date(dados.ano,m+1,0).getDate(),d1=Math.min(i,nd);
        const d2=(fm&&fm>=d1&&fm<=nd)?fm:d1,mm=String(m+1).padStart(2,"0");
        uteis(`${dados.ano}-${mm}-${String(d1).padStart(2,"0")}`,`${dados.ano}-${mm}-${String(d2).padStart(2,"0")}`)
          .forEach(d=>alvo.dias.add(d));
      }
    }
    infoFicheiro.textContent=`${f.name} — ${dados.elementos.length} elementos importados`;
    topo();render(true);
  }catch(err){infoFicheiro.textContent="Não foi possível ler o ficheiro: "+err.message;
    toast("mau","Importação falhou",err.message);}
  ev.target.value="";
};

function baixar(b,n){if(window.__capturaBaixar)return window.__capturaBaixar(b,n);
  const fr=new FileReader();
  fr.onload=()=>{
    const u=fr.result;
    const a=document.createElement("a");
    a.href=u;a.download=n;a.rel="noopener";a.style.display="none";
    document.body.appendChild(a);a.click();
    setTimeout(()=>a.remove(),100);
    const t=document.createElement("div");t.className="tst ok";t.style.pointerEvents="auto";
    t.innerHTML='<b>Ficheiro pronto</b><span class="ln1"></span>';
    const l1=document.createElement("a");l1.href=u;l1.download=n;l1.style.fontWeight="700";
    l1.textContent="Transferir "+n;
    l1.onclick=ev=>{
      // último recurso: partilhar/guardar via sistema (funciona onde o download é bloqueado)
      setTimeout(async()=>{
        try{
          const f=new File([b],n,{type:b.type||"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
          if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:n});
        }catch(e){}
      },600);
    };
    t.querySelector(".ln1").replaceWith(l1);
    document.getElementById("toast").appendChild(t);
    setTimeout(()=>sairToast(t),120000);
  };
  fr.readAsDataURL(b);
}
btGuardar.onclick=()=>{
  const o={...dados,elementos:dados.elementos.map(e=>({...e,dias:[...e.dias]}))};
  baixar(new Blob([JSON.stringify(o)],{type:"application/json"}),`mapa_ferias_${dados.ano}.json`);
  toast("info","Projeto guardado","Reabra-o depois com “Abrir projeto”.");};
btAbrir.onclick=()=>inpJson.click();
inpJson.onchange=async ev=>{const f=ev.target.files[0];if(!f)return;
  try{const o=JSON.parse(await f.text());
    o.elementos=(o.elementos||[]).map(e=>({...e,dias:new Set(e.dias||[])}));
    dados=Object.assign({isencoes:[]},o);infoFicheiro.textContent=f.name+" — projeto aberto";
    topo();render(true);}catch(e){toast("mau","Ficheiro inválido","Não foi possível abrir este projeto.");}
  ev.target.value="";};

/* ---------- exportação no formato do mapa oficial ---------- */
/* preenche a folha do modelo criando as células em falta e preservando os estilos */
function colIdx(ref){const l=ref.match(/^[A-Z]+/)[0];let n=0;for(const c of l)n=n*26+(c.charCodeAt(0)-64);return n-1;}
function celXml(ref,v,s){
  const sa=s!==undefined&&s!==null&&s!==""?' s="'+s+'"':"";
  if(v===""||v===undefined||v===null)return '<c r="'+ref+'"'+sa+'/>';
  if(typeof v==="number"&&!isNaN(v))return '<c r="'+ref+'"'+sa+'><v>'+v+'</v></c>';
  return '<c r="'+ref+'"'+sa+' t="inlineStr"><is><t xml:space="preserve">'+escXml(v)+'</t></is></c>';
}
function preencherFolha(xml,vals){
  const sdIni=xml.indexOf("<sheetData"),sdIniFim=xml.indexOf(">",sdIni)+1;
  const sdFim=xml.indexOf("</sheetData>");
  if(sdIni<0||sdFim<0)throw new Error("Modelo do mapa inválido.");
  const corpo=xml.slice(sdIniFim,sdFim);
  const linhas=new Map(),attrsLinha=new Map();
  const reRow=/<row\b([^>]*)(?:\/>|>([\s\S]*?)<\/row>)/g;let m;
  while((m=reRow.exec(corpo))){
    const n=+((m[1].match(/\sr="(\d+)"/)||[])[1]||0);if(!n)continue;
    attrsLinha.set(n,m[1]);
    const cs=new Map();
    const reC=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let c;
    while((c=reC.exec(m[2]||""))){
      const ref=(c[1].match(/\sr="([A-Z]+\d+)"/)||[])[1];if(!ref)continue;
      cs.set(colIdx(ref),{ref:ref,xml:c[0],s:(c[1].match(/\ss="(\d+)"/)||[])[1]});
    }
    linhas.set(n,cs);
  }
  const estilos=new Map();
  for(const n of [7,8,9,10]){const cs=linhas.get(n);if(!cs)continue;
    cs.forEach((v,k)=>{if(!estilos.has(k)&&v.s!==undefined)estilos.set(k,v.s);});}
  for(const ref in vals){
    const n=+ref.match(/\d+/)[0],i=colIdx(ref);
    if(!linhas.has(n)){linhas.set(n,new Map());attrsLinha.set(n,' r="'+n+'"');}
    const cs=linhas.get(n),ant=cs.get(i);
    const s=ant&&ant.s!==undefined?ant.s:estilos.get(i);
    cs.set(i,{ref:ref,xml:celXml(ref,vals[ref],s),s:s});
  }
  const ns=[...linhas.keys()].sort((a,b)=>a-b);
  let out="";
  for(const n of ns){
    const cs=linhas.get(n);
    const ks=[...cs.keys()].sort((a,b)=>a-b);
    let at=attrsLinha.get(n)||(' r="'+n+'"');
    at=at.replace(/\s(spans|x14ac:dyDescent)="[^"]*"/g,"");
    out+="<row"+at+">"+ks.map(k=>cs.get(k).xml).join("")+"</row>";
  }
  return xml.slice(0,sdIniFim)+out+xml.slice(sdFim);
}

const COL=n=>{let s="";n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=(n-m-1)/26;}return s;};
function b64bytes(b64){const bin=atob(b64),u=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u;}
function escXml(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
btExportar.onclick=async()=>{
  if(!dados.elementos.length){toast("mau","Nada a exportar","Não há elementos no mapa.");return;}
  try{
    const vals={D2:dados.ano,D3:dados.comando,D4:dados.nucleo,D5:dados.esquadra};
    let r=7;const LIM=300;
    for(let n=7;n<=LIM;n++)for(let ci=1;ci<=33;ci++)vals[COL(ci)+n]="";
    for(const e of dados.elementos){
      if(r>LIM)break;
      const pm={};periodos(e).forEach(p=>{const m=dt(p.ini).getMonth();(pm[m]=pm[m]||[]).push(p);});
      const nl=Math.max(1,...Object.values(pm).map(x=>x.length),1);
      for(let l=0;l<nl&&r<=LIM;l++,r++){
        if(l===0){
          vals["B"+r]=e.posto;vals["C"+r]=isNaN(+e.numero)||e.numero===""?e.numero:+e.numero;
          vals["D"+r]=e.nome;vals["E"+r]=+e.normais;vals["F"+r]=+e.antig;
          vals["G"+r]=+e.desemp;vals["H"+r]=+e.acum;vals["I"+r]=totalDias(e);
          if(e.obs)vals["AH"+r]=e.obs;
        }
        for(let m=0;m<12;m++){
          const p=(pm[m]||[])[l];if(!p)continue;
          vals[COL(9+m*2)+r]=dt(p.ini).getDate();
          vals[COL(10+m*2)+r]=dt(p.fim).getDate();
        }
      }
    }
    const zip=await JSZip.loadAsync(b64bytes(window.TPL_B64.trim()));
    let xml=await zip.file("xl/worksheets/sheet1.xml").async("string");
    xml=preencherFolha(xml,vals);
    zip.file("xl/worksheets/sheet1.xml",xml);
    const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE",
      mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
    const nm=(dados.nucleo||dados.esquadra||"SERVICO").toUpperCase().replace(/[^\wÀ-ÿ]+/g,"_").slice(0,40);
    baixar(blob,`MAPA_DE_FERIAS_${nm}_${dados.ano}.xlsx`);
    toast("info","Mapa exportado",`${dados.elementos.length} elementos no formato do mapa oficial.`);
  }catch(err){toast("mau","Exportação falhou",err.message);}
};

topo();render();

}
(function(){
  const go=()=>{ if(document.getElementById('mapaReady')&&document.getElementById('mapa')) { try{ initMapaFerias(); }catch(e){ console.error(e); } } else setTimeout(go,60); };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go();
})();
