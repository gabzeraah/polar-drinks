import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const $ = s => document.querySelector(s);
const loginPanel=$('#login-panel'), dashboard=$('#dashboard'), loginMessage=$('#login-message'), adminMessage=$('#admin-message');
let supabase=null, currentPhoto=null, drinks=[];
const configured=SUPABASE_URL && SUPABASE_ANON_KEY;

function money(v){return Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});}
function msg(el,text){el.textContent=text;}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function resetForm(){
  $('#drink-form').reset();$('#drink-id').value='';currentPhoto=null;$('#cancel-edit').hidden=true;$('#save-drink').textContent='SALVAR DRINK';
}
function showDashboard(){loginPanel.hidden=true;dashboard.hidden=false;loadDrinks();}
async function loadDrinks(){
  const {data,error}=await supabase.from('drinks').select('*').order('created_at',{ascending:false});
  if(error){msg(adminMessage,'Erro ao carregar: '+error.message);return;}
  drinks=data||[];const list=$('#admin-list');list.innerHTML='';
  if(!drinks.length){list.innerHTML='<p>Você ainda não cadastrou drinks. Use o formulário acima para começar.</p>';return;}
  drinks.forEach(d=>{
    const row=document.createElement('div');row.className='admin-item';
    row.innerHTML=`${d.photo_url?`<img src="${d.photo_url}" alt="">`:'<div class="thumb-placeholder">🍹</div>'}<div class="admin-item-info"><strong>${escapeHtml(d.name)} ${d.active?'':'(inativo)'}</strong><small>${money(d.price)} · ${escapeHtml(d.category)}</small></div><div class="admin-item-actions"><button data-edit="${d.id}">Editar</button><button data-toggle="${d.id}">${d.active?'Ocultar':'Ativar'}</button><button class="delete" data-delete="${d.id}">Excluir</button></div>`;
    list.appendChild(row);
  });
  list.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editDrink(b.dataset.edit));
  list.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>toggleDrink(b.dataset.toggle));
  list.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteDrink(b.dataset.delete));
}
function editDrink(id){
  const d=drinks.find(x=>x.id===id);if(!d)return;
  $('#drink-id').value=d.id;$('#drink-name').value=d.name;$('#drink-category').value=d.category;$('#drink-ingredients').value=d.ingredients;$('#drink-price').value=d.price;currentPhoto=d.photo_url||null;$('#cancel-edit').hidden=false;$('#save-drink').textContent='ATUALIZAR DRINK';window.scrollTo({top:0,behavior:'smooth'});
}
async function uploadPhoto(file){
  const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');
  const path=`${crypto.randomUUID()}.${ext}`;
  const {error}=await supabase.storage.from('drink-photos').upload(path,file,{upsert:false,contentType:file.type});
  if(error)throw error;
  const {data}=supabase.storage.from('drink-photos').getPublicUrl(path);
  return data.publicUrl;
}
async function toggleDrink(id){
  const d=drinks.find(x=>x.id===id);if(!d)return;
  const {error}=await supabase.from('drinks').update({active:!d.active}).eq('id',id);
  if(error)msg(adminMessage,'Erro: '+error.message);else{msg(adminMessage,'Visibilidade atualizada.');loadDrinks();}
}
async function deleteDrink(id){
  if(!confirm('Tem certeza que deseja excluir este drink?'))return;
  const {error}=await supabase.from('drinks').delete().eq('id',id);
  if(error)msg(adminMessage,'Erro ao excluir: '+error.message);else{msg(adminMessage,'Drink excluído.');loadDrinks();}
}

if(!configured){msg(loginMessage,'Antes de entrar, configure SUPABASE_URL e SUPABASE_ANON_KEY no arquivo config.js. Veja LEIA-ME.txt.');}
else{
  supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  const {data:{session}}=await supabase.auth.getSession();
  if(session)showDashboard();
  supabase.auth.onAuthStateChange((_event,session)=>{if(session)showDashboard();else{dashboard.hidden=true;loginPanel.hidden=false;}});
}
$('#login-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!supabase){msg(loginMessage,'Configure o Supabase primeiro.');return;}
  msg(loginMessage,'Entrando...');
  const {error}=await supabase.auth.signInWithPassword({email:$('#email').value,password:$('#password').value});
  msg(loginMessage,error?'Não foi possível entrar. Confira e-mail e senha.':'');
});
$('#logout').onclick=async()=>{await supabase.auth.signOut();};
$('#cancel-edit').onclick=resetForm;
$('#drink-form').addEventListener('submit',async e=>{
  e.preventDefault();if(!supabase)return;
  const save=$('#save-drink');save.disabled=true;msg(adminMessage,'Salvando drink...');
  try{
    const file=$('#drink-photo').files[0];let photo_url=currentPhoto;
    if(file)photo_url=await uploadPhoto(file);
    const payload={name:$('#drink-name').value.trim(),category:$('#drink-category').value,ingredients:$('#drink-ingredients').value.trim(),price:Number($('#drink-price').value),photo_url,active:true};
    const id=$('#drink-id').value;
    const result=id?await supabase.from('drinks').update(payload).eq('id',id):await supabase.from('drinks').insert(payload);
    if(result.error)throw result.error;
    msg(adminMessage,'Drink salvo com sucesso!');resetForm();await loadDrinks();
  }catch(err){console.error(err);msg(adminMessage,'Não foi possível salvar. Confira a configuração e as permissões do Supabase.');}
  finally{save.disabled=false;}
});
