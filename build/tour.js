var STOPS=[['s01',3],['s01z',0],['s02',4],['s04',5],['s05',3],['s05z',0],['s03',3],['s06',3],['s07',3],['s07z',0],['s08',4],['s09',4],['s10',4],['s11',4],['s11z',0],['s13',7],['s14',0]];
var beats=[];STOPS.forEach(function(s){for(var k=0;k<=s[1];k++)beats.push([s[0],k]);});
var room=ArtisanRoom.mount({canvas:document.getElementById('c')});
var i=0;
function go(n,anim){i=Math.max(0,Math.min(beats.length-1,n));var b=beats[i];room.seek(b[0],b[1],anim);
document.getElementById('lab').textContent=b[0]+' · step '+b[1];document.getElementById('pos').textContent='('+(i+1)+' / '+beats.length+')';}
var h=location.hash.slice(1);go(Math.max(0,beats.findIndex(function(b){return b[0]===h;})),false);
addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key===' ')go(i+1,true);if(e.key==='ArrowLeft')go(i-1,true);});
document.getElementById('next').onclick=function(){go(i+1,true)};document.getElementById('prev').onclick=function(){go(i-1,true)};
