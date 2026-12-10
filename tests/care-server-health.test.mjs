// 本番（Google Apps Script）側：健康チェックCSVの取込・設問マスタ保存・確認済みの保存を模擬Google環境で検証。
// 実行：node tools/build-production.mjs の後、node --test tests/care-server-health.test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const {makeEnv}=require('./gas_mock.cjs');
function env(){const e=makeEnv(),g=e.g;g.setup_();for(const f of ['CareCore.gs','CareServer.gs','DriveImport.gs'])vm.runInContext(fs.readFileSync(new URL('../db-demo/production/'+f,import.meta.url),'utf8'),g,{filename:f});
 g.appendRows_('residents',[{resident_id:'U001',site_id:'yururia',display_name:'利用者A',active:'1'},{resident_id:'U002',site_id:'yururia',display_name:'利用者B',active:'1'}]);g.appendRows_('staff',[{staff_id:'S001',site_id:'yururia',display_name:'職員A',active:'1'}]);e.cache&&Object.keys(e.cache).forEach(k=>delete e.cache[k]);
 e.key='A-test';e.props.ADMIN_KEY_HASH=g.sha256_(e.key);e.props.VIEWER_KEY_HASH=g.sha256_('V-test');g.careArchiveFiles_=()=>{};g.careBackup_=()=>({});return e;}
const ANS='save_date_time,site_code,user_id,question_no_1,user_answer_1,user_answer_ai_summary_1,question_no_2,user_answer_2,user_answer_ai_summary_2,site_name\n2026/12/10 9:05,001,U001,D1,元気です,体調良好。,M1,お茶,お茶が楽しみ。,ゆるり・あ鶴舞\n';
const Q='question_id,question,prompt_beginning,prompt_end\nD1,今日の体調は,方針,形式\n';
test('import answers + question master, then mark reviewed; snapshot keeps both; re-import does not lose the review',()=>{const e=env(),g=e.g;let s=g.adminCareImport(e.key,{files:[{name:'health_check_answer_list.csv',text:ANS},{name:'health_check_question_list.csv',text:Q}],site_id:'yururia',revision:0});
 const r=s.records.find(x=>x.type==='health');assert.ok(r);assert.equal(r.answers.length,2);assert.equal(r.staff_id,'');assert.equal(s.health_questions.length,1);assert.equal(s.health_questions[0].question,'今日の体調は');
 assert.throws(()=>g.adminCareHealthReview('V-test',g.CareData.key(r),{staff_id:'S001'},s.revision),/管理キー/);assert.throws(()=>g.adminCareHealthReview(e.key,g.CareData.key(r),{staff_id:'S999'},s.revision),/マスタ/);
 s=g.adminCareHealthReview(e.key,g.CareData.key(r),{staff_id:'S001',note:'確認'},s.revision);const rv=s.records.find(x=>x.type==='health');assert.equal(rv.review.staff_id,'S001');assert.equal(rv.review.note,'確認');
 assert.throws(()=>g.adminCareHealthReview(e.key,g.CareData.key(r),null,s.revision-1),/更新されました/);
 s=g.adminCareImport(e.key,{files:[{name:'again.csv',text:ANS}],site_id:'yururia',revision:s.revision});assert.equal(s.records.filter(x=>x.type==='health').length,1);assert.equal(s.records.find(x=>x.type==='health').review.staff_id,'S001');
 s=g.adminCareHealthReview(e.key,g.CareData.key(r),null,s.revision);assert.equal(s.records.find(x=>x.type==='health').review,undefined);});
test('PIN list CSV alone imports nothing and stores no PIN',()=>{const e=env(),g=e.g;const s=g.adminCareImport(e.key,{files:[{name:'health_check_user_list.csv',text:'site_code,pincode,user_id,user_name,d,c,m\n001,0420,U001,A,1,2,3\n'}],site_id:'yururia',revision:0});assert.equal(s.records.length,0);assert.ok(!JSON.stringify(e.ss.sheets.map(x=>x.d)).includes('0420'));});
