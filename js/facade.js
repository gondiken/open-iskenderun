// One shader dresses every building: recessed windows with rooms behind them, shutters, shopfronts, plaster, roofs.
// The look is invented. Only outline, position and (rarely) height are data.
import {mat} from './look.js';
const FT='3.2808';
export const bMat=mat({},{rooms:true,
 vHead:'attribute vec4 aUV;attribute vec4 aA;attribute vec4 aB;attribute vec4 aC;varying vec3 vC;varying vec4 vUV;varying vec4 vA;varying vec4 vB;uniform float uMode;',
 v:'vUV=aUV*.1;vA=aA;vB=aB;vC=pow(aC.rgb,vec3(2.2));if(uMode>.5&&uMode<1.5&&aB.x<.5)transformed.y-=vUV.y-min(vUV.y,.5);',
 fHead:`varying vec4 vUV,vA,vB;varying vec3 vC;
 vec3 wallc(float s){float k=mod(s,14.);return k<1.?C(238.,226.,200.):k<2.?C(246.,241.,230.):k<3.?C(231.,196.,150.):k<4.?C(222.,164.,134.):k<5.?C(224.,214.,202.):k<6.?C(236.,212.,146.):k<7.?C(190.,204.,206.):k<8.?C(208.,146.,116.):k<9.?C(214.,202.,180.):k<10.?C(240.,236.,228.):k<11.?C(202.,188.,164.):k<12.?C(226.,206.,186.):k<13.?C(178.,190.,170.):C(232.,222.,206.);}
 vec3 trimc(float s){float k=mod(s,6.);return k<1.?C(150.,86.,62.):k<2.?C(112.,120.,124.):k<3.?C(196.,150.,96.):k<4.?C(96.,112.,120.):k<5.?C(170.,164.,152.):C(140.,60.,50.);}
 vec3 ramp(float t){return t<.34?mix(C(24.,120.,110.),C(150.,200.,120.),t/.34):t<.67?mix(C(150.,200.,120.),C(250.,205.,90.),(t-.34)/.33):mix(C(250.,205.,90.),C(214.,56.,40.),(t-.67)/.33);}
 // paint, blotches, rain marks and grain
 vec3 plaster(vec3 w,vec2 p,float sd,float px,float h){vec4 t=texture2D(pvBed,p*.31+sd),b=texture2D(pvBed,p*.021+sd*.37);float k=1.-smoothstep(.01,.09,px);w*=1.+k*.34*(t.r-.47)+.30*(b.b-.5);
  float streak=texture2D(pvBed,vec2(p.x*.11+sd,p.y*.007)).b;w*=1.-.16*smoothstep(.5,.78,streak)*smoothstep(0.,h,p.y+h*.35);w*=1.-.24*exp(-p.y*1.6)-.10*exp(-(h-p.y)*2.2);return w;}`,
 col:`float ty=floor(vA.x+.5),sd=floor(vA.y+.5),fl=floor(vA.z+.5),fg=floor(vA.w+.5);bool roof=vUV.z<.05;bool shop=mod(fg,2.)>.5&&ty<3.5,red=fg>1.5;float px=max(fwidth(vUV.x),fwidth(vUV.y));vec3 vC=clamp(vC,0.,1.);
 if(uMode>.5&&uMode<1.5){float kn=vB.x;diffuseColor.rgb=kn<.5?C(214.,206.,190.):kn<1.5?C(10.,90.,190.):kn<2.5?C(240.,80.,47.):kn<3.5?C(24.,150.,130.):C(120.,60.,150.);if(kn>.5&&!roof)diffuseColor.rgb*=.85+.15*step(.12,fract(vUV.y/3.05));}
 else if(uMode>1.5&&uMode<2.5){float d=vB.y;diffuseColor.rgb=d<.5?C(170.,170.,166.):d<1.5?C(60.,130.,190.):d<2.5?C(244.,190.,92.):C(220.,60.,40.);}
 else if(uMode>3.5&&uMode<4.5){diffuseColor.rgb=vB.z>250.?C(120.,116.,112.):ramp(clamp(vB.z/80.,0.,1.));if(!roof)diffuseColor.rgb*=.8;}
 else if(roof){float d=1.-smoothstep(.02,.16,px),hh=vUV.w;vec2 p=vUV.xw;vec4 g=texture2D(pvBed,vWP.xz*.23),q=texture2D(pvBed,vWP.xz*.03);
   if(ty>4.5&&ty<5.5)diffuseColor.rgb=C(214.,232.,226.);else if(ty>3.5&&ty<4.5)diffuseColor.rgb=C(190.,200.,204.)*(.9+.14*step(.5,fract(vUV.x*.8)));
   else if(red){vec3 c=mix(vC*1.25,C(190.,96.,66.),.3);if(abs(vWN.y)<.985){float col=fract(vUV.x*4.2),row=fract(vUV.y*3.2);float n=h1(floor(vec2(vUV.x*4.2,vUV.y*3.2))+sd);c*=mix(1.,.72+.5*sin(col*3.14)*1.05-.35*step(.86,row)+.26*(n-.5),d);}else c=mix(c,C(188.,120.,92.),.5)*(1.+d*.4*(g.r-.47));diffuseColor.rgb=c*(.86+.5*(q.b-.3));}
   else{vec3 c=max(vC*1.22,vec3(.10));c*=1.+d*.34*(g.r-.47)+.3*(q.b-.5);c=mix(c,C(120.,116.,110.),.22*smoothstep(.4,.8,q.b));diffuseColor.rgb=c;}}
 else{
  float L=vUV.z,h=vUV.w,FH=ty>3.5&&ty<5.5?h+1.:3.05,x=clamp(vUV.x,.01,L-.01),y=vUV.y;float n=max(1.,floor(L/(ty>1.5&&ty<3.5?2.4:3.1)+.503)),bw=L/n,b=floor(x/bw),fx=(x/bw-b)*bw,f=floor(y/FH),fy=y-f*FH;
  vec3 w=ty>5.5?C(226.,208.,168.):ty>4.5?C(200.,226.,216.):ty>3.5?C(200.,204.,202.):ty>2.5?C(240.,240.,236.):ty>1.5?C(236.,204.,148.):ty>.5?C(236.,229.,212.):wallc(sd);float st=mod(floor(sd/3.),5.);
  float wid=n+floor(vUV.z+.37)*7.;vec2 id=vec2(b*3.+sd*1.7,f*5.1+floor(vUV.w+.37)+wid);float hs=h1(id),h2=h1(id+17.3);
  bool bal=ty<.5&&fl>1.5&&L>7.&&mod(b+mod(sd,3.),3.)==1.&&f>.5;bool sf=shop&&f<.5&&L>3.;bool door=!sf&&ty<.5&&f<.5&&L>7.&&b==floor(n*.5);
  // painted composition of the wall
  vec3 tr=trimc(floor(sd/5.));if(ty<.5&&fl>1.5){if(st==1.&&f>.5&&!bal)w=mix(w,tr*1.25,step(abs(fx-bw*.5),bw*.33)*step(.35,fract(sd*.21))*.85);if(st==2.&&f<.5)w=mix(w,tr,.75);if(st==3.)w=mix(w,w*1.35*tr/dot(tr,vec3(.4)),step(fract(b*.5+.1),.4)*.4);}
  vec3 c=plaster(w,vec2(x,y),sd,px,h);float dt=1.-smoothstep(.02,.2,px);
  if(ty<3.5){float e=abs(fy-.02);c*=1.+.10*dt*(1.-smoothstep(.11,.13+px,e))-.38*dt*(1.-smoothstep(0.,.035+px,abs(e-.14)));}
  else if(ty<4.5)c*=.88+.18*dt*step(.5,fract(x*1.6));
  if(st==4.&&f<.5&&ty<.5&&!sf){vec2 g=vec2(x/.62+.5*mod(floor(y/.3),2.),y/.3),gf=fract(g);c=mix(c,C(176.,160.,136.)*(.8+.4*h1(floor(g))),step(y,1.3));c*=1.-.35*dt*step(y,1.3)*step(min(min(gf.x,1.-gf.x)*.62,min(gf.y,1.-gf.y)*.3),.012);}
  // opening
  float cw=ty>1.5?1.5:1.15+.55*fract(sd*.173),ww=min(sf?bw*.9:bal?bw*.72:door?1.5:cw,bw*.9),wb=sf?.32:bal?.1:door?.02:.92,wt=sf?2.42:door?2.3:2.32;if(ty>3.5&&ty<5.5||L<1.7||(h-f*FH)<wt+.12)ww=0.;if(ty>5.5&&ty<6.5){ww=.9;wt=2.7;}
  if(ww>0.){vec3 N=normalize(vWN),Sx=vec3(N.z,0.,-N.x),Vv=vWP-cameraPosition;vec3 d=vec3(dot(Vv,Sx),Vv.y,max(dot(Vv,-N),.02));vec2 p=vec2(fx-bw*.5,fy),lo=vec2(-ww*.5,wb),hi=vec2(ww*.5,wt);
   vec2 a=smoothstep(lo-px,lo+px,p)*(1.-smoothstep(hi-px,hi+px,p));float open=a.x*a.y*(1.-(1.-.7*uNight)*smoothstep(.5,1.6,px));
   // surround and sill
   vec2 o=max(lo-p,p-hi);float ring=max(o.x,o.y);if(!sf){c=mix(c,mix(c,vec3(.62),.75),dt*(1.-smoothstep(.09,.1+px,ring))*(st<3.?1.:0.));float sill=step(abs(p.x),ww*.5+.12)*step(p.y,wb)*step(wb-.09,p.y);c=mix(c,vec3(.56,.54,.5),sill*dt);c*=1.-.4*dt*step(abs(p.x),ww*.5+.1)*smoothstep(wb-.5,wb-.09,p.y)*step(p.y,wb-.09);}
   if(open>.003){float dep=sf?.22:.17;vec2 q=p+d.xy*(dep/d.z);bool far=px>.16;vec3 r=vec3(0.),alb=vec3(0.);bool solid=true;float shade=1.;
    // shadow of the reveal on the pane
    vec3 s=vec3(dot(uSun,Sx),uSun.y,dot(uSun,N));if(s.z>.02){vec2 sp=q+s.xy*(dep/s.z);if(sp.x<lo.x||sp.x>hi.x||sp.y>hi.y)shade=.0;}
    if(!far&&(q.x<lo.x||q.x>hi.x||q.y<lo.y||q.y>hi.y)){alb=w*(q.y>hi.y?.36:q.y<lo.y?.95:.62);shade=q.y<lo.y?1.:.35;}
    else{q=clamp(q,lo,hi);float fr=sf?.05:.065,e=min(min(q.x-lo.x,hi.x-q.x),min(q.y-lo.y,hi.y-q.y));int pn=sf?(ww>3.?4:3):bal?3:(ww>1.35?2:2);float cell=ww/float(pn),mx=abs(mod(q.x-lo.x+cell*.5,cell)-cell*.5);
     bool white=mod(sd,4.)<2.6;vec3 frc=sf?(h2<.5?vec3(.05,.055,.06):vec3(.42,.43,.44)):white?vec3(.80):C(96.,66.,46.);bool isf=e<fr||mx<fr*.55||(sf&&abs(q.y-2.02)<.03)||(bal&&abs(q.y-.62)<.02);
     // roller shutters and closed shops
     float roll=sf?(hs>.88?.33:9.):(hs<.16?wb+(wt-wb)*(.25+h2*.6):hs>.95?wb:9.);
     if(door){float g=step(abs(q.x),.62)*step(.25,q.y)*step(q.y,2.05);solid=g<.5||isf;alb=solid?C(84.,58.,42.)*(.8+.3*step(.5,fract(q.x*3.))):vec3(0.);}
     else if(q.y>roll){alb=(sf?C(150.,152.,150.):C(206.,202.,192.))*mix(.8,.62+.42*fract(q.y*(sf?9.:18.)),1.-smoothstep(.01,.05,px));}
     else if(isf&&px<.12)alb=frc*(.75+.35*smoothstep(0.,fr,e));
     else solid=false;
     if(!solid){vec4 dice=ocDice(id.x*3.1+id.y*7.7+sd);float kind=sf?1.:ty>1.5&&ty<3.5?2.:0.;
      if(far||px>.1){vec3 rr=reflect(normalize(Vv),N);r=mix(C(38.,50.,58.),streetSkyLite(rr,uSun,uHigh,uLow)*.55,.45)*(1.-.85*uNight)+vec3(1.,.62,.3)*step(sf?.2:.62,dice.y)*uNight*.62*(sf?1.3:.8);if(!sf&&dice.w<.4)r=mix(r,C(190.,180.,162.)*(.45*(1.-uNight)+.03),.55);}
      else{vec4 room=vec4(max(ww*1.3,ww+1.1)*${FT},FH*.93*${FT},fract(id.x*.131+id.y*.077)*61.,kind),pane=vec4(0.,(wb+wt)*.5*${FT},ww*${FT},(wt-wb)*${FT});vec3 sunIn=uSunC*max(s.z,0.)*shade*.45;
       r=ocRoom(q*${FT},vec3(d.x,d.y,d.z)*${FT},room,pane,dice,sunIn,px>.035);r=ocGlass(r*1.25,N,-normalize(Vv),uSun,uHigh,uLow);}
      if(sf&&uNight>.1)r*=1.35;}
    }
    if(solid){diffuseColor.rgb=mix(c,alb,open);sunK=mix(1.,shade,open);}else{diffuseColor.rgb=c;over=clamp(r,vec3(0.),vec3(far||px>.1?.75:3.));overA=open;}
   }else diffuseColor.rgb=c;
  }else diffuseColor.rgb=c;
  diffuseColor.rgb=clamp(diffuseColor.rgb,0.,1.);if(sf&&fy>2.42){vec3 bd=hs<.55?mix(w,vec3(.2),.55):trimc(sd+b);diffuseColor.rgb=bd*(1.-.4*step(3.,fy));}
 }`,
 end:'outgoingLight=min(outgoingLight,vec3(mix(2.2,.85,smoothstep(.3,1.2,fwidth(vWP.x)+fwidth(vWP.z)))));if(uMode<.5&&vUV.z>.05){float up=max(vUV.y-.05,0.);outgoingLight*=1.-.34/(1.+2.*up*up);}'});
