// node pruebas/entiende.test.js — frases dichas tal cual y lo que hay que sacar de ellas.
const entiende=require('../entiende.js');
const AHORA=new Date(2026,11,24,18,33); // jueves 24 de diciembre de 2026, 18:33
// [frase, tipo, título, fecha, hora, extra]
const F=[
 // las dos de Víctor
 ['crea un evento que sea cumpleaños de Ana el día 22 de enero del 2027 a las 8 de la tarde','Evento','Cumpleaños de Ana','2027-01-22','20:00'],
 ['Crea un recordatorio para hoy a las 19:45 que sea que tengo que sacar las tijeras de mi riñonera','Tarea','Sacar las tijeras de mi riñonera','2026-12-24','19:45',{aviso:true}],
 ['Añade tarea de sacar las tijeras de la riñonera','Tarea','Sacar las tijeras de la riñonera',null,null],
 // maneras de pedirlo
 ['Evento cumpleaños de Ana el 22 de enero a las 20:00','Evento','Cumpleaños de Ana','2027-01-22','20:00'],
 ['Crea un evento para el viernes a las 9 de la noche que se llame cena con Marta.','Evento','Cena con Marta','2026-12-25','21:00'],
 ['Créame una tarea importante para mañana, llamar al gestor','Tarea','Llamar al gestor','2026-12-25',null,{prio:'alta'}],
 ['tarea comprar pan','Tarea','Comprar pan',null,null],
 ['oye, ponme una tarea para el lunes que viene de llevar el coche al taller por favor','Tarea','Llevar el coche al taller','2026-12-28',null],
 ['Recuérdame mañana a las 10 que llame a Juan','Tarea','Llamar a Juan','2026-12-25','10:00',{aviso:true}],
 ['recuérdame comprar pilas','Tarea','Comprar pilas',null,null,{aviso:true}],
 ['Quiero que me crees un evento el sábado de 5 a 7 de la tarde que sea partido de pádel','Evento','Partido de pádel','2026-12-26','17:00',{fin:'19:00'}],
 ['mañana a las 8 y media de la mañana crea un evento de reunión con Pepe','Evento','Reunión con Pepe','2026-12-25','08:30'],
 ['Crea una cita con el dentista el 14 de enero a las 17:30','Evento','Cita con el dentista','2027-01-14','17:30'],
 ['apunta comprar leche','Tarea','Comprar leche',null,null],
 ['que no se me olvide sacar la basura esta noche a las 10','Tarea','Sacar la basura','2026-12-24','22:00',{aviso:true}],
 ['tengo que llamar a Maikel mañana','Tarea','Llamar a Maikel','2026-12-25',null],
 ['Mañana tengo que ir al banco a las 9 menos cuarto','Tarea','Ir al banco','2026-12-25','08:45'],
 ['nota el vino del Komu estaba increíble','Nota','El vino del Komu estaba increíble',null,null],
 ['crea una tarea para el 3/1 que sea devolver el paquete y que sea importante','Tarea','Devolver el paquete','2027-01-03',null,{prio:'alta'}],
 ['Crea un evento que sea cumpleaños de Ana que sea el día 22 a las 8 de la tarde','Evento','Cumpleaños de Ana','2027-01-22','20:00'],
 ['crea un recordatorio en media hora para sacar la lavadora','Tarea','Sacar la lavadora','2026-12-24','19:03',{aviso:true}],
 ['Crea una tarea que sea para mañana y que sea comprar huevos','Tarea','Comprar huevos','2026-12-25',null],
 ['Recuérdame que tengo dentista el martes a las 4','Tarea','Dentista','2026-12-29','16:00',{aviso:true}],
 ['Mete en el calendario la cena de empresa el 15 de enero a las 21:30','Evento','Cena de empresa','2027-01-15','21:30'],
 ['Crear una nueva tarea, revisar los contratos, urgente, para el lunes','Tarea','Revisar los contratos','2026-12-28',null,{prio:'alta'}],
 ['Crea un evento, cumpleaños de Ana, el día 22 de enero de 2027, a las 20:00.','Evento','Cumpleaños de Ana','2027-01-22','20:00'],
 // horas
 ['Crea un evento mañana de 10 a 12 reunión con el gestor','Evento','Reunión con el gestor','2026-12-25','10:00',{fin:'12:00'}],
 ['campanadas el 31 de diciembre a las 12 de la noche','Evento','Campanadas','2027-01-01','00:00'],
 ['cena con Xavi mañana a las 9','Evento','Cena con Xavi','2026-12-25','21:00'],
 ['quedar con Xavi para comer el martes a las 2','Evento','Quedar con Xavi para comer','2026-12-29','14:00'],
 ['llamar a mamá hoy a las 8','Tarea','Llamar a mamá','2026-12-24','20:00'],
 ['reunión el 28 a las 12 de la mañana','Evento','Reunión','2026-12-28','12:00'],
 ['dentista el lunes 28 a las 9:15','Evento','Dentista','2026-12-28','09:15'],
 ['vuelo a Canarias el 6 de febrero a las siete y cuarto de la mañana','Evento','Vuelo a Canarias','2027-02-06','07:15'],
 ['yoga pasado mañana por la tarde a las 7','Evento','Yoga','2026-12-26','19:00'],
 ['sacar al perro a las 7','Tarea','Sacar al perro','2026-12-24','19:00'],
 ['sacar al perro a las 5','Tarea','Sacar al perro','2026-12-25','17:00'],
 ['pagar el alquiler el 1 de enero','Tarea','Pagar el alquiler','2027-01-01',null],
 ['taller de cerámica el 9 de enero de 10:00 a 13:00','Evento','Taller de cerámica','2027-01-09','10:00',{fin:'13:00'}],
 ['escalada todos los martes y jueves a las 19:00','Evento','Escalada','2026-12-24','19:00',{dias:[2,4]}],
 ['médico el miércoles a la una','Evento','Médico','2026-12-30','13:00'],
 ['fiesta de fin de año el 31 de diciembre a las 11 de la noche','Evento','Fiesta de fin de año','2026-12-31','23:00'],
 ['cita médica el 15 de marzo a las 8 p. m.','Evento','Cita médica','2027-03-15','20:00'],
 ['comprar turrón dentro de 3 días','Tarea','Comprar turrón','2026-12-27',null],
 // lo que NO hay que tocar
 ['Hoy he comido fatal',null,null,null,null],
 ['He cenado con hambre y mucho y no me encuentro muy bien',null,null,null,null],
 ['He aprendido a mudar las redirecciones de shopify a ovh con claude. Esta hecho. Por fin',null,null,null,null],
 ['Gewurztraminer vino blanco komu increíble',null,null,null,null],
 ['Me gusta levantarme por la mañana sin prisa',null,null,null,null],
 ['estudiar 2 horas al día va mejor que 6 de golpe',null,null,null,null],
 ['los vuelos salen más baratos con 6 semanas',null,null,null,null],
 ['Quiero hacer un viaje a Japón',null,null,null,null],
 ['Me he acordado de que mañana es el cumple de Uri',null,'Me he acordado de que mañana es el cumple de Uri',null,null],
 ['comprar 3 kilos de naranjas mañana','Tarea','Comprar 3 kilos de naranjas','2026-12-25',null],
 ['pon la lavadora mañana','Tarea','Pon la lavadora','2026-12-25',null],
 ['llamar a Juan #juan mañana','Tarea','Llamar a Juan #juan','2026-12-25',null],
];
let mal=0;
for(const [f,tipo,titulo,fecha,hora,x={}] of F){
  const r=entiende(f,AHORA),e={tipo,...(titulo===null?{}:{titulo}),fecha,hora,...x},d=[];
  for(const k in e)if(JSON.stringify(r[k])!==JSON.stringify(e[k]))d.push(`${k}: ${JSON.stringify(r[k])} (esperaba ${JSON.stringify(e[k])})`);
  if(d.length){mal++;console.log('✗ '+f+'\n    '+d.join('\n    '))}
}
console.log(`${F.length-mal} de ${F.length} bien`);process.exit(mal?1:0);
