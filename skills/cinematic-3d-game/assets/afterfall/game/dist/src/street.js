// AFTERFALL · Street equipment. All dimensions are metres. Local +Z faces the street.
// Generated at load time, no fetches. One sRGB sheet serves the entire district.
import * as T from '../vendor/three.module.js';

const PI=Math.PI, TAU=2*PI;
function randomStream(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function makeSheet(){
  const size=2048, items=[], tiles={};
  const rand=randomStream(35785);
  let c;
  const tile=(key,w,h,paint)=>items.push({key,w,h,paint});
  const rect=(color,x,y,w,h)=>{ c.fillStyle=color; c.fillRect(x,y,w,h); };
  function txt(text,color,x,y,height,width,weight=700,align='center',font='Arial, sans-serif'){
    c.fillStyle=color; c.font=weight+' '+height+'px '+font; c.textAlign=align;
    c.textBaseline='middle'; c.fillText(text,x,y,width);
  }
  function line(color,w,...points){
    c.beginPath(); c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.lineWidth=w; c.strokeStyle=color; c.stroke();
  }
  function poly(color,...points){
    c.beginPath(); c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fillStyle=color; c.fill();
  }
  function circle(color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
  function grain(w,h,rate=.022){
    c.fillStyle='#03040848';
    for(let k=0;k<w*h*rate;k++) c.fillRect(rand()*w,rand()*h,.35+rand()*2, .5+rand()*1.7);
    c.fillStyle='#dcdacf38';
    for(let k=0;k<w*h*rate;k++) c.fillRect(rand()*w,rand()*h,.6+rand()*1.8,.45+rand());
  }
  function shadows(w,h){
    let g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#0005');g.addColorStop(.085,'#1110');g.addColorStop(.76,'#05152b0a');g.addColorStop(1,'#50332d66');
    rect(g,0,0,w,h);grain(w,h);
  }
  function barcode(x,y,w,h){
    for(let i=0;i<w;){let d=1+Math.floor(rand()*2.7);rect('#080609',x+i,y,d,h);i+=d+1+Math.floor(rand()*2.5);}
  }
  // Retroreflective street blades, with cross-street number ranges.
  const names=['W 47 St','W 48 St','W 49 St','Mercer Ave','Lexington Av'];
  for(let i=0;i<5;i++)tile('blade'+i,496,124,(w,h)=>{
    rect('#07684d',0,0,w,h);
    const g=c.createLinearGradient(0,0,w,0);
    g.addColorStop(0,'#0e6149');g.addColorStop(.55,'#0c875f');g.addColorStop(1,'#0a7254');
    rect(g,0,0,w,h);
    c.strokeStyle='#faf6df';c.lineWidth=4;c.beginPath();c.roundRect(6,6,w-12,h-12,9);c.stroke();
    txt(names[i],'#fffef4',298,68,83,339,700);
    txt(['100–126','124–146','120–140','820–834','742–768'][i],'#fcfff5',68,36,23,95);
    poly('#f9fbeb',31,77,56,56,56,69,107,69,107,85,56,85,56,98);
    for(let x of [18,w-18]){circle('#074330',x,64,5);circle('#bbc5ae',x,63,3);}
    shadows(w,h);
  });
  for(let i=0;i<2;i++){
    tile('way'+i,376,113,(w,h)=>{
      rect('#eee9d9',0,0,w,h);rect('#0e1217',5,5,w-10,h-10);
      c.save();if(i){c.translate(w,0);c.scale(-1,1);}
      poly('#fbf9ec',18,24,294,24,294,11,362,56,294,102,294,89,18,89);
      c.restore();
      txt('ONE WAY','#070b0e',i?206:168,59,61,259,900);shadows(w,h);
    });
    tile('walk'+i,224,176,(w,h)=>{
      rect('#020305',0,0,w,h);
      c.lineCap='round';c.lineJoin='round';
      if(i){
        c.save();c.translate(30,0);
        const milky='#e8ffff';
        circle(milky,86,30,15);
        line(milky,23,86,59,76,95);
        line(milky,16,38,87,60,59,87,54,104,76,129,87);
        line(milky,18,117,146,100,116,77,95,65,124,40,149);
        c.restore();
      }else{
        const orange='#ff4f13';
        for(let j=0;j<4;j++){let x=40+j*19;line(orange,14,x,88,x,[43,29,36,52][j]);}
        poly(orange,33,75,104,75,104,106,91,139,53,139,27,110);
        line(orange,17,16,81,37,107);txt('09','#ff6509',165,100,89,91,700,'center','Consolas,monospace');
      }
      // A dark lattice separates individual emitters when viewed at close range.
      for(let k=0;k<w;k+=5)rect('#010204e2',k,0,1,h);
      for(let k=0;k<h;k+=5)rect('#010204e2',0,k,w,1);
      c.fillStyle='#38516b19';c.fillRect(0,2,w,18);
    });
  }
  tile('lens',144,144,(w,h)=>{
    const g=c.createRadialGradient(67,58,5,72,72,73);
    g.addColorStop(0,'#fbfdfa');g.addColorStop(.75,'#d6d6c9');g.addColorStop(1,'#7e8178');
    rect(g,0,0,w,h);
    for(let i=0;i<28;i++)for(let j=0;j<26;j++){
      let x=j*6+(i%2)*3,y=i*5.2;
      circle('#181e24',x,y,2.55);circle('#fafcfe',x,y-.4,2.04);
    }
  });
  tile('post',128,168,(w,h)=>{
    rect('#c7c7aa',0,0,w,h);rect('#d83116',4,4,120,36);txt('NO STANDING','#fff5e0',64,23,24,110,900);
    txt('ANYTIME','#b62718',64,61,22,115);line('#9c1810',5,20,85,106,85);
    poly('#a41e18',13,85,37,74,37,96);
    txt('EXCEPT','#1f231f',64,114,15,104,700);txt('DELIVERIES','#212221',64,139,20,109);
    shadows(w,h);
  });
  tile('sticker',96,132,(w,h)=>{
    rect('#cdcdb1',0,0,w,h);rect('#f9a626',3,3,w-6,29);txt('CAUTION','#15171a',w*.5,18,22,82,900);
    poly('#181613',46,36,67,75,25,75);txt('!','#e7dfc8',46,63,25,14);
    txt('SERVICE  •  718','#2c2b20',48,89,13,88);barcode(11,102,72,16);shadows(w,h);
  });
  tile('notice',108,166,(w,h)=>{
    rect('#edece2',0,0,w,h);rect('#142031',8,7,92,55);txt('PUSH','#191d23',54,84,28,92);
    txt('BUTTON','#22272c',54,110,23,96);txt('TO CROSS','#202427',54,141,18,93);
    poly('#f5fcff',24,35,45,15,45,29,85,29,85,42,45,42,45,54);shadows(w,h);
  });
  tile('club',144,186,(w,h)=>{
    rect('#ece9cb',0,0,w,h);rect('#1b1b26',5,4,134,177);
    for(let i=0;i<12;i++)line('#cc5735',2,i*10+13,52,130-i*10,124);
    txt('JAZZ','#e4ebdf',72,30,45,116,900);txt('AFTER  11','#dedbcf',72,141,19,117);
    txt('MERCER SOCIAL','#cdb99c',72,164,14,121);shadows(w,h);
  });
  tile('id',198,62,(w,h)=>{
    rect('#d5d8cc',0,0,w,h);rect('#2f393b',5,5,48,h-10);
    txt('30','#eee',29,31,31,42,900);txt('MH  ·  40257','#1c1d1f',122,20,21,126);
    barcode(62,35,121,16);shadows(w,h);
  });
  tile('meter',182,355,(w,h)=>{
    rect('#152331',0,0,w,h);rect('#2b4263',5,4,w-10,34);txt('PAY HERE','#dae6fb',91,23,25,150);
    rect('#b3c4a4',16,85,150,78);txt('INSERT CARD','#162624',91,108,18,134);txt('OR COINS','#162624',91,137,20,127);
    rect('#dedac7',18,180,147,38);txt('TICKET','#151917',91,199,27,112);
    for(let i=0;i<9;i++)rect('#d4e1db',16,257+7*i,rand()*35+100,3);
    barcode(23,326,132,18);shadows(w,h);
  });
  tile('park',144,154,(w,h)=>{
    rect('#1d4b92',0,0,w,h);circle('#fffef0',72,70,58);txt('P','#2253a2',72,79,101,94,700);
    txt('MUNI  ·  100847','#fffdfa',72,141,15,116,700);shadows(w,h);
  });
  for(let i=0;i<2;i++){
    tile('bin'+i,361,95,(w,h)=>{
      let ink=i?'#1b5481':'#143a2d';
      rect(ink,0,0,w,h);rect('#dee2c7',0,6,w,3);rect('#e7e2cf',0,h-10,w,3);
      txt(i?'CANS  /  BOTTLES':'LITTER  ONLY','#eeeede',180,37,46,333,800);
      txt(i?'P L E A S E    R E C Y C L E':'K E E P   O U R   C I T Y   C L E A N','#d9dfcf',180,72,16,332,600);
      shadows(w,h);
    });
    tile('paper'+i,350,398,(w,h)=>{
      const red=i?'#125472':'#ac2416';
      rect('#ded8c3',0,0,w,h);rect(red,4,4,342,55);
      txt(i?'MORNING BULLETIN':'CITY TRIBUNE','#fbf6e4',175,35,44,326,900);
      txt('FRIDAY    ·    FINAL EDITION    ·    METRO      $1.00','#22221e',175,71,12,329);
      txt(i?'MERCER CLOSED':'IT CAME FROM','#1b1814',175,106,55,327,1000);
      txt(i?'UNTIL DAWN':'ABOVE','#171717',175,159,64,325,1000);
      const g=c.createLinearGradient(0,198,0,341);
      g.addColorStop(0,i?'#317b97':'#412b3d');g.addColorStop(.8,i?'#daaa74':'#dd7253');
      rect(g,8,198,333,142);
      c.save();c.translate(i?140:200,241);c.rotate(-.21);
      for(let [x,y] of [[-1,0],[0,0],[1,0],[0,-1],[1,-1]]){
        rect('#c9d3b3',x*18,y*18,17,17);rect('#f3e6b1',x*18+2,y*18+2,13,13);
      }
      c.restore();
      for(let j=0;j<19;j++){
        let x=8+j*17,y=241+59*Math.sin(j*.159)+rand()*18;
        rect('#202328',x,y,16+rand()*10,339-y);
        for(let yy=y+3;yy<329;yy+=5)if(rand()<.8)rect('#f7d490',x+3,yy,3+rand()*6,2);
      }
      for(let j=0;j<4;j++)for(let k=0;k<10;k++)
        rect('#404345',9+j*85,345+k*4,42+rand()*36,2);
      rect('#f0eddd',272,342,70,49);barcode(277,349,55,29);shadows(w,h);
    });
    tile('masthead'+i,328,75,(w,h)=>{
      rect(i?'#143650':'#a91615',0,0,w,h);
      txt(i?'MORNING BULLETIN':'CITY TRIBUNE','#eee9d8',164,40,49,308,900);shadows(w,h);
    });
  }
  tile('stripe',672,99,(w,h)=>{
    rect('#f1eee1',0,0,w,h);
    for(let j=-1;j<8;j++)poly('#f75a0d',j*110-5,0,j*110+48,0,j*110+119,h,j*110+67,h);
    for(let i=0;i<3;i++)rect('#4d392b58',0,rand()*97,672,.5+rand());
    grain(w,h,.1);
  });
  tile('closed',322,182,(w,h)=>{
    rect('#e8e7d8',0,0,w,h);rect('#181b21',6,6,w-12,h-12);rect('#e6e6d9',10,10,w-20,h-20);
    txt('ROAD','#15181c',162,52,72,274,900);txt('CLOSED','#15181c',162,133,75,282,900);shadows(w,h);
  });

  // Curated ad artwork for the shelter and the vending machines.
  tile('transit',360,550,(w,h)=>{
    rect('#e0dfd0',0,0,w,h);rect('#0f1b2a',0,0,w,80);
    txt('Midtown','#fefefe',17,33,42,318,750,'left');
    txt('CROSSTOWN   •   NIGHT SERVICE','#d3dfe9',19,63,14,315,500,'left');
    c.save();c.beginPath();c.rect(0,80,w,390);c.clip();c.translate(160,266);c.rotate(-.35);
    for(let i=-8;i<=8;i++)rect('#bfc5c0',i*44,-300,4,600);
    for(let i=-20;i<=20;i++)rect('#c9c7b8',-330,i*19,660,3);
    rect('#84bfd1',147,-360,181,800);rect('#97bd88',6,-153,83,190);
    txt('CENTRAL','#416541',47,-71,13,70);txt('PARK','#416541',47,-53,13,70);
    const colors=['#215390','#da3820','#189045','#edaa10','#666780','#e1652d'];
    for(let i=0;i<6;i++){
      const x=-170+i*55,y=-140+i*51;
      line(colors[i],7,x,-380,x,y,x+38,y+38,x+38,350);
      for(let j=-10;j<10;j++){
        const yy=j*42;
        if(yy>y&&yy<y+40)continue;
        circle('#19252e',x+(yy>y?38:0),yy,5.5);
        circle('#eef3e5',x+(yy>y?38:0),yy,3.25);
      }
    }
    for(let i=0;i<6;i++){
      let y=14+i*28;
      txt('W '+(51-i)+' St','#253242',45,y,10,47,550);
    }
    c.restore();
    rect('#fffcef',0,470,360,80);
    for(let i=0;i<4;i++){circle(colors[i],37+57*i,505,22);txt('A1BR'[i],'#fff',37+57*i,506,27,34);}
    txt('CROSSCITY','#1c2333',282,506,22,116);grain(w,h);
  });
  tile('poster0',358,550,(w,h)=>{
    const g=c.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#090f23');g.addColorStop(.38,'#2e1e3e');g.addColorStop(.73,'#82324a');g.addColorStop(1,'#18142e');
    rect(g,0,0,w,h);
    for(let j=0;j<190;j++)circle('#f1d4bb72',rand()*360,rand()*540,rand()*1.15);
    const sun=c.createLinearGradient(0,70,0,379);
    sun.addColorStop(0,'#f39055');sun.addColorStop(.82,'#df3151');sun.addColorStop(1,'#a93556');
    circle(sun,218,251,163);
    for(let j=0;j<31;j++){
      let a=j/12;
      c.beginPath();c.moveTo(-4,203+j*8);c.bezierCurveTo(174,148+a*58,156,471-a*5,381,311+j*5);
      c.lineWidth=3.4;c.strokeStyle='#fad781';c.stroke();
    }
    txt('MERCER  CONCERT  HALL','#e8d4c0',178,27,17,314);
    txt('ORA','#ffedd2',173,103,112,325,400,'center','Georgia,serif');
    txt('T  H  E     N  I  G  H  T     T  O  U  R','#fff2d9',175,173,15,315);
    txt('11.09','#def1ee',16,472,65,213,700,'left');txt('8  PM','#ecdfd3',338,480,26,90,600,'right');
    line('#e3bb96',1,18,506,338,506);txt('ON SALE  •  BOX OFFICE OR ONLINE','#f4e3ca',177,527,14,314);grain(w,h);
  });
  tile('poster1',358,550,(w,h)=>{
    const g=c.createLinearGradient(0,0,358,550);
    g.addColorStop(0,'#081528');g.addColorStop(1,'#175d67');rect(g,0,0,w,h);
    c.save();c.translate(182,283);c.rotate(-.28);c.scale(.822,.809);
    for(let i=0;i<30;i++){
      const r=45+5*i;
      c.strokeStyle=i%8===6?'#e7874a':'#75e7b7';c.lineWidth=2;c.beginPath();
      c.ellipse(0,-10,r,r*1.12,i*.17,0,TAU);c.stroke();
    }
    circle('#143043',0,-16,77);circle('#62d4be',3,-12,42);circle('#101f31',-8,-27,41);
    c.restore();
    txt('ORBIT','#e5f2db',177,69,105,334,800);txt('M U S E U M    O F    S C I E N C E','#e2f2df',177,126,17,315);
    txt('LATE  NIGHTS','#dfeae3',16,472,51,326,740,'left');txt('T H U R S D A Y S    /    9 P M   –   2 A M','#baced5',177,519,14,325);
    grain(w,h);
  });
  tile('bus',626,114,(w,h)=>{
    rect('#111d29',0,0,w,h);rect('#2372a9',0,0,115,h);
    txt('M8','#f1faff',57,58,65,95);txt('Crosstown','#f0f4f4',130,40,43,339,700,'left');
    txt('MERCER  AVE  &  W  48  ST','#c4cfde',132,87,23,356,600,'left');
    line('#5f6d7e',3,494,11,494,103);
    txt('DOWNTOWN','#fbfafa',559,33,17,112);
    txt('24 H','#87dfb1',559,74,38,115);grain(w,h);
  });
  tile('route',255,334,(w,h)=>{
    rect('#e9e8dd',0,0,w,h);rect('#1b3c66',0,0,w,59);txt('M8   M12','#f0fffc',125,32,42,224);
    txt('Departures','#0a2238',17,86,28,222,700,'left');
    for(let j=0;j<16;j++){
      if(j%2===0)rect('#abb8c6',11,108+j*13,w-22,13);
      txt(5+j+'     :02    :14    :26    :38    :50','#0b253e',22,116+j*13,12,205,700,'left','Consolas, monospace');
    }
    grain(w,h);
  });
  for(let i=0;i<2;i++){
    tile('chill'+i,416,540,(w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,i?'#da3f18':'#16578b');g.addColorStop(.32,i?'#f2a443':'#71c0c6');
      g.addColorStop(.79,i?'#782218':'#0e465b');g.addColorStop(1,'#151c2a');rect(g,0,0,w,h);
      for(let j=0;j<290;j++)circle('#fffad038',rand()*416,rand()*540,1+rand()*5);
      c.save();c.translate(206,324);c.rotate(.35);c.scale(.891,.895);
      c.fillStyle='#09192865';c.beginPath();c.roundRect(-70,-160,195,345,34);c.fill();
      const a=c.createLinearGradient(-96,0,96,0);
      for(const [t,col] of [[0,'#283646'],[.06,'#bac1b4'],[.19,'#f7f4d7'],[.28,'#c5ceca'],[.63,'#969da0'],[.83,'#575958'],[.95,'#8b9296'],[1,'#ccc']])a.addColorStop(t,col);
      rect(a,-78,-178,156,351);
      c.fillStyle=a;c.beginPath();c.roundRect(-96,-169,192,334,26);c.fill();
      rect(a,-84,-181,168,8);rect(a,-82,168,164,9);
      const b=c.createLinearGradient(-96,0,96,0);
      for(const [t,col] of [[0,'#200e19'],[.08,'#ffc4b0'],[.21,'#fff5cd'],[.4,'#faf5c3'],[.74,'#c67d76'],[.89,'#843435'],[1,'#1b1314']])b.addColorStop(t,col);
      rect(i?b:'#237994',-96,-151,192,297);
      for(let j=0;j<17;j++){
        c.beginPath();c.ellipse(0,-33,79,49,j*.26,0,TAU);
        c.strokeStyle=i?'#e24710':'#abe7d2';c.lineWidth=1.8;c.stroke();
      }
      txt(i?'SOL':'ZÉRO',i?'#493024':'#ecf9e8',0,72,58,167,900);
      txt(i?'BLOOD ORANGE':'SODA WATER',i?'#493024':'#ecf9e8',0,115,16,131);
      for(let j=0;j<90;j++){let x=rand()*150-75,y=rand()*250-120;circle('#14232f44',x,y,2.9);circle('#fff8dcaa',x-1,y-1,1.45);}
      c.restore();
      txt(i?'SUN UP.':'ICE COLD.','#fbfbec',210,65,90,380,900);
      txt(i?'REFRESHING   •   CITRUS':'N A T U R A L   S P A R K L I N G','#f4f8ed',208,119,19,350);
      txt('12 FL OZ    /    355 ML','#dae7de',201,521,16,315);
      grain(w,h);
    });
    tile('can'+i,104,148,(w,h)=>{
      rect(i?'#ac2419':'#144779',0,0,w,h);
      for(let j=0;j<3;j++)line('#d9deba',5,0,29+j*13,104,5+j*13);
      txt(i?'SOL':'H2O','#fff7dc',53,78,41,96,900);txt('COLD','#fafdef',53,116,20,87,600);shadows(w,h);
    });
  }
  tile('pay',134,436,(w,h)=>{
    rect('#181e22',0,0,w,h);rect('#12352f',9,8,116,63);txt('$1.75','#8cf688',65,41,32,94,600,'center','Consolas,monospace');
    txt('TAP   TO   PAY','#c1d4ce',67,111,16,110);
    rect('#a9ada6',12,136,110,104);rect('#1a1b1c',24,156,86,13);
    txt('COINS','#191917',66,214,19,100);txt('CHANGE','#f9f9ee',66,302,18,101);
    barcode(14,375,100,26);txt('UNIT   302-2','#deddd3',67,414,14,113);grain(w,h);
  });

  for(let j=0;j<3;j++)tile('grain'+j,640,32,(w,h)=>{
    rect('#ece9df',0,0,w,h);
    for(let i=0;i<224;i++){
      let x=rand()*785-160,y=rand()*31;
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+40,y+1.7,x+113,y-1.5,x+47+rand()*284,y+.6);
      c.lineWidth=.4+rand()*1.1;c.strokeStyle=i%4===0?'#4b30273b':'#6b483111';c.stroke();
    }
    for(let i=0;i<26;i++){
      let x=rand()*w;line('#c9b98eb0',rand()*1.7,x,rand()*h,x+rand()*50,rand()*3+h*.7);
    }
    shadows(w,h);
  });

  tile('station',816,184,(w,h)=>{
    rect('#090d12',0,0,w,h);rect('#ededde',17,16,w-34,4);
    txt('48 Street Station','#fafaf3',20,67,77,569,720,'left');
    txt('Downtown & Brooklyn','#e4e6dc',24,142,44,546,590,'left');
    for(let i=0;i<3;i++){
      let x=[655,747,701][i],y=[64,64,133][i];
      circle(['#1264cb','#1759c2','#f5be12'][i],x,y,37);
      txt('ACR'[i],i===2?'#181d1b':'#fffef8',x,y+4,51,63,800);
    }
    shadows(w,h);
  });
  tile('rail',542,153,(w,h)=>{
    rect('#0a1118',0,0,w,h);rect('#edede5',12,14,w-24,3);
    txt('Subway','#f5f4eb',18,63,71,278,750,'left');
    txt('48 St  •  Downtown','#d5d6c9',19,125,26,298,630,'left');
    for(let i=0;i<3;i++){
      let x=351+69*i;
      circle(i<2?'#2864ab':'#efd02c',x,85,31);
      txt('ACR'[i],i===2?'#191812':'#f8faff',x,87,41,47,750);
    }
    grain(w,h);
  });
  tile('alert',416,193,(w,h)=>{
    rect('#fff4d8',0,0,w,h);rect('#cc2715',5,5,w-10,70);
    txt('NO ENTRY','#fffbea',208,43,66,377,840);
    txt('STATION CLOSED','#151820',208,112,41,372,800);
    txt('NO TRAINS AT THIS STOP','#202023',208,161,25,370,700);
    shadows(w,h);
  });
  tile('ceramic',618,318,(w,h)=>{
    rect('#5e5a4d',0,0,w,h);
    const n=13,m=13;
    for(let y=0;y<m;y++)for(let x=-1;x<=n;x++){
      const px=(x+(y%2)*.5)*w/n,py=y*h/m,a=w/n,b=h/m;
      const lum=Math.floor(60+rand()*18);
      const tone=y===2||y===4?'#285a72':y===3?'#cdaf66':'hsl(57 13% '+lum+'%)';
      rect(tone,px+.8,py+.8,a-1.45,b-1.45);
      rect('#daded559',px+1.3,py+1.3,a-2,1.5);rect('#2e221f5d',px+1.3,py+b-2,a-1,1);
    }
    for(let i=0;i<2;i++){
      let x=145+i*319;
      rect('#eee9d2',x-27,44,54,66);rect('#153d44',x-25,46,50,62);
      txt('48','#ffefc9',x,79,30,42,800,'center','Georgia,serif');
    }
    for(let i=0;i<240;i++){
      let a=Math.floor(rand()*w),y=rand()*h;
      rect('#4220161c',a,y,rand()*4,rand()*80);
    }
    shadows(w,h);
  });
  tile('mail',227,171,(w,h)=>{
    rect('#103473',0,0,w,h);rect('#fafbec',23,15,181,88);
    line('#133771',9,28,25,113,80,198,25);line('#133771',5,24,99,82,58);line('#133771',5,202,99,144,58);
    txt('P O S T','#fffff3',113,140,43,177,800);shadows(w,h);
  });
  tile('posted',191,223,(w,h)=>{
    rect('#f4ecd6',0,0,w,h);rect('#103366',6,6,179,39);
    txt('COLLECTION','#fffcef',95,26,23,166,800);
    txt('MON  –  FRI','#182838',95,64,19,141);txt('5 PM','#112540',95,97,48,152);
    txt('SAT   12 PM','#172633',95,138,22,161);
    line('#123666',2,15,155,175,155);
    txt('LEXINGTON    48','#1e2126',95,173,18,153);barcode(23,189,143,21);shadows(w,h);
  });

  tile('maint',361,145,(w,h)=>{
    rect('#c08317',0,0,w,h);
    for(let i=-1;i<18;i++)poly('#192529',i*29,0,i*29+9,0,i*29+30,19,i*29+21,19);
    txt('OUT OF SERVICE','#081218',180,59,46,333,850);
    txt('ALL TRAINS BYPASS THIS STOP','#211611',180,102,24,332,800);
    rect('#101719',0,129,w,16);shadows(w,h);
  });
  const bands=[];
  for(const item of items.sort((a,b)=>b.h-a.h||b.w-a.w)){
    let row=bands.find(r=>r.x+item.w+8<=size);
    if(!row){row={x:0,y:bands.reduce((n,b)=>n+b.h,0),h:item.h+8};bands.push(row);}
    const x=row.x+4,y=row.y+4,w=item.w,h=item.h;
    if(y+h>size) throw new Error('Street atlas overflow '+item.key);
    tiles[item.key]=[x,y,w,h];row.x+=w+8;
  }
  const canvas=typeof document==='undefined'?null:document.createElement('canvas');
  if(canvas){
    canvas.width=canvas.height=size;c=canvas.getContext('2d',{alpha:false});
    for(const {key,w,h,paint} of items){
      const [x,y]=tiles[key];
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();paint(w,h);c.restore();
    }
  }
  const map=canvas?new T.CanvasTexture(canvas):new T.Texture();
  map.name='afterfall.street.sheet'; map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  function remap(geo,key){
    const [x,y,w,h]=tiles[key],uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x+1+uv.getX(i)*(w-2))/size,1-(y+h-1-uv.getY(i)*(h-2))/size);
    return geo;
  }
  return {remap,map};
}

