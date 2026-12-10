/* UI follows server permissions; it is never the authorization boundary. */
window.CareAccessUI=function(api){
 const {$,remote,reviewServer,rpc,action,toast}=api;
 const role=()=>api.getState()?.role||'';
 const canManage=()=>!remote||role()==='admin';
 const canImport=()=>!remote||role()==='admin'||role()==='partner_admin';
 const labels={admin:'所有者・管理',viewer:'所有者・閲覧',partner_admin:'ジェネラス・CSV取込担当',partner_viewer:'ジェネラス・閲覧'};
 function apply(){
  document.querySelectorAll('[data-owner-only]').forEach(e=>e.classList.toggle('permission-hidden',!canManage()));
  document.querySelectorAll('[data-limited-only]').forEach(e=>e.classList.toggle('permission-hidden',canManage()));
  document.querySelectorAll('[data-view="upload"],#uploadButton,[data-import-only]').forEach(e=>e.classList.toggle('permission-hidden',!canImport()));
  $('#accessRole').textContent=remote?(labels[role()]||''):'確認環境';
  $('#partnerAccessCard').classList.toggle('permission-hidden',!remote||reviewServer||!canManage()||api.isSample());
  $('#limitedAccessDescription').textContent=canImport()?'手元のCSVを選択して照合・取込できます。記録の閲覧・集計・CSVやPDFの出力も利用できます。マスタの変更は所有者に依頼してください。':'記録と登録済みマスタの閲覧、集計、CSV・PDF出力を利用できます。CSVの取込やマスタの変更はできません。';
  if(!canManage()){
   $('#driveIntake').classList.add('hidden');$('#localIntake').classList.remove('hidden');
   document.querySelectorAll('[data-intake]').forEach(e=>e.classList.toggle('selected',e.dataset.intake==='local'));
  }
 }
 function showIssued(result){
  const keys=result.keys||{},box=$('#partnerKeyResults');box.replaceChildren();
  for(const kind of ['admin','viewer'])if(keys[kind]){
   const row=document.createElement('p'),label=document.createElement('strong'),code=document.createElement('code');
   label.textContent=kind==='admin'?'ジェネラス管理キー（CSV取込用）：':'ジェネラス閲覧キー：';code.textContent=keys[kind];row.append(label,document.createElement('br'),code);box.append(row);
  }
  if(Object.keys(keys).length){const note=document.createElement('p');note.className='small-note';note.textContent='新しいキーはこの画面でのみ表示します。担当者へ安全に渡してください。キーを再発行すると以前の同じ種類のキーは使えなくなります。';box.append(note);}
  else box.textContent='すでに発行済みです。キーを失った場合は、該当するキーを再発行してください。';
  renderStatus(result.status);
 }
 function requireOwner(){if(!canManage()||api.isSample())throw Error('実データの所有者管理画面で操作してください。');}
 function renderStatus(status){
  const target=$('#partnerKeyStatus');target.replaceChildren();
  for(const kind of ['admin','viewer']){
   const entry=status[kind],row=document.createElement('div');row.className='partner-key-row';
   const label=document.createElement('p');label.textContent=(kind==='admin'?'管理キー（CSV取込用）':'閲覧キー')+'：'+(!entry.issued?'未発行':entry.enabled?'有効':'停止中')+(entry.hint?' ／ 末尾 '+entry.hint:'');row.append(label);
   if(entry.issued){
    const toggle=document.createElement('button');toggle.className='button secondary small';toggle.textContent=entry.enabled?'このキーを停止':'このキーを再開';
    toggle.onclick=()=>action(async()=>{requireOwner();if(!confirm((entry.enabled?'停止':'再開')+'すると、この種類のジェネラス用キーの利用可否が変わります。実行しますか？'))return;renderStatus(await rpc('adminSetPartnerAccess',kind,!entry.enabled));toast('キーの利用状態を更新しました');});
    const rotate=document.createElement('button');rotate.className='button secondary small';rotate.textContent='このキーを再発行';rotate.onclick=()=>action(async()=>{requireOwner();if(!confirm('現在の'+(kind==='admin'?'ジェネラス管理キー':'ジェネラス閲覧キー')+'を無効にして、新しいキーを発行しますか？'))return;showIssued(await rpc('adminRotatePartnerKey',kind));});row.append(toggle,rotate);
   }
   target.append(row);
  }
  $('#issuePartnerKeys').classList.toggle('hidden',status.admin.issued&&status.viewer.issued);
 }
 async function renderSettings(){
  if(!remote||reviewServer||!canManage()||api.isSample())return;
  try{renderStatus(await rpc('adminPartnerAccessStatus'));}catch(e){$('#partnerKeyStatus').textContent='キーの状態を確認できません：'+e.message;}
 }
 $('#issuePartnerKeys').onclick=()=>action(async()=>{requireOwner();showIssued(await rpc('adminCreatePartnerKeys'));});
 return {canManage,canImport,apply,renderSettings};
};
