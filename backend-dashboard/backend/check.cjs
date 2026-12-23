const samples=require('./samples.json');
function valid(p){
  const adc=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
  return !!p && p.deviceId==='ESP32_01' && p.v===1 &&
    ['temperature','humidity'].every(k=>p[k]===null||Number.isFinite(p[k])) &&
    ['dark','led','fan','mq135Valid'].every(k=>typeof p[k]==='boolean') &&
    adc(p.ldr,0,4095) && p.mq135Valid===false && p.mq135===null &&
    p.airSensorMode==="DIGITAL" && ["HIGH","PENDING","ALERT","UNKNOWN"].includes(p.airStatus) &&
    p.airAlert===(p.airStatus==="ALERT") &&
    ['AUTO','MANUAL'].includes(p.mode) && Number.isInteger(p.uptime)&&p.uptime>=0;
}
if(require.main===module){
 for(const s of samples)require('node:assert/strict').equal(valid(s.payload),s.accept,s.name);
 console.log('PASS: '+samples.length+' state fixtures');
}
module.exports={valid};
