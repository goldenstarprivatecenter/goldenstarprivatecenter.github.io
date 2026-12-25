window.confirm=()=>true;window.alert=()=>{};
(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));await w(1200);try{go('settings');await w(500);await A.seedDemo();await w(2500);closeModal();
 const g=String((S.students.find(s=>s.grade)||{}).grade||'5');const studs=activeStudents().filter(s=>String(s.grade)===g);
 const subs=[{name:'বাংলা',full:100,pass:33},{name:'ইংরেজি',full:100,pass:33},{name:'গণিত',full:100,pass:33},{name:'বিজ্ঞান',full:100,pass:33}];
 const eid=await save('exams',null,{name:'মডেলটেস্ট',autoName:true,type:'halfmodel',grade:g,batchId:'',date:today(),status:'checking',subjects:subs});
 studs.forEach((s,i)=>{if(i%7===6)return;const sc={};subs.forEach((su,k)=>{if(i===4&&k>1)return;sc[su.name]=Math.max(20,Math.min(99,90-((i*7+k*5)%55)))});save('marks',eid+'_'+s.id,{examId:eid,studentId:s.id,scores:sc})});
 await w(800);go('results',eid);await w(800);
}catch(e){console.log(e)}})();