// Merge once per variant. Repeated placements share immutable geometry, materials and texture.
function batch(source){
  source.updateMatrixWorld(true);
  const streams=new Map(),group=new T.Group();
  source.traverse(o=>{
    if(!o.isMesh)return;
    let s=streams.get(o.material);
    if(!s)streams.set(o.material,s={p:[],n:[],uv:[],i:[]});
    const {position:p,normal:n,uv}=o.geometry.attributes,start=s.p.length/3;
    const normalMatrix=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);s.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();s.n.push(v.x,v.y,v.z);
      if(uv)s.uv.push(uv.getX(i),uv.getY(i));else s.uv.push(0,0);
    }
    if(o.geometry.index)for(let i of o.geometry.index.array)s.i.push(start+i);
    else for(let i=0;i<p.count;i++)s.i.push(start+i);
  });
  streams.forEach((s,m)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(s.n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(s.uv,2));g.setIndex(s.i);
    group.add(new T.Mesh(g,m));
  });
  return group;
}

export function streetKit(){
  const {map,remap}=makeSheet();
  const cache=new Map(),geos=new Map(),materials=new Map();
  function mat(color,roughness=.37,metalness=.22,emissive=0,power=0,print=false){
    const key=[color,roughness,metalness,emissive,power,print].join(',');
    if(!materials.has(key)){
      const props={color,roughness,metalness,emissive,emissiveIntensity:power};
      if(print){props.map=map;if(power)props.emissiveMap=map;}
      materials.set(key,new T.MeshStandardMaterial(props));
    }
    return materials.get(key);
  }
  const steel=mat(0x858f98,.29,.69), tin=mat(0xbcc6ca,.26,.7), silver=mat(0xd0d2ca,.22,.62);
  const iron=mat(0x333d42,.34,.67),gun=mat(0x4e5859,.32,.65),seam=mat(0x161b20,.53,.34);
  const black=mat(0x151a1d,.38,.13),pitch=mat(0x090b0e,.66,.07),rubber=mat(0x1f2221,.54,.05);
  const yellow=mat(0xffaf16,.32,.22),mustard=mat(0xd78c09,.36,.23),orange=mat(0xef4c12,.33,.07);
  const enamel=mat(0x155041,.27,.38),blue=mat(0x134681,.32,.31);
  const pearl=mat(0xeceada,.33,.19),brown=mat(0x574b42,.47,.36);
  const paper=mat(0xc5beb0,.62,0),newsprint=mat(0xffffff,.54,.05,0xffffff,.016,true);
  const decal=mat(0xffffff,.41,.12,0xffffff,.026,true);
  const label=mat(0xffffff,.32,.18,0xffffff,.075,true);
  const reflect=mat(0xffffff,.47,.11,0xfffce8,.23,true);
  const luminous=(color,power=4)=>mat(color,.19,.06,color,power);
  const backlit=(power=.95,color=0xffffff)=>mat(0xe3e3e3,.27,.15,color,power,true);
  const glass=mat(0x172534,.1,.76);
  const unitBox=new T.BoxGeometry(1,1,1),axisY=new T.Vector3(0,1,0);
  function cached(key,make){
    if(!geos.has(key))geos.set(key,make());return geos.get(key);
  }
  function attach(parent,object,x=0,y=0,z=0,ry=0,rx=0,rz=0){
    parent.add(object);object.position.set(x,y,z);object.rotation.set(rx,ry,rz,'YXZ');return object;
  }
  function at(p,...args){return attach(p,new T.Group(),...args);}
  function mesh(p,g,m,...args){return attach(p,new T.Mesh(g,m),...args);}
  function box(p,m,w,h,d,x,y,z,ry=0,rx=0,rz=0){
    let o=mesh(p,unitBox,m,x,y,z,ry,rx,rz);o.scale.set(w,h,d);return o;
  }
  function cyl(p,m,r,h,x,y,z,segments=12,top=r,open=false){
    const g=cached('c'+[segments,top/r,open],()=>new T.CylinderGeometry(top/r,1,1,segments,1,open));
    const o=mesh(p,g,m,x,y,z);o.scale.set(r,h,r);return o;
  }
  function beam(p,m,r,a,b,n=8,tip=r,open=false){
    const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const o=cyl(p,m,r,v.length(),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,n,tip,open);
    o.quaternion.setFromUnitVectors(axisY,v.normalize());return o;
  }
  function cord(p,m,r,points,divs=9,sides=5){
    const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
    return mesh(p,new T.TubeGeometry(path,divs,r,sides,false),m);
  }
  function ball(p,m,x,y,z,rx,ry,rz,n=10,nv=6){
    const g=cached('s'+[n,nv],()=>new T.SphereGeometry(1,n,nv));
    const o=mesh(p,g,m,x,y,z);o.scale.set(rx,ry,rz);return o;
  }
  function ring(p,m,x,y,z,r,t,n=14,k=5){
    const geo=cached('t'+[t/r,n,k],()=>new T.TorusGeometry(1,t/r,k,n));
    const o=mesh(p,geo,m,x,y,z);o.scale.setScalar(r);return o;
  }
  function lathe(p,m,profile,n=12,flat=false){
    let g=new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),n);
    if(flat){g=g.toNonIndexed();g.computeVertexNormals();}
    return mesh(p,g,m);
  }
  // An inexpensive bevel with separate normals at sharp edges.
  function trim(p,m,w,h,d,x,y,z,corner=.025,b=.006){
    corner=Math.min(corner,w*.45,h*.45);b=Math.min(b,d*.34,corner*.85);
    const geo=cached('r'+[w,h,d,corner,b],()=>{
      const a=w/2-corner,j=h/2-corner;
      const pos=[],idx=[],normal=[];
      for(const [depth,r,tilt] of [[-d/2,corner-b,-PI/2],[-d/2+b,corner,0],[d/2-b,corner,0],[d/2,corner-b,PI/2]]){
        for(let k=0;k<4;k++)for(let t=0;t<3;t++){
          let theta=(k+t/2)*PI/2,u=Math.cos(theta),v=Math.sin(theta);
          pos.push((k===0||k===3?a:-a)+u*r,(k<2?j:-j)+v*r,depth);
          normal.push(u*Math.cos(tilt),v*Math.cos(tilt),Math.sin(tilt));
        }
      }
      for(let j=0;j<3;j++)for(let i=0;i<12;i++){
        const a=j*12+i,b=j*12+(i+1)%12;idx.push(a,b,b+12,a,b+12,a+12);
      }
      for(let i=1;i<11;i++)idx.push(0,i+1,i,36,36+i,37+i);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setIndex(idx);
      return g;
    });
    return mesh(p,geo,m,x,y,z);
  }
  function print(p,key,m,w,h,x,y,z,ry=0,rx=0,rz=0){
    const g=cached('p'+key,()=>remap(new T.PlaneGeometry(),key));
    const o=mesh(p,g,m,x,y,z,ry,rx,rz);o.scale.set(w,h,1);return o;
  }
  function wrap(p,key,m,x,y,z,r,h,arc,ry=0){
    const g=cached('w'+[key,arc],()=>remap(new T.CylinderGeometry(1,1,1,Math.ceil(arc*7),1,true,-arc/2,arc),key));
    const o=mesh(p,g,m,x,y,z,ry);o.scale.set(r,h,r);return o;
  }
  function bolts(p,m,amount,r,y,s,phase=0){
    for(let k=0;k<amount;k++){
      const a=k*TAU/amount+phase;
      cyl(p,m,s,s*1.2,Math.cos(a)*r,y,Math.sin(a)*r,6);
    }
  }
  function poleBase(p,height,v,signal){
    const g=at(p,0,0,0,PI/8);
    const main=signal?steel:gun;
    lathe(g,main,[[.231,0],[.23,.087],[.203,.102],[.18,.51],[.155,.542],[.121,.542],[.127,.614],[.116,.627],[.082,height],[0,height]],8,true);
    lathe(g,iron,[[.234,.014],[.233,.045],[.21,.062]],8,true);
    for(let m of [0,1,2,3]){
      const t=at(p,0,0,0,m*PI/2);
      box(t,gun,.177,.322,.023,0,.313,.17,0,-.043);
      box(t,main,.157,.29,.016,0,.316,.184,0,-.043);
      beam(t,seam,.011,[0,.433,.181],[0,.433,.195],6);
      if(m%2===0)print(t,'sticker',decal,.089,.125,0,.31,.195,0,-.043);
    }
    bolts(p,tin,4,.208,.089,.022,PI/4);
    for(const y of [.63,.75,1.64,1.81,height-.11,height-.24]){
      cyl(g,y>.7?steel:iron,y>2?.098:.121,y===.75?.058:.023,0,y,0,8);
    }
    wrap(p,'id',decal,0,1.7,0,.121,.071,1.96,v%2?.35:-.42);
    wrap(p,'club',newsprint,0,1.38,0,.119,.206,1.41,v%2?-1.38:1.26);
    wrap(p,'sticker',decal,0,1.13,0,.121,.093,.58,v%2?1.87:-.67);
    cyl(p,main,.094,.055,0,height+.012,0,8,.071);
  }

  const kit={};
  kit.lamp=(p,v)=>{
    const glow=v?0xd9eeff:0xffcb91;
    poleBase(p,7.62,v,false);
    cyl(p,steel,.127,.29,0,7.28,0,10);
    beam(p,iron,.038,[0,7.52,0],[0,8.45,2.49],8,.023);
    const q=new T.CubicBezierCurve3(new T.Vector3(0,7.3,.03),new T.Vector3(0,7.36,.85),new T.Vector3(0,8.61,1.42),new T.Vector3(0,8.53,2.91));
    mesh(p,new T.TubeGeometry(q,13,.054,9),steel);
    beam(p,gun,.075,[0,8.526,2.64],[0,8.526,2.93],9);
    const head=at(p,0,8.45,3.14);
    const cap=lathe(head,steel,[[.001,-.025],[.228,-.025],[.231,.006],[.207,.098],[.128,.144],[0,.156]],16);
    cap.scale.z=2.25;
    const gasket=cyl(head,iron,.218,.022,0,-.039,.02,16,.226);gasket.scale.z*=2.16;
    const light=lathe(head,luminous(glow,5.8),[[0,-.13],[.096,-.118],[.166,-.085],[.192,-.045],[0,-.045]],16);
    light.scale.z=1.77;light.position.z=.059;
    for(let x of [-1,1]){
      for(let j=0;j<3;j++)box(head,gun,.036,.053,.024,x*(.205-j*.005),.012,j*.12-.15);
      box(head,steel,.019,.038,.079,x*.155,-.055,-.206);
    }
    cyl(head,gun,.057,.042,0,.147,-.127,9);
    cyl(head,glass,.045,.055,0,.19,-.127,9,.052);
    if(!v){
      for(let y of [2.35,2.64])cyl(p,iron,.122,.029,0,y,0,9);
      box(p,steel,.345,.459,.018,0,2.5,.13);
      print(p,'post',reflect,.337,.453,0,2.5,.142);
      for(let y of [2.35,2.64])beam(p,gun,.013,[0,y,.139],[0,y,.151],6);
    }
  };

  function hood(p,m,inner){
    const geo=cached('visor'+inner,()=>{
      const pos=[],idx=[];
      for(let i=0;i<=16;i++){
        const a=(i/16-.5)*PI*1.27,u=Math.sin(a),v=Math.cos(a),r=inner?.148:.154;
        pos.push(r*u,r*v,.144,r*u*.98,r*v*.98,.235+.134*Math.max(-.3,v));
        if(i===16)break;let k=i*2;
        if(inner)idx.push(k,k+2,k+1,k+1,k+2,k+3);else idx.push(k,k+1,k+2,k+1,k+3,k+2);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setIndex(idx);g.computeVertexNormals();return g;
    });
    mesh(p,geo,m);
  }
  function trafficHead(p,red){
    trim(p,mustard,.37,1.128,.205,0,0,.006,.048,.018);
    for(let i=0;i<3;i++){
      const t=at(p,0,(1-i)*.375,0);
      box(t,seam,.347,.359,.124,0,0,.066);
      trim(t,yellow,.365,.366,.054,0,0,.11,.031,.009);
      beam(t,iron,.158,[0,0,.137],[0,0,.158],16);
      hood(t,yellow,false);hood(t,black,true);
      const on=(red&&i===0)||(!red&&i===2);
      const color=[0xff0702,0xffa007,0x0fff87][i];
      const face=on?mat(color,.19,.12,color,7.5,true):mat([0x531316,0x53340c,0x033e31][i],.2,.46,0x000000,0,true);
      const g=cached('lens',()=>remap(new T.CircleGeometry(.139,20),'lens'));
      mesh(t,g,face,0,0,.16);
      box(t,mustard,.025,.182,.034,-.174,0,.12);
      box(t,yellow,.023,.077,.043,.178,0,.125);
    }
    for(let d of [-1,1])beam(p,gun,.042,[0,.53*d,0],[0,.631*d,0],8);
  }
  function pedestrian(p,walk){
    for(let y of [2.39,2.96]){
      beam(p,mustard,.031,[0,y,.086],[0,y,.419],8);
      beam(p,yellow,.034,[0,y,.412],[0,y+(y>2.6?-.103:.104),.412],8);
      beam(p,gun,.035,[0,y,.07],[0,y,.201],8);
    }
    const t=at(p,0,2.675,.411);
    trim(t,mustard,.552,.456,.185,0,0,0,.044,.017);
    trim(t,yellow,.57,.477,.051,0,0,.084,.042,.01);
    trim(t,black,.535,.443,.033,0,0,.114,.03,.008);
    print(t,walk?'walk1':'walk0',backlit(walk?3.75:4.1),.496,.388,0,0,.133);
    box(t,iron,.558,.017,.124,0,.213,.178);
    for(let d of [-1,1]){
      box(t,black,.013,.408,.089,.264*d,0,.154);
      box(t,yellow,.019,.166,.084,.278*d,-.022,.074);
    }
    for(let i=-1;i<=1;i++)box(t,gun,.02,.31,.011,i*.119,0,-.094);
    // Pedestrian call button and instruction plate.
    trim(p,gun,.16,.397,.104,0,1.13,.134,.028);
    print(p,'notice',decal,.135,.208,0,1.204,.191);
    beam(p,yellow,.069,[0,1.015,.176],[0,1.015,.211],12);
    beam(p,black,.048,[0,1.015,.203],[0,1.015,.219],12);
    beam(p,silver,.034,[0,1.015,.217],[0,1.015,.233],12);
  }
  function blade(p,tag,w,y,ry){
    const h=tag.startsWith('way')?w*.30:w*.253;
    const t=at(p,0,y,0,ry);
    for(let d of [-1,1]){
      cyl(t,steel,.133,.032,0,d*h*.326,0,10);
      box(t,gun,.154,.039,.071,.127,d*h*.326,0);
    }
    const x=w*.5+.14;
    box(t,tin,w,h,.038,x,0,0);
    for(let d of [-1,1])print(t,tag,reflect,w-.016,h-.016,x,0,.023*d,d<0?PI:0);
  }
  kit.signal=(p,v)=>{
    const swap=v>=12;
    v%=12;
    const red=v<6;
    poleBase(p,7.49,v,true);
    const q=new T.CubicBezierCurve3(new T.Vector3(0,5.42,.04),new T.Vector3(0,5.79,1.12),new T.Vector3(0,6.71,3.38),new T.Vector3(0,6.53,6.28));
    mesh(p,new T.TubeGeometry(q,15,.063,9),steel);
    for(let y of [5.42,7.24]){
      cyl(p,gun,.142,.237,0,y,0,9);
      box(p,tin,.266,.203,.117,0,y,.096);
    }
    beam(p,iron,.048,[-.37,7.24,.141],[.37,7.24,.141]);
    for(let s of [-1,1]){
      beam(p,steel,.016,[.32*s,7.248,.138],[0,6.544,5.724],5);
      beam(p,gun,.028,[.32*s,7.24,.145],[.308*s,7.21,.373],6);
      beam(p,iron,.038,[s*.089,5.55,.05],[s*.019,5.91,1.239],6);
    }
    beam(p,gun,.09,[0,6.535,5.66],[0,6.528,6.222],9);
    beam(p,iron,.062,[0,6.543,6],[0,6.232,6],9);
    beam(p,steel,.052,[-.168,6.257,6],[.168,6.257,6],9);
    cord(p,black,.013,[[0,6.48,6.112],[0,6.32,6.135],[-.14,6.287,6]],5,5);
    trafficHead(at(p,.13,5.65,6,PI/2,.024),red);
    trafficHead(at(p,-.13,5.65,6,-PI/2,.024),red);
    for(let y of [2.39,2.96])cyl(p,gun,.125,.079,0,y,0,8);
    pedestrian(p,red);pedestrian(at(p,0,0,0,PI/2),!red);
    const row='blade'+v%3,column='blade'+(v%6<3?3:4);
    blade(p,swap?row:column,swap?1.56:1.82,3.48,0);
    blade(p,swap?column:row,swap?1.82:1.56,3.985,-PI/2);
    blade(p,'way'+v%2,1.04,4.48,v%2?-PI/2:0);
    // Utility conduits and signal cabinet mounted away from the walk buttons.
    box(p,gun,.313,.52,.196,0,1.84,-.179);
    box(p,iron,.328,.023,.216,0,2.106,-.182);
    box(p,steel,.281,.476,.028,0,1.839,-.274);
    print(p,'sticker',decal,.118,.169,.033,1.87,-.293,PI);
    for(let i=0;i<4;i++)box(p,seam,.142,.013,.017,0,1.667+i*.027,-.285);
    cord(p,iron,.021,[[0,.44,-.135],[0,.71,-.116],[0,1.44,-.142],[0,1.6,-.217]],7);
  };

  kit.hydrant=(p,v)=>{
    const red=mat(0xc12716,.34,.24),body=v?iron:red,dome=v?steel:body;
    cyl(p,brown,.185,.052,0,.028,0,14,.179);
    lathe(p,body,[[.174,.041],[.17,.096],[.124,.112],[.118,.284],[.136,.313],[.142,.59],[.143,.619],[.178,.64],[.176,.674],[.103,.684]],14);
    cyl(p,seam,.176,.014,0,.681,0,16);
    lathe(p,dome,[[.179,.685],[.179,.721],[.145,.732],[.119,.795],[.059,.823],[.041,.832],[0,.832]],16);
    bolts(p,gun,6,.151,.103,.016);
    bolts(p,v?iron:silver,8,.158,.724,.014,PI/8);
    cyl(p,iron,.046,.022,0,.834,0,12);
    cyl(p,steel,.029,.049,0,.868,0,5,.025);
    for(let i=0;i<3;i++){
      const t=at(p,0,i===0?.434:.535,0,[0,PI/2,-PI/2][i]);
      const r=i===0?.108:.081,d=i===0?.244:.206;
      beam(t,body,r,[0,0,.084],[0,0,d],12,r*.79);
      beam(t,gun,r*.98,[0,0,d-.054],[0,0,d-.026],12);
      beam(t,dome,r,[0,0,d-.034],[0,0,d+.025],12,r*.92);
      beam(t,body,r*.91,[0,0,d+.024],[0,0,d+.054],12,r*.57);
      beam(t,gun,r*.42,[0,0,d+.053],[0,0,d+.087],6);
      if(i!==0){
        const curve=new T.CubicBezierCurve3(new T.Vector3(0,-.055,d),
            new T.Vector3(.02,-.385,d+.037),new T.Vector3(-.06,-.297,.116),new T.Vector3(-.105,-.119,.093));
        for(let j=0;j<=14;j++){
          const a=curve.getPointAt(j/14);
          const link=ring(t,brown,a.x,a.y,a.z,.015,.0043,6,3);
          link.scale.y*=1.39;link.quaternion.setFromUnitVectors(axisY,curve.getTangentAt(j/14));link.rotateY(j%2===0?.25:1.77);
        }
      }
    }
    for(let j=0;j<8;j++){
      const t=at(p,0,0,0,j*PI/4);
      box(t,dome,.021,.074,.017,0,.76,.132,0,-.417);
    }
    ring(p,v?iron:body,0,.26,0,.117,.012,14,4).rotation.x=-PI/2;
    box(p,body,.092,.096,.028,0,.546,.131);
    print(p,'id',decal,.089,.035,0,.554,.148);
  };

  function crumple(seed){
    // Radial ridges gather as the top twists into its knot. Smooth normals
    // give wet polyethylene the broad highlights interrupted by sharp pleats.
    const random=randomStream(seed),pos=[],idx=[],n=34;
    const profile=[[.001,.003],[.19,.005],[.259,.029],[.303,.099],[.311,.178],[.311,.24],[.308,.313],[.287,.36],
                   [.232,.45],[.174,.532],[.101,.59],[.043,.625],[.027,.662],[.081,.707],[.001,.701]];
    for(let j=0;j<profile.length;j++){
      const [r,h]=profile[j],twist=Math.max(h-.337,0)**2*2.57;
      for(let i=0;i<n;i++){
        const phase=i/n*TAU+seed,a=phase+twist,folds=Math.cos(phase*13+h*2.73);
        const angle=a+(random()-.5)*.095;
        const f=1+Math.sin(a*5-h*4)*.076+Math.sin(a*3+h*7)*.054+
          (random()-.49)*.133+folds*(.079+Math.max(h-.25,0)*.33);
        const shift=h*h*.20+Math.sin(h*5)*.028;
        pos.push(Math.sin(angle)*r*f+shift,Math.max(.002,h+(random()-.5)*Math.min(h*.58,.048)),Math.cos(angle)*r*f+Math.sin(h*6)*.027);
        if(j>0){
          const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
          idx.push(a,b,b+n,a,b+n,a+n);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  const folded=mat(0x14161b,.29,.065),polybag=mat(0x252933,.318,.072);
  function bag(p,seed,x,z,angle,scale){
    const t=at(p,x,0,z,angle);t.scale.setScalar(scale);
    mesh(t,cached('bag'+seed,()=>crumple(seed)),seed%3===0?polybag:folded);
    cyl(t,seed%2?rubber:mat(0xae6832,.48,.07),.042,.031,.087,.648,-.02,8,.034);
    ball(t,folded,.048,.663,-.004,.046,.029,.032,7,4);
    ball(t,folded,.142,.686,-.001,.09,.028,.024,7,4).rotation.z=.44;
  }
  function can(p,x,y,z,ry,brand=0){
    const t=at(p,x,y,z,ry);
    cyl(t,tin,.034,.125,0,.063,0,9);
    wrap(t,'can'+brand,label,0,.064,0,.035,.112,5.85);
    cyl(t,steel,.03,.008,0,.129,0,9);
    box(t,iron,.014,.003,.022,0,.134,.01);
    return t;
  }
  function cup(p,x,y,z,ang=0){
    const t=at(p,x,y,z,ang);
    cyl(t,paper,.037,.141,0,.07,0,10,.052);
    cyl(t,mat(0x934736,.49,.04),.043,.058,0,.069,0,10,.049);
    cyl(t,black,.056,.015,0,.148,0,10,.053);return t;
  }
  function scrap(p,key,x,y,z,angle,w,h){
    const t=at(p,x,y,z,angle);
    box(t,paper,w,.004,h,0,.002,0);print(t,key,newsprint,w,h,0,.005,0,0,-PI/2);
  }
  kit.bags=(p,v)=>{
    if(v===0){
      bag(p,2,-.34,-.062,-.52,1.046);bag(p,5,.22,-.119,1.78,1.03);bag(p,3,.014,.237,-1.75,.691);
      scrap(p,'paper1',.452,.002,.233,-.23,.25,.331);
      can(p,-.388,.035,.33,.48,1).rotation.z=PI/2;
    }else{
      bag(p,3,-.27,-.091,1.85,.916);bag(p,1,.312,-.074,-1.6,1.12);
      const t=at(p,-.035,.004,.173,.14);
      const kraft=mat(0x957453,.69,.01),tape=mat(0xb2946a,.29,.035);
      box(t,kraft,.674,.039,.417,0,.021,0);
      box(t,tape,.071,.045,.408,0,.022,0);
      box(t,kraft,.223,.016,.324,-.198,.086,.014,0,0,.426);
      scrap(p,'paper0',-.036,.053,.219,-.094,.186,.249);
      cup(p,.485,.053,.213,1.18).rotation.z=-PI/2;
    }
  };

  kit.bin=(p,v)=>{
    const frame=v?blue:enamel;
    const inner=mat(0x16191d,.49,.035);
    cyl(p,iron,.265,.045,0,.024,0,18,.254);
    cyl(p,frame,.264,.091,0,.081,0,20,.271);
    cyl(p,inner,.237,.844,0,.485,0,24,.31,true);
    cyl(p,pitch,.281,.023,0,.876,0,20);
    // Two crossing windings of thin strip steel form the wire basket.
    const pos=[],idx=[];
    for(let sign of [-1,1])for(let k=0;k<22;k++)for(let i=0;i<=8;i++){
      const y=i*.0835+.115,theta=k*TAU/22+sign*i*.255,r=.264+i*.006+sign*.002;
      for(let q of [-.024,.024]){
        const a=theta+q;pos.push(r*Math.sin(a),y,r*Math.cos(a));
      }
      if(i>0){let j=pos.length/3-4;idx.push(j,j+1,j+2,j+2,j+1,j+3);}
    }
    const grid=new T.BufferGeometry();
    grid.setAttribute('position',new T.Float32BufferAttribute(pos,3));grid.setIndex(idx);grid.computeVertexNormals();mesh(p,grid,frame);
    for(let y of [.13,.41,.765])cyl(p,frame,.261+y*.076,.025,0,y,0,20,undefined,true);
    for(let i=0;i<6;i++){
      const t=at(p,0,0,0,i*PI/3);
      beam(t,frame,.012,[0,.096,.265],[0,.814,.315],5,.012,true);
    }
    cyl(p,frame,.318,.159,0,.843,0,24,.325,true);
    for(let r of [0,PI])wrap(p,'bin'+v,label,0,.848,0,.328,.134,1.65,r);
    ring(p,frame,0,.958,0,.311,.029,24,7).rotation.x=-PI/2;
    ring(p,inner,0,.932,0,.319,.024,20,5).rotation.x=-PI/2;
    ball(p,folded,-.07,.881,0,.201,.056,.244,10,4);
    if(v){can(p,.114,.882,.074,.235).rotation.z=-1.207;cup(p,-.109,.85,-.023,-.6).rotation.z=.28;}
    else{scrap(p,'paper0',-.077,.938,-.02,.16,.28,.274);cup(p,.191,.923,.133,.45).rotation.z=1.78;}
  };

  kit.meter=(p,v)=>{
    cyl(p,gun,.146,.043,0,.022,0,12,.136);
    bolts(p,steel,4,.113,.052,.017,PI/4);
    if(!v){
      box(p,iron,.213,.752,.185,0,.415,0);
      box(p,gun,.236,.072,.194,0,.092,0);
      box(p,steel,.164,.47,.022,0,.38,.094);
      print(p,'sticker',decal,.078,.104,0,.474,.108);
      trim(p,gun,.319,.853,.269,0,1.122,0,.052,.016);
      trim(p,black,.311,.784,.117,0,1.109,.107,.036,.011);
      trim(p,blue,.344,.252,.361,0,1.481,.017,.03,.011);
      print(p,'park',label,.211,.217,0,1.485,.201);
      print(p,'park',label,.211,.217,0,1.485,-.168,PI);
      print(p,'meter',backlit(.148),.23,.455,0,1.093,.169);
      box(p,seam,.221,.044,.066,0,1.02,.162);
      box(p,pitch,.172,.012,.009,0,1.019,.194);
      trim(p,tin,.185,.071,.032,0,.809,.175);
      box(p,black,.145,.017,.024,0,.813,.188);
      for(let i=0;i<3;i++)beam(p,[orange,pearl,enamel][i],.024,[.071*(i-1),1.245,.164],[.071*(i-1),1.245,.189],9);
      box(p,luminous(0x16efab,2),.071,.013,.018,0,1.312,.173);
      for(let d of [-1,1])print(p,'id',decal,.148,.055,d*.164,1.157,0,d*PI/2);
    }else{
      cyl(p,steel,.054,1.167,0,.596,0,10,.046);
      cyl(p,iron,.081,.178,0,.142,0,10,.06);
      wrap(p,'club',decal,0,.816,0,.053,.111,1.66,.08);
      cyl(p,gun,.079,.226,0,1.093,0,10,.121);
      trim(p,iron,.255,.379,.179,0,1.282,0,.071,.019);
      beam(p,steel,.161,[0,1.404,-.116],[0,1.404,.114],18);
      beam(p,black,.142,[0,1.404,.114],[0,1.404,.124],18);
      beam(p,glass,.132,[0,1.404,.122],[0,1.404,.133],18);
      for(let j=0;j<12;j++){
        const a=(j/11-.5)*2.65;
        box(p,j<4?orange:pearl,.008,.028,.009,.102*Math.sin(a),1.404+.102*Math.cos(a),.134,0,0,-a);
      }
      box(p,silver,.012,.095,.014,-.036,1.424,.138,0,0,.652);
      beam(p,gun,.028,[0,1.398,.131],[0,1.398,.153],12);
      trim(p,tin,.182,.093,.045,0,1.197,.107);
      box(p,seam,.125,.018,.016,0,1.216,.134);
      print(p,'id',decal,.152,.048,0,1.178,-.098,PI);
    }
  };

  kit.bench=(p,v)=>{
    const colors=v?[0x395440,0x374c3c,0x3e5245,0x45594a]:[0x8d5631,0x814c31,0xa76843,0x825537];
    const wood=colors.map(c=>mat(c,.408,.065));
    const support=v?iron:enamel,patina=colors.map(c=>mat(c,.418,.055,0,0,true));
    for(let x of [-.769,.769]){
      for(let z of [-.208,.216]){
        box(p,support,.125,.027,.131,x,.016,z);
        cyl(p,steel,.019,.024,x-.039,.033,z,6);
        beam(p,support,.038,[x,.018,z],[x,.399,z*.61],8,.052);
      }
      box(p,support,.066,.069,.591,x,.394,-.014);
      beam(p,support,.033,[x,.408,-.218],[x,.869,-.326],8);
      cord(p,support,.028,[[x,.4,.211],[x,.59,.227],[x,.657,.173],[x,.649,-.123],[x,.605,-.271]],9,7);
      beam(p,support,.023,[x,.495,-.22],[x,.636,.119],6);
      box(p,gun,.052,.035,.366,x,.226,0);
    }
    beam(p,gun,.027,[-.806,.339,-.083],[.806,.339,-.083],8);
    for(let j=0;j<6;j++){
      const z=-.201+j*.089,h=.441+.024*Math.sin(j*.58);
      box(p,wood[j%4],1.88,.049,.079,0,h,z);
      print(p,'grain'+j%3,patina[j%4],1.879,.079,0,h+.026,z,0,-PI/2);
      for(let x of [-.769,.769])cyl(p,gun,.009,.011,x,h+.026,z,6);
    }
    for(let j=0;j<4;j++){
      const y=.553+j*.092,z=-.216-j*.021;
      box(p,wood[(j+2)%4],1.88,.081,.044,0,y,z,0,-.231);
      print(p,'grain'+j%3,patina[(j+2)%4],1.88,.081,0,y+.0055,z+.0234,0,-.231);
      for(let x of [-.769,.769])beam(p,gun,.009,[x,y,z+.017],[x,y,z+.029],6);
    }
    if(!v){
      scrap(p,'paper0',-.416,.494,.021,.138,.372,.38);
      cup(p,.607,.494,.088,-.15);
    }else can(p,-.594,.493,.035,1.53,1);
  };

  kit.cone=(p,v)=>{
    let body=v?mat(0xc24010,.423,.04):orange;
    let base=trim(p,rubber,.462,.462,.05,0,.025,0,.059,.008);
    base.rotation.x=-PI/2;
    cyl(p,black,.198,.028,0,.059,0,12,.175);
    const ringColor=mat(0xefe8d4,.38,.035,0xffedd3,.069);
    const radius=h=>.184-h*.186;
    for(let [m,y,top] of [[body,.06,.295],[ringColor,.295,.371],[body,.371,.462],[ringColor,.462,.589],[body,.589,.734]]){
      cyl(p,m,radius(y),top-y,0,(y+top)/2,0,16,radius(top),true);
    }
    cyl(p,body,.048,.034,0,.738,0,16,.049);
    cyl(p,pitch,.033,.001,0,.756,0,16);
    ring(p,body,0,.751,0,.042,.008,16,4).rotation.x=-PI/2;
    if(v)wrap(p,'id',decal,0,.173,0,.16,.038,1.17,-.22);
  };

  kit.barrier=(p,v)=>{
    const frame=v?gun:orange;
    for(let x of [-.746,.746]){
      for(let d of [-1,1]){
        box(p,frame,.096,1.08,.061,x,.522,d*.173,0,-d*.306);
        box(p,iron,.147,.028,.123,x,.016,d*.319);
        beam(p,gun,.026,[x,1.007,-.087],[x,1.007,.087],8);
        box(p,tin,.087,.042,.114,x,1.009,0);
      }
      box(p,steel,.032,.023,.514,x,.239,0);
      if(x<0||!v){
        const g=at(p,x,1.037,0);
        box(g,mustard,.166,.09,.117,0,.031,0);
        beam(g,orange,.105,[0,.153,-.05],[0,.153,.05],14);
        beam(g,luminous(0xff670b,x>0?.54:1.84),.091,[0,.153,-.058],[0,.153,.058],14);
        for(let d of [-1,1])ring(g,yellow,0,.153,d*.059,.067,.006,14,4);
      }
    }
    for(let d of [-1,1]){
      box(p,pearl,2,.284,.045,0,.862,d*.122,0,-d*.306);
      print(p,'stripe',reflect,1.991,.279,0,.871,d*.149,d<0?PI:0,-.306);
      box(p,frame,1.72,.098,.046,0,.361,d*.261,0,-d*.306);
      if(v)print(p,'stripe',reflect,1.715,.094,0,.369,d*.289,d<0?PI:0,-.306);
      for(let x of [-.746,.746])for(let y of [.797,.946]){
        let z=(.17-(y-.8)*.32)*d;beam(p,tin,.014,[x,y,z],[x,y,z+d*.012],6);
      }
    }
    if(v){
      box(p,iron,.803,.445,.029,0,.689,.241,0,-.223);
      print(p,'closed',reflect,.793,.438,0,.694,.259,0,-.223);
    }
  };

  kit.news=(p,v)=>{
    for(let i=0;i<2;i++){
      const t=at(p,i?.311:-.311,0,(i===v)?.042:-.011,v?(i?-.046:.031):0);
      const edition=(v+i)%2;
      const paint=edition?blue:v?yellow:mat(0xb91c14,.381,.22);
      box(t,iron,.486,.044,.387,0,.024,0);
      box(t,paint,.461,.079,.366,0,.073,0);
      box(t,paint,.311,.417,.27,0,.29,0);
      box(t,seam,.324,.025,.288,0,.463,0);
      box(t,gun,.295,.184,.028,0,.283,-.136);
      box(t,paint,.229,.155,.02,0,.284,-.148);
      if(v!==i)print(t,'club',decal,.163,.208,.036,.23,.14,0,0,.047);
      trim(t,paint,.571,.742,.453,0,.821,0,.03,.012);
      box(t,iron,.577,.025,.451,0,1.184,0);
      trim(t,paint,.594,.069,.466,0,1.213,0,.021);
      trim(t,gun,.528,.511,.041,0,.755,.231,.018);
      box(t,glass,.465,.454,.028,0,.762,.246);
      print(t,'paper'+edition,newsprint,.381,.421,-.005,.757,.264);
      print(t,'masthead'+edition,label,.385,.102,-.068,1.096,.231);
      trim(t,tin,.106,.143,.073,.203,1.103,.239,.017);
      box(t,pitch,.017,.065,.009,.203,1.122,.28);
      beam(t,black,.018,[.203,1.058,.277],[.203,1.058,.286],8);
      for(let x of [-.201,.201]){
        beam(t,gun,.016,[x,.998,.247],[x,.998,.307],7);
        box(t,steel,.067,.044,.035,x,.497,.243);
      }
      beam(t,silver,.015,[-.214,.998,.304],[.214,.998,.304],8);
      for(let d of [-1,1]){
        print(t,'masthead'+edition,label,.396,.105,d*.289,1.078,0,d*PI/2);
        for(let j=0;j<4;j++)box(t,seam,.008,.008,.164,d*.287,.546+.029*j,-.028);
      }
      print(t,'id',decal,.223,.066,0,.671,-.232,PI);
      print(t,'masthead'+edition,label,.488,.121,0,1.033,-.232,PI);
    }
  };

  kit.vending=(p,v)=>{
    const casing=v?mat(0xaa291b,.29,.34):mat(0x125089,.31,.38);
    const light=v?0xffd5b6:0xcef5ff;
    for(let d of [-1,1])for(let z of [-.336,.331])cyl(p,iron,.066,.104,.443*d,.052,z,8,.079);
    trim(p,casing,1.104,1.934,.796,0,1.052,-.022,.052,.018);
    trim(p,black,1.083,1.871,.119,0,1.041,.358,.034);
    box(p,gun,.962,.225,.027,0,.286,.414);
    for(let j=0;j<7;j++)box(p,black,.921,.017,.025,0,.202+j*.027,.421,0,-.235);
    trim(p,iron,.817,1.303,.062,-.111,1.272,.421,.032,.014);
    print(p,'chill'+v,backlit(1.24),.764,1.006,-.111,1.397,.455);
    box(p,casing,.793,.244,.037,-.111,.762,.452);
    for(let i=0;i<6;i++){
      const x=i*.128-.428;
      trim(p,seam,.111,.175,.041,x,.772,.468,.012);
      print(p,'can'+i%2,backlit(.72),.082,.109,x,.789,.491);
      box(p,i%(v+3)===1?luminous(0xff2811,1.6):luminous(0x60eda6,1.75),.028,.009,.01,x,.713,.491);
    }
    trim(p,iron,.182,1.009,.052,.403,1.177,.412,.018);
    print(p,'pay',backlit(.274),.164,.709,.402,1.237,.441);
    box(p,tin,.123,.041,.043,.403,1.33,.455);
    box(p,pitch,.091,.012,.019,.403,1.331,.473);
    box(p,pitch,.111,.067,.018,.403,1.056,.447);
    box(p,gun,.094,.053,.019,.403,1.032,.452,0,-.292);
    beam(p,silver,.023,[.401,.762,.439],[.401,.762,.464],10);
    box(p,pitch,.004,.028,.006,.401,.762,.465,0,0,.22);
    trim(p,gun,.628,.196,.049,-.11,.512,.432,.035);
    trim(p,pitch,.577,.152,.027,-.11,.511,.451,.028);
    box(p,iron,.493,.091,.015,-.111,.522,.468,0,-.45);
    box(p,luminous(light,2.6),.489,.011,.011,-.108,.578,.464);
    for(let d of [-1,1]){
      box(p,steel,.043,1.56,.039,d*.524,1.18,.406);
      box(p,luminous(light,1.68),.014,1.528,.009,d*.524,1.18,.429);
      const side=at(p,d*.552,0,-.025,d*PI/2);
      box(side,seam,.651,.845,.021,0,1.325,.004);
      print(side,'chill'+v,label,.617,.804,0,1.325,.017);
      for(let j=0;j<6;j++)box(side,iron,.427,.023,.019,0,.27+j*.049,.003);
    }
    box(p,seam,.917,.786,.028,0,.625,-.422);
    for(let j=0;j<14;j++)box(p,gun,.888,.016,.02,0,.288+j*.052,-.444);
    print(p,'sticker',decal,.114,.153,-.31,1.782,-.423,PI);
  };

  kit.stop=(p,v)=>{
    const frame=mat(0x869294,.28,.75);
    const panel=mat(v?0x1d2935:0x253545,.154,.65);
    const warm=luminous(v?0xf1decc:0xe4f9ff,3.25);
    // Cast feet, extruded uprights, gaskets and segmented smoked back panels.
    for(let x of [-1.754,-.491,.567,1.754]){
      box(p,iron,.213,.061,.256,x,.031,-.563);
      for(let d of [-1,1])cyl(p,steel,.014,.016,x+d*.08,.061,-.502,6);
      box(p,frame,.094,2.633,.138,x,1.334,-.567);
      box(p,gun,.029,2.53,.013,x+.021,1.316,-.492);
      box(p,iron,.125,.229,.187,x,.173,-.564);
    }
    for(let [x,w] of [[-1.121,1.204],[.036,.983],[1.161,1.118]]){
      box(p,panel,w,2.256,.029,x,1.379,-.563);
      for(let y of [.259,2.497])box(p,steel,w,.051,.076,x,y,-.563);
      box(p,steel,w,.022,.039,x,1.402,-.563);
      for(let d of [-1,1]){
        for(let k=0;k<9;k++)box(p,tin,.046,.029,.008,x+(k-4)*w*.109,1.336,-.563+d*.017);
      }
    }
    const mapBoard=(t,key,power)=>{
      trim(t,black,1.084,1.748,.088,0,1.418,0,.027);
      box(t,steel,1.029,1.651,.047,0,1.42,.031);
      print(t,key,backlit(power),.976,1.503,0,1.42,.058);
      box(t,seam,.992,.031,.02,0,.627,.06);
      print(t,'id',decal,.147,.04,.417,.596,.051);
    };
    mapBoard(at(p,-1.121,0,-.483),'poster'+v,.97);
    mapBoard(at(p,-1.121,0,-.634,PI),'poster'+(1-v),.85);
    mapBoard(at(p,1.146,0,-.634,PI),'transit',.335);
    for(let y of [.27,2.47])box(p,gun,.098,.08,1.22,-1.752,y,.048);
    box(p,frame,.079,2.592,.087,-1.752,1.309,.588);
    box(p,iron,.142,.052,.175,-1.752,.028,.587);
    box(p,panel,.037,2.147,1.084,-1.752,1.343,.045);
    mapBoard(at(p,-1.706,0,.038,PI/2),'transit',.486);
    mapBoard(at(p,-1.792,0,.038,-PI/2),'poster'+v,.98);
    // Brushed steel airport-style seating.
    for(let x of [-.329,.589,1.437]){
      box(p,gun,.109,.059,.416,x,.032,-.136);
      beam(p,steel,.045,[x,.038,-.084],[x,.427,-.138]);
      box(p,iron,.063,.052,.455,x,.424,-.142);
      cord(p,steel,.022,[[x,.44,.032],[x,.651,.032],[x,.65,-.245],[x,.447,-.29]],8,7);
    }
    for(let j=0;j<6;j++)box(p,frame,1.986,.037,.056,.559,.461,-.316+j*.071);
    for(let j=0;j<3;j++)box(p,frame,1.986,.074,.032,.559,.693+j*.087,-.396,0,-.097);
    for(let x of [-.33,1.44])beam(p,iron,.026,[x,.861,-.402],[x,.441,-.321]);
    if(!v)can(p,.003,.481,-.063,.23);
    else scrap(p,'paper1',.963,.483,-.146,.052,.329,.327);
    // Lit canopy and suspended route blade.
    box(p,iron,3.755,.15,1.448,0,2.667,-.001);
    box(p,frame,3.8,.078,1.487,0,2.716,-.001);
    for(let x of [-1.77,-.09,1.764]){
      box(p,gun,.056,.087,1.393,x,2.573,0);
      if(x!==-.09)beam(p,frame,.029,[x,2.418,-.533],[x,2.595,.388],6);
    }
    for(let x of [-.935,.843]){
      box(p,steel,1.457,.046,.132,x,2.563,.034);
      box(p,warm,1.385,.038,.101,x,2.527,.033);
    }
    const route=at(p,.982,2.634,.701);
    box(route,black,1.614,.302,.089,0,0,0);
    print(route,'bus',backlit(.84),1.586,.281,0,0,.049);
    print(route,'bus',backlit(.71),1.586,.281,0,0,-.049,PI);
    box(p,iron,.472,.61,.058,1.146,1.573,-.497);
    print(p,'route',label,.443,.575,1.146,1.573,-.464);
    for(let x of [-1.411,1.426])box(p,steel,.096,.058,1.396,x,2.763,0);
  };

  // The pavement cut-out is 2.40 × 4.30, centred under the carriageway-level
  // frame. The stair returns at a locked roll gate two metres below grade.
  kit.subway=(p,v)=>{
    const cast=mat(0x16483b,.309,.448),edge=mat(0x326454,.304,.43),base=mat(0x163029,.41,.48);
    const limestone=mat(0x73716a,.592,.026),tread=mat(0x6e7270,.45,.05),mortar=mat(0x484849,.67,.01);
    const chipped=mat(0xe3b345,.54,.076),tile=mat(0xe9efdf,.31,.041,0xffddaf,.092,true);
    const head=2.465;
    function post(x,z,tall){
      const g=at(p,x,0,z);
      box(g,base,.241,.079,.215,0,.118,0);
      box(g,cast,.183,.242,.17,0,.238,0);box(g,edge,.196,.053,.195,0,.37,0);
      box(g,cast,.119,.781,.131,0,.769,0);
      for(let d of [-1,1])box(g,edge,.017,.659,.14,d*.046,.768,0);
      box(g,edge,.161,.057,.17,0,1.126,0);
      if(tall){
        lathe(g,cast,[[.098,1.139],[.097,1.207],[.075,1.224],[.064,1.32],[.063,2.571],[.085,2.59],[.078,2.645]],10);
        for(let y of [1.213,1.535,2.21,2.541])cyl(g,edge,.086,.035,0,y,0,10);
        cyl(g,base,.108,.058,0,2.627,0,12,.135);
        const lamp=at(g,0,2.766,0);
        const upper=new T.SphereGeometry(.172,18,6,0,TAU,0,PI/2);
        const lower=new T.SphereGeometry(.172,18,5,0,TAU,PI/2,PI/2);
        mesh(lamp,upper,luminous(v?0xff2007:0x03bf43,1.66));
        mesh(lamp,lower,luminous(0xfff3d5,1.79));
        cyl(lamp,base,.175,.016,0,0,0,18);
        wrap(g,'id',decal,0,1.399,0,.065,.052,2.17,0);
      }else{
        box(g,cast,.181,.066,.186,0,1.174,0);
        cyl(g,edge,.119,.048,0,1.221,0,4,.033).rotation.y=PI/4;
      }
    }
    function rail(t,w,rear){
      box(t,cast,w,.084,.084,0,1.077,0);
      box(t,edge,w,.036,.11,0,1.121,0);
      box(t,base,w,.069,.074,0,.211,0);
      box(t,edge,w,.027,.048,0,.924,0);
      const count=Math.round(w/.156);
      for(let k=1;k<count;k++){
        const x=w*(k/count-.5);
        box(t,cast,.028,.824,.035,x,.634,0);
        if(k%2)box(t,edge,.051,.057,.048,x,.962,0);
      }
      if(!rear){
        const x=.06;
        box(t,iron,1.72,.517,.067,x,.699,.032);
        print(t,'rail',backlit(.439),1.658,.474,x,.698,.071);
        for(let dx of [-.752,.752])box(t,edge,.039,.571,.06,x+dx,.691,-.051);
        box(t,cast,1.743,.037,.182,x,.978,.047);
        box(t,luminous(0xffedcd,1.58),1.559,.015,.029,x,.951,.117);
      }
    }
    box(p,mortar,2.404,.147,4.321,0,-2.234,0);
    box(p,limestone,2.635,.19,.302,0,.021,-2.092);
    box(p,mortar,2.344,2.311,.134,0,-1.099,-2.077);
    box(p,iron,2.38,.066,.18,0,-.021,2.118);
    box(p,chipped,2.021,.032,.058,0,.018,2.076);
    for(let d of [-1,1]){
      box(p,mortar,.244,2.313,4.28,d*1.135,-1.098,0);
      box(p,limestone,.308,.181,4.389,d*1.156,.013,.011);
      box(p,base,.181,.049,4.288,d*1.14,.128,.006);
      print(p,'ceramic',tile,4.17,2.213,d*1.011,-1.067,0,-d*PI/2);
      post(d*1.138,1.978,true);post(d*1.138,-2.036,false);
      rail(at(p,1.138*d,0,-.032,d*PI/2),4.018,false);
      // Double continuous handrails down to the return landing.
      for(let dy of [0,.257]){
        const x=.891*d;
        beam(p,silver,.027,[x,-1.495+dy,-1.35],[x,.44+dy,1.765],8,.027,true);
        cord(p,silver,.027,[[x,-1.495+dy,-1.344],[x,-1.531+dy,-1.461],[x,-1.531+dy,-1.814],[x,-1.622+dy,-1.842]],6,8);
        cord(p,silver,.027,[[x,.437+dy,1.761],[x,.541+dy,1.935],[x,.535+dy,2.008],[x,.454+dy,2.031],[x,.244+dy,2.031]],8,8);
        beam(p,gun,.021,[x,.291+dy,2.031],[1.104*d,.291+dy,2.031],6);
        for(let j=0;j<3;j++)beam(p,steel,.018,[x,-1.461+dy+j*.6305,-1.295+j*1.015],[1.081*d,-1.461+dy+j*.6305,-1.295+j*1.015],5);
      }
      // Recessed stair lighting strips bounce off the ceramic wall.
      for(let j=0;j<3;j++){
        const a=at(p,d*1.006,-.217-j*.653,1.206-j*1.082,-d*PI/2);
        box(a,gun,.313,.105,.028,0,0,0);
        box(a,luminous(0xffd297,1.57),.276,.053,.014,0,-.008,.017);
      }
    }
    rail(at(p,0,0,-2.045,PI),2.274,true);
    for(let i=0;i<12;i++){
      const y=-.18*(i+1),z=1.916-i*.275;
      box(p,tread,2.04,.205,.279,0,y-.1025,z);
      box(p,iron,2.024,.037,.065,0,y-.013,z-.112);
      box(p,i%3?steel:chipped,2.002,.013,.025,0,y+.006,z-.108);
      box(p,seam,1.99,.011,.014,0,y+.003,z-.071);
    }
    box(p,mortar,2.045,.197,.09,0,-.087,2.084);
    // Far gate. No paths behind it and no missing faces visible from above.
    box(p,pitch,2.037,2.213,.145,0,-1.082,-1.962);
    for(let j=0;j<24;j++)box(p,gun,1.944,.083,.057,0,-2.105+j*.088,-1.883,0,-.166);
    for(let x of [-.932,.932])box(p,iron,.084,2.159,.11,x,-1.042,-1.82);
    box(p,iron,.934,.445,.051,0,-1.166,-1.813);
    print(p,'maint',backlit(.172),.891,.408,0,-1.166,-1.783);
    box(p,base,1.86,.115,.166,0,-.143,-1.828);
    box(p,luminous(0xffd7ae,3.88),1.487,.052,.071,0,-.176,-1.738);
    // Enamel tile box, its rows of route indicators, and the downlight.
    box(p,base,2.232,.523,.172,0,head,1.977);
    box(p,black,2.172,.482,.183,0,head,1.977);
    print(p,'station',backlit(.898),2.154,.471,0,head,2.074);
    print(p,'station',backlit(.477),2.154,.471,0,head,1.88,PI);
    box(p,edge,2.259,.038,.274,0,head+.263,1.977);
    box(p,luminous(0xd9f1ff,2.56),1.668,.031,.062,0,head-.264,1.976);
    // Chained entrance with the notice attached to the lowest links.
    const chain=new T.QuadraticBezierCurve3(new T.Vector3(-1.112,1.076,2.049),new T.Vector3(0,.399,2.094),new T.Vector3(1.112,1.076,2.049));
    for(let i=0;i<=42;i++){
      const t=i/42,a=chain.getPointAt(t);
      const link=ring(p,i%3===0?gun:steel,a.x,a.y,a.z,.024,.0066,7,3);
      link.scale.y*=1.68;link.quaternion.setFromUnitVectors(axisY,chain.getTangentAt(t));link.rotateY(i%2?.275:1.635);
    }
    const note=at(p,0,.614,2.111,0,.048,-.038);
    box(note,iron,.725,.34,.025,0,0,0);
    print(note,'alert',reflect,.705,.321,0,0,.015);
    for(let d of [-1,1])ring(note,steel,d*.259,.163,0,.034,.004,8,4).rotation.y=PI/2;
    const back=at(p,0,.723,-2.084,PI);
    box(back,cast,1.87,.692,.065,0,0,0);
    print(back,'maint',label,1.366,.571,0,.038,.037);
    box(back,edge,1.889,.048,.138,0,.359,.021);
    scrap(p,'paper1',-.603,-.176,1.916,-.02,.254,.246);
  };

  kit.mailbox=(p,v)=>{
    const body=v?mat(0x164039,.362,.306):mat(0x16407f,.333,.342);
    const under=v?mat(0x132d28,.434,.328):mat(0x132858,.42,.32);
    for(let d of [-1,1])for(let k of [-1,1]){
      let x=.279*d,z=.202*k;
      box(p,under,.076,.298,.079,x,.153,z);
      box(p,gun,.103,.027,.108,x,.014,z);
      cyl(p,steel,.013,.023,x+.039*d,.028,z,6);
    }
    trim(p,under,.637,.711,.498,0,.599,0,.033);
    trim(p,body,.686,.694,.535,0,.637,0,.041);
    beam(p,body,.268,[-.341,.947,0],[.341,.947,0],22);
    beam(p,under,.236,[-.349,.947,0],[.349,.947,0],20);
    beam(p,body,.229,[-.353,.947,0],[.353,.947,0],20);
    box(p,under,.716,.051,.549,0,.291,0);
    for(let d of [-1,1]){
      const side=at(p,d*.343,0,0,d*PI/2);
      print(side,'mail',label,.332,.252,0,.57,.006);
      if(v)print(side,'club',decal,.102,.136,-.15,.438,.008,0,0,-.061);
      for(let y of [.348,.78,.901]){
        for(let x of [-.21,.21])beam(side,under,.009,[x,y,-.01],[x,y,.014],6);
      }
      for(let s of [-1,1])box(side,under,.024,.618,.021,s*.249,.631,-.001);
    }
    trim(p,under,.606,.268,.052,0,.874,.257,.031);
    trim(p,pitch,.524,.096,.017,0,.924,.289,.026);
    box(p,body,.564,.106,.061,0,.83,.291,0,.058);
    box(p,tin,.52,.018,.077,0,.985,.289,0,.208);
    box(p,iron,.229,.063,.067,0,.866,.312);
    box(p,steel,.203,.019,.059,0,.889,.341,0,.085);
    box(p,under,.592,.391,.033,0,.527,.264);
    box(p,body,.572,.371,.029,0,.527,.281);
    print(p,'posted',decal,.202,.234,-.059,.541,.299);
    beam(p,tin,.033,[.225,.52,.293],[.225,.52,.313],11);
    box(p,seam,.011,.036,.008,.225,.52,.314);
    for(let y of [.406,.643])cyl(p,gun,.018,.082,-.288,y,.287,8);
    print(p,'mail',label,.293,.224,0,.667,-.271,PI);
    print(p,'id',decal,.196,.064,0,.47,-.271,PI);
    print(p,'mail',label,.134,.106,.115,.554,.301);
  };

  kit.rack=(p,v)=>{
    const frame=v?gun:steel;
    for(let d of [-1,1]){
      cyl(p,iron,.086,.021,d*.343,.012,0,10);
      for(let z of [-.061,.061])cyl(p,steel,.013,.019,d*.343,.026,z,6);
    }
    cord(p,frame,.034,[[-.343,.018,0],[-.343,.663,0],[-.303,.762,0],[-.205,.794,0],
      [.211,.794,0],[.312,.758,0],[.343,.661,0],[.343,.018,0]],18,8);
    beam(p,frame,.026,[-.34,.37,0],[.34,.37,0],8);
    wrap(p,'id',decal,.341,.524,0,.039,.034,2.414,0);
  };

  kit.bicycle=(p,v)=>{
    const paint=v?mat(0x98291e,.274,.298):mat(0x254d77,.234,.43);
    const saddle=v?mat(0x66391e,.421,.07):black;
    const tire=mat(0x151719,.551,.038);
    kit.rack(at(p,-.094,0,-.119),v);
    const t=at(p,0,0,.026,0,-.086);
    const hub=.341,back=-.507,front=.529;
    for(let x of [back,front]){
      ring(t,tire,x,hub,0,.319,.024,30,7);
      ring(t,steel,x,hub,0,.291,.011,30,5);
      beam(t,tin,.031,[x,hub,-.059],[x,hub,.059],9);
      beam(t,iron,.015,[x,hub,-.087],[x,hub,.087],6);
      for(let j=0;j<20;j++){
        const a=j*PI*.1;
        beam(t,steel,.0024,[x,hub,j%2?.034:-.034],[x+.29*Math.cos(a),hub+.29*Math.sin(a),0],3,.002,true);
      }
      const a=x<0?.91:-1.22;
      box(t,mat(0xf99807,.289,.104,0xffb050,.12),.079,.022,.017,x+.224*Math.cos(a),hub+.224*Math.sin(a),0,0,0,a);
      if(v){
        const fender=mesh(t,new T.TorusGeometry(.369,.015,5,17,PI*.95),paint,x,hub,0);
        fender.scale.z=1.84;fender.rotation.z=x===back?.24:-.067;
        for(let d of [-1,1])beam(t,steel,.007,[x,hub,.05*d],[x+(x===back?-.363:.366),hub,.026*d],5);
      }
    }
    // Frame, headset, rear triangle, forks and brakes.
    const crank=[-.068,.312,0],seat=[-.233,.826,0],top=[.31,.897,0],fork=[.37,.722,0];
    beam(t,paint,.025,crank,seat);
    beam(t,paint,.024,[v?-.168:-.215,v?.641:.777,0],top);
    beam(t,paint,.029,crank,fork);
    beam(t,gun,.032,[.304,.904,0],[.379,.694,0]);
    beam(t,paint,.034,[.313,.886,0],[.367,.725,0]);
    for(let d of [-1,1]){
      beam(t,paint,.014,[back,hub,.052*d],[-.218,.785,0],6);
      beam(t,paint,.015,[back,hub,.052*d],crank,6);
      cord(t,paint,.016,[[front,hub,.06*d],[.465,.441,.058*d],[.388,.688,.041*d],fork],6,6);
    }
    beam(t,tin,.018,[.303,.899,0],[.267,1.024,0]);
    beam(t,gun,.024,[.267,1.024,0],[.379,1.021,0]);
    beam(t,steel,.015,[.379,1.021,-.156],[.379,1.021,.156]);
    for(let d of [-1,1]){
      beam(t,steel,.015,[.379,1.021,.151*d],[.301,1.076,.196*d],6);
      beam(t,saddle,.021,[.301,1.076,.196*d],[.278,1.077,.312*d],8);
      beam(t,silver,.011,[.323,1.072,.185*d],[.37,1.043,.284*d],5);
      cord(t,rubber,.005,[[.323,1.072,.189*d],[.452,.931,.166*d],[.45,.798,.069*d],[.405,.67,.047*d]],7,4);
    }
    beam(t,tin,.014,[-.233,.816,0],[-.272,.937,0]);
    ball(t,saddle,-.265,.953,0,.139,.038,.081,11,6);
    ball(t,saddle,-.173,.95,0,.094,.024,.043,8,4);
    box(t,mat(0x970e12,.21,.2,0xff2b18,.16),.036,.044,.057,-.296,.894,0);
    // Drivetrain, lock, rack.
    beam(t,iron,.033,[-.068,.312,-.077],[-.068,.312,.078],9);
    ring(t,gun,-.068,.312,.063,.093,.009,17,4);
    ring(t,iron,back,hub,.059,.046,.008,12,4);
    for(let j=0;j<5;j++){
      const a=j*TAU/5;
      beam(t,gun,.012,[-.068,.312,.061],[-.068+.091*Math.cos(a),.312+.091*Math.sin(a),.061],5);
    }
    for(let d of [-1,1]){
      beam(t,iron,.005,[back,hub+d*.045,.06],[-.068,.312+d*.091,.06],4);
      beam(t,gun,.012,[-.068,.312,.078*d],[-.068+d*.064,.312+d*.164,.085*d],6);
      box(t,black,.079,.021,.094,-.068+d*.064,.312+d*.164,.131*d,0,0,.055);
    }
    cord(t,black,.014,[[-.287,.809,-.134],[-.269,.685,.012],[-.198,.732,.059],[-.129,.769,.048],[-.158,.843,-.079],[-.225,.845,-.147],[-.287,.809,-.134]],12,6);
    beam(t,yellow,.023,[-.208,.729,.059],[-.134,.767,.048],7);
    if(v){
      for(let d of [-1,1]){
        beam(t,steel,.01,[back,.373,.054*d],[-.665,.745,.068*d],6);
        beam(t,iron,.01,[-.778,.748,.074*d],[-.31,.748,.074*d],6);
        beam(t,steel,.008,[-.376,.75,.074*d],[-.22,.78,.019*d],6);
      }
      for(let j=0;j<6;j++)box(t,gun,.019,.017,.162,-.76+j*.09,.745,0);
    }
  };

  return (kind,variation=0)=>{
    // Signals use 0–5 for red, 6–11 for green. Add 12 on east/west approaches to rotate the street blades.
    const count=kind==='signal'?24:2;
    const v=((Math.trunc(variation)%count)+count)%count,key=kind+'-'+v;
    if(!Object.hasOwn(kit,kind))throw new Error('Unknown street model '+kind);
    if(!cache.has(key)){
      const g=new T.Group();kit[kind](g,v);
      const result=batch(g);result.name=key;cache.set(key,result);
    }
    return cache.get(key).clone();
  };
}

