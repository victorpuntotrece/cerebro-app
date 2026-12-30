// node pruebas/recuerda.test.js
require('../recuerda.js');const assert=require('assert');const {pendientes,proximo,falta}=RECUERDA;
const ev=(x={})=>({id:'medico',t:'Médico',f:'2027-04-13',ini:'11:45',cr:'2026-12-30T10:00:00Z',...x});
const P=(e,h,m,d)=>pendientes({ev:[e],d},h,m).map(p=>p.a+(p.avisar?'!':'')).join();
const T=[
 ['aún lejos',P(ev(),'2027-03-13','12:00'),''],
 ['un mes antes, antes de las 9',P(ev(),'2027-03-14','08:59'),''],
 ['un mes antes',P(ev(),'2027-03-14','09:00'),'30d!'],
 ['sin leer, insiste al día siguiente',P(ev(),'2027-03-16','09:30'),'30d!'],
 ['sin leer, a los 3 días ya solo en pantalla',P(ev(),'2027-03-17','09:30'),'30d'],
 ['leído',P(ev({rec:{'30d:2027-04-13':{ok:'x'}}}),'2027-03-15','09:30'),''],
 ['leído el del mes, llega el de la semana',P(ev({rec:{'30d:2027-04-13':{ok:'x'}}}),'2027-04-06','09:30'),'7d!'],
 ['pospuesto, hoy no',P(ev({rec:{'30d:2027-04-13':{luego:'2027-03-20'}}}),'2027-03-19','10:00'),''],
 ['pospuesto, vuelve',P(ev({rec:{'30d:2027-04-13':{luego:'2027-03-20'}}}),'2027-03-20','09:00'),'30d!'],
 ['gestionado: calla la semana',P(ev({gest:'x'}),'2027-04-06','09:30'),''],
 ['gestionado: avisa el día antes',P(ev({gest:'x'}),'2027-04-12','20:00'),'1d!'],
 ['2 h antes',P(ev(),'2027-04-13','09:45'),'1h!'],
 ['empezado',P(ev(),'2027-04-13','11:45'),''],
 ['marcado hecho',P(ev(),'2027-04-13','09:45',{'2027-04-13':{evOk:{medico:true}}}),''],
 ['creado a 20 días: no salta el del mes',P(ev({cr:'2027-03-24T10:00:00Z'}),'2027-03-24','12:00'),''],
 ['creado 1 h antes: sí avisa',P(ev({cr:'2027-04-13T08:45:00Z'}),'2027-04-13','10:46'),'1h!'],
 ['todo el día',P(ev({ini:null}),'2027-04-13','08:00'),'0d8!'],
 ['sin avisos a propósito',P(ev({av:[]}),'2027-04-06','10:00'),''],
 ['semanal sin avisos',P({id:'a',t:'x',dias:[2],ini:'19:00'},'2027-04-13','18:00'),''],
 ['semanal con aviso y hora cambiada',P({id:'a',t:'x',dias:[2],ini:'19:00',av:['1h'],mod:{'2027-04-13':{ini:'12:00'}}},'2027-04-13','10:30'),'1h!'],
 ['id antiguo da la fecha de creación',P({id:'my9ztm2vhaizg',t:'x',f:'2027-01-20',ini:'11:00'},'2026-12-30','11:00'),''],
 ['próximo',proximo(ev(),'2026-12-30','11:00').at,'2027-03-14 09:00'],
 ['futuros',RECUERDA.futuros({ev:[ev({rec:{'30d:2027-04-13':{ok:'x'}}})]},'2027-01-01','10:00').map(p=>p.k.split(':')[0]+' '+p.at+' '+p.n).join(),'7d 2027-04-06 09:00 7,1d 2027-04-12 20:00 1,1h 2027-04-13 09:45 0'],
 ['falta',falta({n:0,e:{ini:'11:45'}},'10:40'),'Falta 1 h 5 min'],
];
let mal=0;for(const [n,a,b] of T)try{assert.equal(a,b)}catch(x){mal++;console.log('✗ '+n+': '+a+' (esperaba '+b+')')}
console.log(`${T.length-mal} de ${T.length} bien`);process.exit(mal?1:0);
