import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const {makeEnv}=require('./gas_mock.cjs');
function env(){const e=makeEnv(),g=e.g;g.setup_();for(const f of ['CareCore.gs','CareServer.gs','DriveImport.gs'])vm.runInContext(fs.readFileSync(new URL('../db-demo/production/'+f,import.meta.url),'utf8'),g);
 g.appendRows_('residents',[{resident_id:'U001',site_id:'yururia',display_name:'架空利用者',active:'1'}]);g.appendRows_('staff',[{staff_id:'S001',site_id:'yururia',display_name:'架空職員',active:'1'}]);Object.keys(e.cache).forEach(k=>delete e.cache[k]);
 Object.assign(e.props,{ADMIN_KEY_HASH:g.sha256_('OWNER-A'),VIEWER_KEY_HASH:g.sha256_('OWNER-V'),CARE_PARTNER_ADMIN_HASH:g.sha256_('PARTNER-A'),CARE_PARTNER_VIEWER_HASH:g.sha256_('PARTNER-V'),CARE_PARTNER_ADMIN_ACTIVE:'1',CARE_PARTNER_VIEWER_ACTIVE:'1'});
 g.careBackup_=()=>({});return e;}
const answer='save_date_time,site_code,user_id,question_no_1,user_answer_1,user_answer_ai_summary_1,site_name\n2026/12/11 09:00,yururia,U001,D1,元気です,体調良好,ゆるり・あ鶴舞\n';
test('all four existing roles read; only owner/partner admins import and review; partner cannot access Drive or legacy admin',()=>{const e=env(),g=e.g;g.careArchiveFiles_=()=>{};const before=JSON.stringify(e.props);
 for(const [key,role] of [['OWNER-A','admin'],['OWNER-V','viewer'],['PARTNER-A','partner_admin'],['PARTNER-V','partner_viewer']]){const s=g.adminCareSnapshot(key);assert.equal(s.role,role);assert.equal(!!s.advanced_url,role==='admin');}
 for(const key of ['OWNER-V','PARTNER-V'])assert.throws(()=>g.adminCareImport(key,{files:[{name:'answer.csv',text:answer}]}),/管理キー/);
 let s=g.adminCareImport('PARTNER-A',{files:[{name:'answer.csv',text:answer}],site_id:'yururia',revision:0});const r=s.records[0];
 s=g.adminCareHealthReview('PARTNER-A',g.CareData.key(r),{staff_id:'S001',note:'確認'},s.revision);assert.equal(s.records[0].review.note,'確認');
 for(const key of ['OWNER-V','PARTNER-V'])assert.throws(()=>g.adminCareHealthReview(key,g.CareData.key(r),{staff_id:'S001'},s.revision),/管理キー/);
 for(const key of ['PARTNER-A','PARTNER-V']){assert.throws(()=>g.adminCareDriveStatus(key));assert.throws(()=>g.adminLogin(key));assert.throws(()=>g.adminCareRestore(key,{},s.revision));}
 assert.equal(JSON.stringify(e.props),before);e.props.CARE_PARTNER_ADMIN_ACTIVE='0';assert.throws(()=>g.adminCareSnapshot('PARTNER-A'),/停止/);
});
test('raw archive excludes credential CSV even in a mixed import',()=>{const {g}=env();let archived=[];g.careStorage_=()=>({csv:'test'});g.DriveApp.getFolderById=()=>({getFilesByName:()=>({hasNext:()=>false}),createFile:b=>archived.push(b)});g.Utilities.newBlob=(text,type,name)=>({text,type,name});
 const privateCsv={name:'health_check_user_list.csv',text:'site_code,pincode,user_id,user_name,d,c,m\nyururia,0420,U001,架空,1,1,1\n'};
 g.adminCareImport('OWNER-A',{files:[privateCsv,{name:'answer.csv',text:answer}],site_id:'yururia',revision:0});assert.equal(archived.length,1);assert.ok(!JSON.stringify(archived).includes('0420'));assert.match(archived[0].name,/answer.csv$/);
});
