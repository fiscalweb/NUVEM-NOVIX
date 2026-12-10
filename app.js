import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY, API_BASE_URL } from "./config.js";

const $ = (id) => document.getElementById(id);
$("year").textContent = new Date().getFullYear();
const configured = !SUPABASE_URL.includes("SEU-PROJETO") && !SUPABASE_ANON_KEY.includes("SUA_CHAVE") && !API_BASE_URL.includes("SEU-WORKER");
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let mode = "login", currentSession = null;

function message(id, text, ok=false){ const el=$(id); el.textContent=text; el.className="message"+(ok?" ok":""); }
function setMode(next){ mode=next; $("loginTab").classList.toggle("active",mode==="login"); $("signupTab").classList.toggle("active",mode==="signup"); $("authSubmit").textContent=mode==="login"?"Entrar na minha nuvem":"Criar minha conta"; $("password").autocomplete=mode==="login"?"current-password":"new-password"; message("authMessage",""); }
$("loginTab").onclick=()=>setMode("login"); $("signupTab").onclick=()=>setMode("signup");

async function api(path, options={}) {
  if(!currentSession) throw new Error("Sua sessão expirou. Entre novamente.");
  const headers = new Headers(options.headers || {});
  headers.set("Authorization",`Bearer ${currentSession.access_token}`);
  const response=await fetch(API_BASE_URL+path,{...options,headers});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error || "Não foi possível concluir a operação.");
  return data;
}
function formatSize(bytes){ if(bytes<1024) return bytes+" B"; if(bytes<1048576) return (bytes/1024).toFixed(1)+" KB"; return (bytes/1048576).toFixed(1)+" MB"; }
function showAuth(){ $("authView").hidden=false; $("cloudView").hidden=true; }
function showCloud(){ $("authView").hidden=true; $("cloudView").hidden=false; $("userEmail").textContent=currentSession.user.email||""; loadFiles(); }
async function refreshSession(){ if(!supabase){ showAuth(); message("authMessage","Configure config.js antes de usar o Novix Cloud."); return; } const {data}=await supabase.auth.getSession(); currentSession=data.session; if(currentSession) showCloud(); else showAuth(); }
$("authForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!supabase){message("authMessage","Configure primeiro o arquivo config.js.");return;}
  const email=$("email").value.trim(), password=$("password").value;
  $("authSubmit").disabled=true; message("authMessage","Aguarde...");
  try{
    if(mode==="signup"){
      const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});
      if(error) throw error;
      if(data.session){currentSession=data.session;showCloud();}
      else message("authMessage","Cadastro iniciado! Confira seu e-mail para confirmar a conta.",true);
    }else{
      const {data,error}=await supabase.auth.signInWithPassword({email,password}); if(error) throw error; currentSession=data.session; showCloud();
    }
  }catch(err){message("authMessage",err.message||"Erro ao acessar a conta.");}
  finally{$("authSubmit").disabled=false;}
});
$("logoutBtn").onclick=async()=>{await supabase.auth.signOut();currentSession=null;showAuth();};
async function loadFiles(){
  try{
    const data=await api("/api/files");
    const used=Number(data.usedBytes||0), quota=Number(data.quotaBytes||1073741824);
    $("usageText").textContent=formatSize(used)+" utilizados";
    $("usedText").textContent=formatSize(used)+" usados";
    $("meterFill").style.width=Math.min(100,used/quota*100)+"%";
    const list=$("fileList"); list.innerHTML="";
    if(!data.files?.length){list.innerHTML='<div class="empty">Sua nuvem está vazia. Envie seu primeiro arquivo!</div>';return;}
    for(const file of data.files){
      const row=document.createElement("div");row.className="file-row";
      const name=document.createElement("span");name.className="file-name";name.textContent=file.name;name.title=file.name;
      const size=document.createElement("span");size.className="file-size";size.textContent=formatSize(file.size);
      const actions=document.createElement("div");actions.className="actions";
      const down=document.createElement("button");down.type="button";down.textContent="Baixar";down.onclick=()=>downloadFile(file.id,file.name);
      const del=document.createElement("button");del.type="button";del.textContent="Excluir";del.onclick=()=>deleteFile(file.id);
      actions.append(down,del);row.append(name,size,actions);list.append(row);
    }
  }catch(err){message("cloudMessage",err.message);}
}
async function upload(file){
  if(!file)return;
  if(file.size>25*1024*1024){message("cloudMessage","Nesta versão, cada envio pode ter no máximo 25 MB.");return;}
  message("cloudMessage","Enviando "+file.name+"...");
  try{const form=new FormData();form.append("file",file);await api("/api/files",{method:"POST",body:form});message("cloudMessage","Arquivo enviado com segurança.",true);await loadFiles();}
  catch(err){message("cloudMessage",err.message);}
  $("fileInput").value="";
}
$("fileInput").addEventListener("change",e=>upload(e.target.files[0]));
async function downloadFile(id,name){
  try{const response=await fetch(API_BASE_URL+"/api/files/"+encodeURIComponent(id)+"/download",{headers:{Authorization:"Bearer "+currentSession.access_token}});
    if(!response.ok){const d=await response.json().catch(()=>({}));throw new Error(d.error||"Falha no download.");}
    const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
  }catch(err){message("cloudMessage",err.message);}
}
async function deleteFile(id){if(!confirm("Excluir este arquivo? Esta ação não pode ser desfeita."))return;try{await api("/api/files/"+encodeURIComponent(id),{method:"DELETE"});message("cloudMessage","Arquivo excluído.",true);await loadFiles();}catch(err){message("cloudMessage",err.message);}}
const dz=$("dropZone");["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add("dragging");}));["dragleave","drop"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.remove("dragging");}));dz.addEventListener("drop",e=>upload(e.dataTransfer.files[0]));
if(supabase) supabase.auth.onAuthStateChange((_event,session)=>{currentSession=session;if(session && $("cloudView").hidden)showCloud();if(!session)showAuth();});
refreshSession();